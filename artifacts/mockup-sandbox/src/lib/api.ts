const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface AnalysisResult {
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
  urgency: 'low' | 'medium' | 'high';
  indicators: string[];
  suggestedAction: string;
  shortReply: string;
  detailedReply: string;
}

export interface HistoryItem {
  id: string;
  subject: string | null;
  body: string;
  sender: string | null;
  sentiment: string;
  confidence: number;
  urgency: string;
  indicators: string[];
  suggestedAction: string;
  shortReply: string;
  detailedReply: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(response.status, error.error || 'Request failed');
  }

  return response.json();
}

export const api = {
  // Auth
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request<{ user: User }>('/auth/me'),

  // Sentiment
  analyze: (text: string, sender?: string, subject?: string) =>
    request<AnalysisResult>('/sentiment/full', {
      method: 'POST',
      body: JSON.stringify({ text, senderName: sender, subject }),
    }),

  getHistory: () => request<HistoryItem[]>('/sentiment/history'),

  // Health
  health: () => request<{ status: string }>('/health'),
};
