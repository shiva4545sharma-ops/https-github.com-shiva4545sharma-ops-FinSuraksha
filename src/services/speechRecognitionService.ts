import { getLanguageProfile, getSpeechLocale } from './languageService';

export type RecognitionEngine = 'browser' | 'cloud';

export type SpeechRecognitionStatus =
  | 'idle'
  | 'requesting-mic'
  | 'listening'
  | 'transcribing'
  | 'error';

export interface StartRecognitionOptions {
  languageCode: string;
  preferCloud?: boolean;
  onStatusChange: (status: SpeechRecognitionStatus, detail?: string) => void;
  onInterimResult?: (transcript: string) => void;
  onFinalResult: (transcript: string, engine: RecognitionEngine) => void;
  onError: (message: string, canUseCloudFallback: boolean) => void;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: {
    results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
  }) => void) | null;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getBrowserRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

function getRecognitionLocale(languageCode: string): string {
  const code = languageCode.toLowerCase();
  // Map languages that Web Speech API rarely recognizes natively to the closest same-script Indian locale
  // while still sending the user's original languageCode to Cloud STT and the AI assistant.
  const webSpeechFallback: Record<string, string> = {
    doi: 'hi-IN',
    brx: 'hi-IN',
    mai: 'hi-IN',
    kok: 'hi-IN',
    sa: 'hi-IN',
    sat: 'hi-IN',
    ne: 'hi-IN',
    ks: 'ur-IN',
    sd: 'ur-IN',
    mni: 'bn-IN',
    as: 'bn-IN'
  };
  return webSpeechFallback[code] ?? getSpeechLocale(code);
}

class SpeechRecognitionService {
  private activeBrowserRec: BrowserSpeechRecognition | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private mediaStream: MediaStream | null = null;
  private recordedChunks: Blob[] = [];
  private activeEngine: RecognitionEngine | null = null;

  isBrowserSpeechSupported(): boolean {
    return getBrowserRecognitionCtor() !== null;
  }

  isCloudRecordingSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  async startListening(options: StartRecognitionOptions): Promise<void> {
    this.stopListening(true);

    const { languageCode, preferCloud = false } = options;
     // Browser speech recognition frequently ignores Indian regional-language locales.
    // Prefer server-side multilingual transcription for every non-English selection.
    const useCloud = preferCloud || languageCode.toLowerCase() !== 'en' || !this.isBrowserSpeechSupported();

    if (useCloud) {
      await this.startCloudRecording(options);
      return;
    }

    await this.startBrowserRecognition(options, languageCode);
  }

  private async startBrowserRecognition(
    options: StartRecognitionOptions,
    languageCode: string
  ) {
    const Ctor = getBrowserRecognitionCtor();
    if (!Ctor) {
      await this.startCloudRecording(options);
      return;
    }

    options.onStatusChange('requesting-mic');

    const rec = new Ctor();
    rec.lang = getRecognitionLocale(languageCode);
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    this.activeBrowserRec = rec;
    this.activeEngine = 'browser';

    let finalTranscript = '';

    rec.onstart = () => {
      options.onStatusChange('listening');
    };

    rec.onresult = (event) => {
      const finals: string[] = [];
      let interim = '';
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        const piece = res?.[0]?.transcript?.trim() ?? '';
        if (!piece) continue;
        if (res.isFinal) {
          finals.push(piece);
        } else {
          interim = interim ? `${interim} ${piece}` : piece;
        }
      }
      finalTranscript = [...finals, interim].filter(Boolean).join(' ').trim();
      if (finalTranscript) {
        options.onInterimResult?.(finalTranscript);
      }
    };

    rec.onerror = (event) => {
      const code = event.error;
      this.activeBrowserRec = null;
      this.activeEngine = null;

      if (code === 'aborted') {
        options.onStatusChange('idle');
        return;
      }

      const profile = getLanguageProfile(languageCode);
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        options.onStatusChange('error');
        options.onError(
          'Microphone access is blocked in your browser. Please enable microphone permission or type your question.',
          false
        );
        return;
      }

      if (code === 'no-speech') {
        options.onStatusChange('error');
        options.onError(
          'No clear speech was detected. Please move closer to the microphone and try again.',
          this.isCloudRecordingSupported()
        );
        return;
      }

      options.onStatusChange('error');
      options.onError(
        `Browser voice recognition for ${profile.englishName} encountered an issue (${code}). Try Cloud Voice Recording or type your question.`,
        this.isCloudRecordingSupported()
      );
    };

    rec.onend = () => {
      const wasActive = this.activeBrowserRec === rec;
      this.activeBrowserRec = null;
      this.activeEngine = null;
      if (wasActive && finalTranscript) {
        options.onStatusChange('idle');
        options.onFinalResult(finalTranscript, 'browser');
      } else if (wasActive) {
        options.onStatusChange('idle');
      }
    };

    try {
      rec.start();
    } catch {
      this.activeBrowserRec = null;
      this.activeEngine = null;
      options.onStatusChange('error');
      options.onError(
        'Could not start voice recognition. Try Cloud Voice Recording or type your question.',
        this.isCloudRecordingSupported()
      );
    }
  }

  private async startCloudRecording(options: StartRecognitionOptions) {
    if (!this.isCloudRecordingSupported()) {
      options.onStatusChange('error');
      options.onError(
        'Audio recording is not supported in this browser. Please type your question below.',
        false
      );
      return;
    }

    options.onStatusChange('requesting-mic');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;
      this.recordedChunks = [];

      const preferredMimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime =
        preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      this.mediaRecorder = recorder;
      this.activeEngine = 'cloud';

      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          this.recordedChunks.push(evt.data);
        }
      };

      recorder.onstop = async () => {
        const chunks = this.recordedChunks;
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        this.releaseMediaStream();
        this.mediaRecorder = null;
        this.activeEngine = null;

        if (chunks.length === 0) {
          options.onStatusChange('idle');
          return;
        }

        const blob = new Blob(chunks, { type: mime });
        if (blob.size < 800) {
          options.onStatusChange('error');
          options.onError(
            'Recording was too short. Please hold or speak clearly for a couple of seconds and try again.',
            true
          );
          return;
        }

        options.onStatusChange('transcribing');
        try {
          const audioBase64 = await blobToBase64(blob);
          const response = await fetch('/api/speech/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: mime,
              languageCode: options.languageCode
            })
          });

          const ct = response.headers.get('content-type') || '';
          const data = ct.includes('application/json')
            ? ((await response.json().catch(() => ({}))) as { transcript?: string; error?: string })
            : {};
          if (!response.ok) {
            options.onStatusChange('error');
            options.onError(
              data.error || `Could not transcribe audio right now (HTTP ${response.status}). Please type your question.`,
              true
            );
            return;
          }

          const transcript = (data.transcript ?? '').trim();
          if (!transcript) {
            options.onStatusChange('error');
            options.onError(
              'Could not hear clear words over background noise. Please try again or type your question.',
              true
            );
            return;
          }

          options.onStatusChange('idle');
          options.onFinalResult(transcript, 'cloud');
        } catch {
          options.onStatusChange('error');
          options.onError(
            'Network error while transcribing audio. Please try again or type your question.',
            true
          );
        }
      };

      recorder.start();
      options.onStatusChange('listening');
    } catch {
      this.releaseMediaStream();
      options.onStatusChange('error');
      options.onError(
        'Microphone permission was denied or unavailable. Please allow microphone access or type your question.',
        false
      );
    }
  }

  getActiveEngine(): RecognitionEngine | null {
    return this.activeEngine;
  }

  private releaseMediaStream() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
  }

  stopListening(discard = false) {
    if (this.activeBrowserRec) {
      try {
        if (discard) {
          this.activeBrowserRec.abort();
        } else {
          this.activeBrowserRec.stop();
        }
      } catch {
        // Ignore stop errors
      }
      if (discard) {
        this.activeBrowserRec = null;
        this.activeEngine = null;
      }
    }

    if (this.mediaRecorder) {
      if (discard) {
        this.recordedChunks = [];
        this.mediaRecorder.onstop = null;
      }
      if (this.mediaRecorder.state !== 'inactive') {
        try {
          this.mediaRecorder.stop();
        } catch {
          // Ignore recorder stop errors
        }
      }
      if (discard) {
        this.mediaRecorder = null;
        this.releaseMediaStream();
        this.activeEngine = null;
      }
    } else if (discard) {
      this.releaseMediaStream();
    }
  }
}

export const speechRecognitionService = new SpeechRecognitionService();
