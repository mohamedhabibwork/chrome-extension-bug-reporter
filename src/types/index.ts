export interface BugReport {
  id: string;
  url: string;
  elementSelector: string;
  description: string;
  stepsToReproduce: string[];
  timestamp: string;
  status: 'pending' | 'submitted' | 'failed';
  screenshot?: string;
}

export interface HighlightState {
  isActive: boolean;
  currentElement: HTMLElement | null;
  originalStyles: Partial<CSSStyleDeclaration> | null;
}

export interface StorageData {
  reports: BugReport[];
  settings: {
    autoSave: boolean;
    offlineMode: boolean;
  };
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface ErrorLog {
  id: string;
  timestamp: string;
  error: string;
  context: Record<string, unknown>;
  stack?: string;
}

export type MessageType = 
  | 'START_HIGHLIGHT'
  | 'STOP_HIGHLIGHT'
  | 'SUBMIT_REPORT'
  | 'GET_REPORTS'
  | 'UPDATE_REPORT'
  | 'DELETE_REPORT'
  | 'ERROR';

export interface Message {
  type: MessageType;
  payload?: unknown;
} 