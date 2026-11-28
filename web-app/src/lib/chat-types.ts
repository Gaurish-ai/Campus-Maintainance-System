export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning?: string;
  timestamp: number;
  model?: string;
  isStreaming?: boolean;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  model: string;
  systemPrompt: string;
  temperature: number;
  createdAt: number;
  updatedAt: number;
}

export interface ChatSettings {
  apiKey: string;
  defaultModel: string;
  systemPrompt: string;
  temperature: number;
  stream: boolean;
}

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  description: string;
  badge?: string;
  contextWindow?: string;
}

export const POPULAR_MODELS: ModelOption[] = [
  {
    id: "gemini-flash-lite-latest",
    name: "Google Gemini Flash Lite",
    provider: "Google Gemini",
    description: "Fast hosted Gemini model for campus maintenance triage and natural language incident processing.",
    badge: "Gemini API",
    contextWindow: "1M",
  },
];

export const DEFAULT_SYSTEM_PROMPT =
  "You are CampusMI AI Assistant powered by Google Gemini. You analyze user complaints, assess severity and priority levels (P1 to P5), structure incident reports, detect duplicates, and help campus residents and facilities staff resolve issues efficiently.";

