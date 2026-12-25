import type { Garment, Outfit, TripPlan, WeatherSummary } from '../types';

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000/api/v1';

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('modellisa_token');
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => response.statusText);
    throw new ApiError(detail || 'Erro na requisição da API ModeLLISA', response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  baseUrl: API_BASE_URL,

  async healthCheck(): Promise<{ status: string }> {
    const root = API_BASE_URL.replace(/\/api\/v1$/, '');
    const res = await fetch(`${root}/health`);
    if (!res.ok) throw new ApiError('Backend indisponível', res.status);
    return (await res.json()) as { status: string };
  },

  async login(email: string, password: string): Promise<{ access_token: string }> {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  async listGarments(): Promise<Garment[]> {
    return request('/wardrobe/garments');
  },

  async uploadGarment(file: File, name?: string): Promise<Garment> {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    return request('/wardrobe/garments/upload', {
      method: 'POST',
      body: form,
    });
  },

  async generateDailyOutfit(payload: {
    occasion: string;
    city: string;
    garment_ids?: string[];
  }): Promise<Outfit> {
    return request('/studio/recommend', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async generateTryOn(payload: {
    garment_ids: string[];
    pose_prompt?: string;
  }): Promise<{ preview_url: string; notes: string }> {
    return request('/studio/tryon', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getWeather(city: string): Promise<WeatherSummary> {
    return request(`/studio/weather?city=${encodeURIComponent(city)}`);
  },

  async createTripPlan(payload: {
    destination: string;
    start_date: string;
    end_date: string;
    occasions: string[];
  }): Promise<TripPlan> {
    return request('/trips/plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async createCheckoutSession(plan: 'atelier' | 'maison'): Promise<{ checkout_url: string }> {
    return request('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
  },
};
