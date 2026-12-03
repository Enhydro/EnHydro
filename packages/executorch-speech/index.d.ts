export interface SpeechVoice {
  id: string;
  language: string;
  assets: Record<string, string>;
}

export interface DownloadProgress {
  voiceId: string;
  percentage: number | null;
  downloadedBytes: number;
  totalBytes: number | null;
  currentAsset?: string;
}

export declare const speechCapabilities: { voices: SpeechVoice[] };
export declare function findVoice(id: string): SpeechVoice;
export declare function prepareVoice(
  cacheDir: string,
  voiceId: string,
  onProgress?: (progress: DownloadProgress) => void,
  signal?: AbortSignal,
  bundledCacheDir?: string
): Promise<void>;

export declare class ExecutorchSpeechRuntime {
  constructor(cacheDir: string, executablePath: string, bundledCacheDir?: string);
  synthesize(input: {
    text: string;
    voiceId: string;
    outputPath: string;
    onDownloadProgress?: (progress: DownloadProgress) => void;
    speed?: number;
  }): Promise<void>;
  dispose(): void;
}
