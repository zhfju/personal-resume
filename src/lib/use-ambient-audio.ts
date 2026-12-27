import { useCallback, useEffect, useRef, useState } from 'react';
import type { MusicTrack } from '@/content/schemas';
import { resolveAssetUrl } from '@/lib/assets';

const PLAY_MODES = ['sequence', 'repeat', 'shuffle'] as const;
type PlayMode = (typeof PLAY_MODES)[number];
const SYNTH_VOLUME = 0.075;

const CHORD_TABLES: Record<MusicTrack['chordRoot'], readonly [number, number, number][]> = {
  C4: [
    [261.63, 329.63, 392.0],
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 246.94, 293.66],
  ],
  F3: [
    [174.61, 220.0, 261.63],
    [146.83, 174.61, 220.0],
    [196.0, 246.94, 293.66],
    [164.81, 196.0, 246.94],
  ],
  A3: [
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 246.94, 293.66],
    [164.81, 196.0, 246.94],
  ],
  G3: [
    [196.0, 246.94, 293.66],
    [164.81, 196.0, 246.94],
    [174.61, 220.0, 261.63],
    [146.83, 196.0, 220.0],
  ],
};

export interface BeatImpulse {
  kind: 'kick' | 'snare';
  strength: number;
}

export interface AudioTelemetry {
  subBass: number;
  bass: number;
  lowMid: number;
  mid: number;
  highMid: number;
  treble: number;
  energy: number;
}

const ZERO_TELEMETRY: AudioTelemetry = {
  subBass: 0,
  bass: 0,
  lowMid: 0,
  mid: 0,
  highMid: 0,
  treble: 0,
  energy: 0,
};

export function formatTrackTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function avgRange(buf: Uint8Array<ArrayBuffer>, start: number, end: number): number {
  const s = Math.max(0, Math.min(buf.length - 1, start));
  const e = Math.max(s + 1, Math.min(buf.length, end));
  let sum = 0;
  for (let i = s; i < e; i += 1) {
    sum += buf[i] ?? 0;
  }
  return sum / ((e - s) * 255);
}

export function useAmbientAudio(tracks: readonly MusicTrack[], initialIndex = 0) {
  const safeInitial =
    tracks.length > 0 ? Math.max(0, Math.min(tracks.length - 1, initialIndex)) : 0;
  const [trackIndex, setTrackIndex] = useState(safeInitial);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(() => tracks[safeInitial]?.durationSec ?? 168);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [playMode, setPlayMode] = useState<PlayMode>('sequence');

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const timeRef = useRef(0);
  const playbackRequestRef = useRef(0);
  const playModeRef = useRef<PlayMode>('sequence');
  const soundRef = useRef({ muted: false, volume: 100 });
  const mediaSourceConnectedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthBusRef = useRef<GainNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqBufferRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const beatTimerRef = useRef<number | null>(null);
  const clockTimerRef = useRef<number | null>(null);
  const beatStepRef = useRef(0);

  const impulseQueueRef = useRef<BeatImpulse[]>([]);
  const fluxStateRef = useRef({
    prevLow: 0,
    prevHigh: 0,
    avgLowFlux: 0.025,
    avgHighFlux: 0.02,
    lastKickMs: 0,
    lastSnareMs: 0,
  });

  const track = tracks[trackIndex] ?? tracks[0];
  const hasRealSrc = Boolean(track?.src);

  const setPlaybackTime = useCallback((seconds: number) => {
    timeRef.current = seconds;
    setCurrentTime(seconds);
  }, []);

  const followingTrack = useCallback((index: number, automatic: boolean) => {
    const mode = playModeRef.current;
    if (automatic && mode === 'repeat') return index;
    if (mode === 'shuffle' && tracks.length > 1) {
      const offset = 1 + Math.floor(Math.random() * (tracks.length - 1));
      return (index + offset) % tracks.length;
    }
    return (index + 1) % tracks.length;
  }, [tracks.length]);

  const cyclePlayMode = useCallback(() => {
    const next = PLAY_MODES[(PLAY_MODES.indexOf(playModeRef.current) + 1) % PLAY_MODES.length] ?? 'sequence';
    playModeRef.current = next;
    setPlayMode(next);
  }, []);

  const applyVolume = useCallback(() => {
    const settings = soundRef.current;
    if (audioElRef.current) {
      audioElRef.current.volume = settings.volume / 100;
      audioElRef.current.muted = settings.muted;
    }
    if (masterGainRef.current && audioCtxRef.current) {
      const gain = settings.muted || beatTimerRef.current === null ? 0 : SYNTH_VOLUME * settings.volume / 100;
      masterGainRef.current.gain.setTargetAtTime(gain, audioCtxRef.current.currentTime, 0.02);
    }
  }, []);

  const pushImpulse = useCallback((kind: 'kick' | 'snare', strength: number) => {
    const nowMs = performance.now();
    const st = fluxStateRef.current;
    // Cap shockwave trigger rate < 2.8/sec per WCAG 2.3.1 flash safety
    if (kind === 'kick') {
      if (nowMs - st.lastKickMs < 360) return;
      st.lastKickMs = nowMs;
    } else {
      if (nowMs - st.lastSnareMs < 380) return;
      st.lastSnareMs = nowMs;
    }
    if (impulseQueueRef.current.length < 8) {
      impulseQueueRef.current.push({
        kind,
        strength: Math.max(0.35, Math.min(1, strength)),
      });
    }
  }, []);

  const ensureAudioGraph = useCallback((): AudioContext | null => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext;
        const ctx = new AudioCtx();

        const synthBus = ctx.createGain();
        synthBus.gain.value = 1;

        const warmthFilter = ctx.createBiquadFilter();
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.value = 2600;
        warmthFilter.Q.value = 0.7;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.minDecibels = -78;
        analyser.maxDecibels = -12;
        analyser.smoothingTimeConstant = 0.78;

        const master = ctx.createGain();
        master.gain.value = 0;

        synthBus.connect(warmthFilter);
        warmthFilter.connect(master);
        master.connect(ctx.destination);
        warmthFilter.connect(analyser);

        audioCtxRef.current = ctx;
        synthBusRef.current = synthBus;
        masterGainRef.current = master;
        analyserRef.current = analyser;
        freqBufferRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const stopSynth = useCallback(() => {
    if (beatTimerRef.current !== null) {
      window.clearInterval(beatTimerRef.current);
      beatTimerRef.current = null;
    }
    if (clockTimerRef.current !== null) {
      window.clearInterval(clockTimerRef.current);
      clockTimerRef.current = null;
    }
  }, []);

  const stopAll = useCallback(() => {
    playbackRequestRef.current += 1;
    stopSynth();
    impulseQueueRef.current.length = 0;
    const element = audioElRef.current;
    if (element) {
      element.ontimeupdate = null;
      element.onloadedmetadata = null;
      element.onended = null;
      element.onpause = null;
      element.onplay = null;
      element.pause();
    }
    applyVolume();
  }, [applyVolume, stopSynth]);

  useEffect(() => {
    const syncPausedState = () => {
      const element = audioElRef.current;
      if (!element || element.paused) {
        setIsPlaying(false);
      }
    };

    const handlePageHide = () => {
      stopAll();
      setIsPlaying(false);
    };

    const handlePageShow = () => {
      syncPausedState();
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      stopAll();
      setIsPlaying(false);
      if (audioElRef.current) {
        audioElRef.current.src = '';
        audioElRef.current = null;
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      analyserRef.current = null;
      freqBufferRef.current = null;
      mediaSourceConnectedRef.current = false;
    };
  }, [stopAll]);

  const playSynthBeat = useCallback(
    (selectedTrack: MusicTrack) => {
      const ctx = audioCtxRef.current;
      const bus = synthBusRef.current;
      if (!ctx || !bus) return;

      const step = beatStepRef.current;
      beatStepRef.current += 1;
      const beatInBar = step % 4;
      const barIndex = Math.floor(step / 4);

      const chords = CHORD_TABLES[selectedTrack.chordRoot];
      const chord = chords[barIndex % chords.length];
      if (!chord) return;

      const now = ctx.currentTime;
      const beatDur = 60 / selectedTrack.bpm;

      if (beatInBar === 0 || beatInBar === 2) {
        chord.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const noteGain = ctx.createGain();
          osc.type = i === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.045);

          const peak = (beatInBar === 0 ? 0.34 : 0.2) / chord.length;
          noteGain.gain.setValueAtTime(0.0001, now + i * 0.045);
          noteGain.gain.exponentialRampToValueAtTime(peak, now + i * 0.045 + 0.09);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + beatDur * 1.92);

          osc.connect(noteGain);
          noteGain.connect(bus);
          osc.start(now + i * 0.045);
          osc.stop(now + beatDur * 1.98);
        });

        const kickOsc = ctx.createOscillator();
        const kickGain = ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(beatInBar === 0 ? 72 : 62, now);
        kickOsc.frequency.exponentialRampToValueAtTime(34, now + 0.19);

        kickGain.gain.setValueAtTime(0.0001, now);
        kickGain.gain.exponentialRampToValueAtTime(beatInBar === 0 ? 0.52 : 0.38, now + 0.014);
        kickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

        kickOsc.connect(kickGain);
        kickGain.connect(bus);
        kickOsc.start(now);
        kickOsc.stop(now + 0.3);

        pushImpulse('kick', beatInBar === 0 ? 0.94 : 0.72);
      } else {
        const rootNote = chord[beatInBar === 1 ? 2 : 1] ?? 329.63;
        const bellOsc = ctx.createOscillator();
        const bellGain = ctx.createGain();
        bellOsc.type = 'triangle';
        bellOsc.frequency.setValueAtTime(rootNote * 2, now);
        bellOsc.frequency.exponentialRampToValueAtTime(rootNote * 1.98, now + 0.22);

        bellGain.gain.setValueAtTime(0.0001, now);
        bellGain.gain.exponentialRampToValueAtTime(beatInBar === 3 ? 0.22 : 0.14, now + 0.008);
        bellGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

        bellOsc.connect(bellGain);
        bellGain.connect(bus);
        bellOsc.start(now);
        bellOsc.stop(now + 0.28);

        if (beatInBar === 3 || step % 2 === 1) {
          pushImpulse('snare', beatInBar === 3 ? 0.92 : 0.62);
        }
      }
    },
    [pushImpulse],
  );

  const startPlayback = useCallback(
    (index: number, seconds: number) => {
      const target = tracks[index];
      if (!target) return;

      stopAll();
      const request = playbackRequestRef.current;
      const ctx = ensureAudioGraph();
      const finishTrack = () => {
        const next = followingTrack(index, true);
        setTrackIndex(next);
        startPlayback(next, 0);
      };

      if (target.src) {
        if (!audioElRef.current) {
          audioElRef.current = new Audio();
          audioElRef.current.crossOrigin = 'anonymous';
        }
        const el = audioElRef.current;
        if (ctx && analyserRef.current && !mediaSourceConnectedRef.current) {
          try {
            const mediaSource = ctx.createMediaElementSource(el);
            mediaSource.connect(ctx.destination);
            mediaSource.connect(analyserRef.current);
            mediaSourceConnectedRef.current = true;
          } catch {
            // Skip duplicate source attach
          }
        }
        const resolved = resolveAssetUrl(target.src);
        const srcChanged = el.src !== new URL(resolved, window.location.origin).href;
        if (srcChanged) {
          el.src = resolved;
        }
        let pendingSeek = srcChanged && seconds > 0 ? seconds : null;
        const updateDuration = () => {
          const length = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : target.durationSec;
          setDuration(length);
          if (pendingSeek !== null) {
            el.currentTime = Math.min(length, pendingSeek);
            pendingSeek = null;
          }
        };
        updateDuration();
        if (!srcChanged || seconds === 0) {
          el.currentTime = seconds;
        }
        setPlaybackTime(seconds);
        el.ontimeupdate = () => setPlaybackTime(el.currentTime);
        el.onloadedmetadata = updateDuration;
        el.onended = finishTrack;
        el.onpause = () => {
          if (request !== playbackRequestRef.current) return;
          setPlaybackTime(el.currentTime);
          setIsPlaying(false);
        };
        el.onplay = () => {
          if (request !== playbackRequestRef.current) return;
          setIsPlaying(true);
        };
        applyVolume();
        void el.play().catch(() => {
          if (request !== playbackRequestRef.current) return;
          stopAll();
          setIsPlaying(false);
        });
        setIsPlaying(true);
        return;
      }

      setDuration(target.durationSec);
      setPlaybackTime(seconds);
      if (!ctx) {
        setIsPlaying(false);
        return;
      }

      playSynthBeat(target);
      const beatMs = Math.round((60 / target.bpm) * 1000);
      beatTimerRef.current = window.setInterval(() => {
        playSynthBeat(target);
      }, beatMs);
      applyVolume();

      let lastTick = performance.now();
      clockTimerRef.current = window.setInterval(() => {
        const now = performance.now();
        const next = timeRef.current + (now - lastTick) / 1000;
        lastTick = now;
        if (next >= target.durationSec) {
          beatStepRef.current = 0;
          finishTrack();
        } else {
          setPlaybackTime(next);
        }
      }, 100);

      setIsPlaying(true);
    },
    [applyVolume, ensureAudioGraph, followingTrack, playSynthBeat, setPlaybackTime, stopAll, tracks],
  );

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      if (hasRealSrc && audioElRef.current) setPlaybackTime(audioElRef.current.currentTime);
      stopAll();
      setIsPlaying(false);
    } else {
      startPlayback(trackIndex, timeRef.current >= duration ? 0 : timeRef.current);
    }
  }, [duration, hasRealSrc, isPlaying, setPlaybackTime, startPlayback, stopAll, trackIndex]);

  const selectTrack = useCallback(
    (index: number, autoPlay = isPlaying) => {
      const normalized = ((index % tracks.length) + tracks.length) % tracks.length;
      setTrackIndex(normalized);
      setPlaybackTime(0);
      setDuration(tracks[normalized]?.durationSec ?? 168);
      beatStepRef.current = 0;
      if (autoPlay) {
        startPlayback(normalized, 0);
      } else {
        stopAll();
        setIsPlaying(false);
      }
    },
    [isPlaying, setPlaybackTime, startPlayback, stopAll, tracks],
  );

  const nextTrack = useCallback(() => {
    selectTrack(followingTrack(trackIndex, false), isPlaying);
  }, [followingTrack, isPlaying, selectTrack, trackIndex]);

  const prevTrack = useCallback(() => {
    selectTrack(trackIndex - 1, isPlaying);
  }, [isPlaying, selectTrack, trackIndex]);

  const seekTo = useCallback(
    (seconds: number) => {
      const targetTime = Math.max(0, Math.min(duration, seconds));
      setPlaybackTime(targetTime);
      if (track?.src && audioElRef.current) {
        const source = new URL(resolveAssetUrl(track.src), window.location.origin).href;
        if (audioElRef.current.src === source) audioElRef.current.currentTime = targetTime;
      } else if (track) {
        beatStepRef.current = Math.floor(targetTime * track.bpm / 60);
      }
    },
    [duration, setPlaybackTime, track],
  );

  const playFrom = useCallback((seconds: number) => {
    seekTo(seconds);
    if (!isPlaying) startPlayback(trackIndex, timeRef.current);
  }, [isPlaying, seekTo, startPlayback, trackIndex]);

  const toggleMute = useCallback(() => {
    soundRef.current.muted = !soundRef.current.muted;
    setMuted(soundRef.current.muted);
    applyVolume();
  }, [applyVolume]);

  const changeVolume = useCallback((value: number) => {
    soundRef.current.muted = value === 0;
    if (value > 0) {
      soundRef.current.volume = value;
      setVolume(value);
    }
    setMuted(soundRef.current.muted);
    applyVolume();
  }, [applyVolume]);

  const readAudioTelemetry = useCallback((): AudioTelemetry => {
    const analyser = analyserRef.current;
    const buffer = freqBufferRef.current;
    if (!analyser || !buffer || !isPlaying) {
      return ZERO_TELEMETRY;
    }

    analyser.getByteFrequencyData(buffer);
    const subBass = avgRange(buffer, 0, 2);
    const bass = avgRange(buffer, 2, 5);
    const lowMid = avgRange(buffer, 5, 10);
    const mid = avgRange(buffer, 10, 24);
    const highMid = avgRange(buffer, 24, 56);
    const treble = avgRange(buffer, 56, 140);
    const energy =
      subBass * 0.25 +
      bass * 0.25 +
      lowMid * 0.18 +
      mid * 0.16 +
      highMid * 0.1 +
      treble * 0.06;

    const st = fluxStateRef.current;
    const lowLevel = subBass * 0.55 + bass * 0.45;
    const highLevel = mid * 0.45 + highMid * 0.4 + treble * 0.15;
    const lowFlux = Math.max(0, lowLevel - st.prevLow);
    const highFlux = Math.max(0, highLevel - st.prevHigh);
    st.prevLow = lowLevel;
    st.prevHigh = highLevel;

    st.avgLowFlux = st.avgLowFlux * 0.92 + lowFlux * 0.08;
    st.avgHighFlux = st.avgHighFlux * 0.92 + highFlux * 0.08;

    if (hasRealSrc) {
      if (lowFlux > Math.max(0.045, st.avgLowFlux * 1.65) && lowLevel > 0.22) {
        pushImpulse('kick', Math.min(1, 0.55 + lowFlux * 2.4));
      }
      if (highFlux > Math.max(0.038, st.avgHighFlux * 1.75) && highLevel > 0.16) {
        pushImpulse('snare', Math.min(1, 0.5 + highFlux * 2.8));
      }
    }

    return { subBass, bass, lowMid, mid, highMid, treble, energy };
  }, [hasRealSrc, isPlaying, pushImpulse]);

  const consumeImpulses = useCallback((): BeatImpulse[] => {
    if (impulseQueueRef.current.length === 0) return [];
    const batch = impulseQueueRef.current.slice();
    impulseQueueRef.current.length = 0;
    return batch;
  }, []);

  return {
    track,
    trackIndex,
    tracks,
    isPlaying,
    currentTime,
    duration,
    muted,
    volume,
    playMode,
    cyclePlayMode,
    changeVolume,
    togglePlay,
    selectTrack,
    nextTrack,
    prevTrack,
    seekTo,
    playFrom,
    toggleMute,
    readAudioTelemetry,
    consumeImpulses,
  };
}
