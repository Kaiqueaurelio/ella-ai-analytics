export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  provider: string; // 'google' | 'apple' | 'demo'
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface AttachmentInfo {
  filename: string;
  file_type: string;
  size_bytes: number;
  extracted_text?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: string; // JSON
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id?: string;
  title: string;
  model: string;
  created_at: string;
  updated_at: string;
}

export interface ConversationDetail {
  conversation: Conversation;
  messages: Message[];
}

export interface Memory {
  id: string;
  user_id?: string;
  content: string;
  category: string;
  created_at: string;
}

export interface Project {
  id: string;
  user_id?: string;
  name: string;
  description: string;
  tech_stack: string;
  state: string;
  created_at: string;
  updated_at: string;
}

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  description: string;
  context_length: number;
  is_default: boolean;
}

export interface AppSettings {
  user_name: string;
  default_model: string;
  temperature: number;
  custom_instructions: string;
  theme: string;
}
