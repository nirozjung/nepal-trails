import { API_URL } from './config';
import type { Difficulty, Me, TrailCollection, TrailDetail } from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, token?: string | null, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init?.body) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const problem = await res.json();
      detail = problem.detail ?? problem.message ?? detail;
    } catch {
      // body was not JSON; keep the status text
    }
    throw new ApiError(res.status, detail);
  }
  return (await res.json()) as T;
}

export interface TrailQuery {
  q?: string;
  difficulty?: Difficulty;
  region?: string;
  lat?: number;
  lon?: number;
  radiusKm?: number;
}

export const api = {
  listTrails(query: TrailQuery = {}): Promise<TrailCollection> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') {
        params.set(key, String(value));
      }
    }
    const qs = params.toString();
    return request<TrailCollection>(`/api/trails${qs ? `?${qs}` : ''}`);
  },

  getTrail(id: string | number): Promise<TrailDetail> {
    return request<TrailDetail>(`/api/trails/${id}`);
  },

  me(token: string): Promise<Me> {
    return request<Me>('/api/me', token);
  },
};
