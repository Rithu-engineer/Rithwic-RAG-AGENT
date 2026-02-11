
export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface Document {
  id: string;
  name: string;
  content: string;
  size: number;
  type: string;
}

export interface UserSubscription {
  isActive: boolean;
  expiresAt: number | null;
  plan: 'daily' | 'free';
}
