export enum NexorState {
  IDLE = 'IDLE',
  LISTENING = 'LISTENING',
  THINKING = 'THINKING',
  SPEAKING = 'SPEAKING',
  INSIGHT = 'INSIGHT',
  EXCITED = 'EXCITED',
  DISCONNECTED = 'DISCONNECTED'
}

export interface SystemStats {
  cpu: number;
  ram: number;
  network: number;
  fps: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  source: 'SYSTEM' | 'NEXOR' | 'USER';
  message: string;
}

export type VisualizerData = number[];