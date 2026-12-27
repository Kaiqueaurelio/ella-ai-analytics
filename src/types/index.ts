export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  provider: string;
  role: 'admin' | 'user';
  plan: 'free' | 'pro';
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface AuditLog {
  id: string;
  user_id?: string;
  user_email?: string;
  user_name?: string;
  conversation_id?: string;
  content: string;
  flag_reason: string;
  severity: 'low' | 'medium' | 'high';
  status: 'pending' | 'reviewed' | 'dismissed';
  ai_assessment?: string;
  created_at: string;
}

export interface AssessPolicyRequest {
  log_id?: string;
  content: string;
  user_email?: string;
  user_name?: string;
}

export interface AssessPolicyResponse {
  log_id: string;
  violation_detected: boolean;
  severity: string;
  policy_category: string;
  ai_explanation: string;
}

export interface AttachmentInfo {
  filename: string;
  file_type: string;
  size_bytes: number;
  extracted_text?: string;
  read_note?: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: string;
  created_at: string;
  client_turn_id?: string;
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
  memory_enabled: boolean;
  warmth: string;
  enthusiasm: string;
  emoji_usage: string;
  titles_and_lists: string;
  tone_style: string;
  cordiality: string;
  visual_responses: string;
  code_review_mode: boolean;
  nickname?: string;
  occupation?: string;
  about_you?: string;
  voice_name?: string;
}

export interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
  version: string;
}

export interface UserConsentRecord {
  user_id?: string;
  email?: string;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  marketing_opt_in: boolean;
  terms_version: string;
  privacy_version: string;
  accepted_at: string;
  user_agent: string;
}

export interface HealthStatus {
  status: string;
  database: string;
  ai_configured: boolean;
  google_login_configured: boolean;
}
