import { Button } from '@base-ui/react/button';
import { Popover } from '@base-ui/react/popover';
import { Slider } from '@base-ui/react/slider';
import { Volume2, VolumeX } from 'lucide-react';
import { AppTooltip } from '@/components/ui/AppTooltip';
import type { useAmbientAudio } from '@/lib/use-ambient-audio';

interface MusicVolumePopoverProps {
  audio: ReturnType<typeof useAmbientAudio>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function MusicVolumePopover({ audio, open, onOpenChange }: MusicVolumePopoverProps) {
  const muteLabel = audio.muted ? '取消靜音' : '靜音';

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <AppTooltip content="音量">
        <Popover.Trigger className="music-control" aria-label="開啟音量控制">
          {audio.muted
            ? <VolumeX className="music-icon-enter" size={16} aria-hidden="true" />
            : <Volume2 className="music-icon-enter" size={16} aria-hidden="true" />}
        </Popover.Trigger>
      </AppTooltip>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={8} className="z-30">
          <Popover.Popup className="music-volume-popover" aria-label="音量控制">
            <AppTooltip content={muteLabel}>
              <Button className="music-control" onClick={audio.toggleMute} aria-label={muteLabel}>
                {audio.muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
              </Button>
            </AppTooltip>
            <Slider.Root className="min-w-0 flex-1" value={audio.muted ? 0 : audio.volume} onValueChange={audio.changeVolume}>
              <Slider.Control className="music-slider-control">
                <Slider.Track className="music-slider-track">
                  <Slider.Indicator className="music-slider-indicator" />
                  <Slider.Thumb className="music-slider-thumb" getAriaLabel={() => '音量'} getAriaValueText={(_, value) => `${value}%`} />
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
