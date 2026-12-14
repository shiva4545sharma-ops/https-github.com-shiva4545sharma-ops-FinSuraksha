import { useEffect, useState } from 'react';
import {
  audioPlayerService,
  type AudioPlayerSnapshot
} from '../services/audioPlayerService';

export function useAudioPlayer(): AudioPlayerSnapshot {
  const [snapshot, setSnapshot] = useState<AudioPlayerSnapshot>(() =>
    audioPlayerService.getSnapshot()
  );

  useEffect(() => {
    return audioPlayerService.subscribe(setSnapshot);
  }, []);

  return snapshot;
}
