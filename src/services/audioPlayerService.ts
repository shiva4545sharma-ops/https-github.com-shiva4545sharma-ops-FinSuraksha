export type AudioPlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type AudioSpeed = 'normal' | 'slow';

export interface AudioPlayerSnapshot {
  status: AudioPlaybackStatus;
  activeId: string | null;
  speed: AudioSpeed;
  provider: 'cloud' | 'browser' | null;
  errorMessage: string | null;
}

type Listener = (snapshot: AudioPlayerSnapshot) => void;

class AudioPlayerService {
  private audioEl: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private utterance: SpeechSynthesisUtterance | null = null;
  private onEndedCallback: (() => void) | null = null;
  private listeners = new Set<Listener>();

  private state: AudioPlayerSnapshot = {
    status: 'idle',
    activeId: null,
    speed: 'normal',
    provider: null,
    errorMessage: null
  };

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): AudioPlayerSnapshot {
    return this.state;
  }

  private emit(partial: Partial<AudioPlayerSnapshot>) {
    this.state = { ...this.state, ...partial };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private cleanupMedia() {
    if (this.audioEl) {
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (this.utterance) {
        this.utterance.onend = null;
        this.utterance.onerror = null;
      }
      window.speechSynthesis.cancel();
    }
    this.utterance = null;
  }

  setSpeed(speed: AudioSpeed) {
    this.emit({ speed });
    if (this.audioEl) {
      this.audioEl.playbackRate = speed === 'slow' ? 0.78 : 1.0;
    }
  }

  setLoading(activeId: string) {
    this.cleanupMedia();
    this.onEndedCallback = null;
    this.emit({
      status: 'loading',
      activeId,
      provider: null,
      errorMessage: null
    });
  }

  setError(activeId: string | null, errorMessage: string) {
    this.cleanupMedia();
    this.onEndedCallback = null;
    this.emit({
      status: 'error',
      activeId,
      provider: null,
      errorMessage
    });
  }

  async playBlobUrl(
    blobUrl: string,
    activeId: string,
    speed: AudioSpeed,
    onEnded?: () => void
  ): Promise<void> {
    this.cleanupMedia();
    this.objectUrl = blobUrl;
    this.onEndedCallback = onEnded ?? null;

    const audio = new Audio(blobUrl);
    audio.playbackRate = speed === 'slow' ? 0.78 : 1.0;
    this.audioEl = audio;

    audio.onended = () => {
      const cb = this.onEndedCallback;
      this.cleanupMedia();
      this.onEndedCallback = null;
      this.emit({ status: 'idle', activeId: null, provider: null, errorMessage: null });
      cb?.();
    };

    audio.onerror = () => {
      this.cleanupMedia();
      this.onEndedCallback = null;
      this.emit({
        status: 'error',
        activeId,
        provider: null,
        errorMessage: 'Audio playback failed on this browser.'
      });
    };

    await audio.play();
    this.emit({
      status: 'playing',
      activeId,
      speed,
      provider: 'cloud',
      errorMessage: null
    });
  }

  playSpeechUtterance(
    utterance: SpeechSynthesisUtterance,
    activeId: string,
    speed: AudioSpeed,
    onEnded?: () => void
  ) {
    this.cleanupMedia();
    this.utterance = utterance;
    this.onEndedCallback = onEnded ?? null;
    utterance.rate = speed === 'slow' ? 0.78 : 0.98;

    utterance.onend = () => {
      const cb = this.onEndedCallback;
      this.utterance = null;
      this.onEndedCallback = null;
      this.emit({ status: 'idle', activeId: null, provider: null, errorMessage: null });
      cb?.();
    };

    utterance.onerror = () => {
      this.utterance = null;
      this.onEndedCallback = null;
      this.emit({
        status: 'error',
        activeId,
        provider: null,
        errorMessage: 'Browser voice playback stopped unexpectedly.'
      });
    };

    window.speechSynthesis.speak(utterance);
    this.emit({
      status: 'playing',
      activeId,
      speed,
      provider: 'browser',
      errorMessage: null
    });
  }

  pause() {
    if (this.state.status !== 'playing') return;
    if (this.audioEl) {
      this.audioEl.pause();
      this.emit({ status: 'paused' });
      return;
    }
    if (this.utterance && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      this.emit({ status: 'paused' });
    }
  }

  resume() {
    if (this.state.status !== 'paused') return;
    if (this.audioEl) {
      void this.audioEl.play();
      this.emit({ status: 'playing' });
      return;
    }
    if (this.utterance && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      this.emit({ status: 'playing' });
    }
  }

  stop() {
    this.cleanupMedia();
    this.onEndedCallback = null;
    this.emit({
      status: 'idle',
      activeId: null,
      provider: null,
      errorMessage: null
    });
  }
}

export const audioPlayerService = new AudioPlayerService();
