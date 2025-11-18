export enum MediaType {
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
  UNKNOWN = 'UNKNOWN'
}

export interface FileData {
  file: File;
  previewUrl: string;
  type: MediaType;
  base64: string;
  mimeType: string;
}

export enum Status {
  IDLE = 'IDLE',
  EXTRACTING_AUDIO = 'EXTRACTING_AUDIO',
  transcribing = 'transcribing',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
  timestamp: number;
}