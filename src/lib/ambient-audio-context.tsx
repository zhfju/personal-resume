import { createContext, useContext, type ReactNode } from 'react';
import { home } from '@/content';
import { useAmbientAudio } from '@/lib/use-ambient-audio';

type AmbientAudioController = ReturnType<typeof useAmbientAudio>;

const AmbientAudioContext = createContext<AmbientAudioController | null>(null);

export function AmbientAudioProvider({ children }: { children: ReactNode }) {
  const audio = useAmbientAudio(home.music.tracks, 0);

  return <AmbientAudioContext.Provider value={audio}>{children}</AmbientAudioContext.Provider>;
}

export function useAmbientAudioContext(): AmbientAudioController {
  const context = useContext(AmbientAudioContext);
  if (!context) {
    throw new Error('useAmbientAudioContext must be used within AmbientAudioProvider');
  }
  return context;
}
