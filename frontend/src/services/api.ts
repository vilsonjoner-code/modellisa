import type {
  BodyMeasurements,
  FinishingTouch,
  Garment,
  GarmentCategory,
  LuggageType,
  Outfit,
  Season,
  SegmentType,
  SubscriptionPlan,
  TripPlan,
  UserProfile,
  WeatherSummary,
} from '../types';

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000/api/v1';

export const TOKEN_STORAGE_KEY = 'modellisa_token';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface RawUser {
  id: string;
  name: string;
  email: string;
  city: string;
  segment?: string;
  style_archetypes?: string[];
  hair_profile?: string | null;
  onboarding_completed?: boolean;
  height_cm?: number | null;
  weight_kg?: number | null;
  bust_cm?: number | null;
  waist_cm?: number | null;
  hips_cm?: number | null;
  plan?: string;
  plan_tier?: string;
}

interface RawGarment {
  id: string;
  name: string;
  category: GarmentCategory;
  color: string;
  color_hex: string;
  neutrality?: string;
  brand?: string | null;
  fabric?: string | null;
  season: Season;
  ideal_temp_min_c?: number | null;
  ideal_temp_max_c?: number | null;
  metal_tone?: string | null;
  occasions: string[];
  image_url: string;
  cutout_url?: string | null;
  wear_count: number;
  favorite: boolean;
  price?: number | null;
  created_at: string;
}

interface RawFinishingTouch {
  proportion_tip: string;
  accessories: string;
  nails: {
    color_name: string;
    color_hex: string;
    note: string;
  };
  hairstyle?: string | null;
}

interface RawOutfit {
  id: string;
  title: string;
  occasion: string;
  weather_fit: string;
  rationale: string;
  garment_ids: string[];
  finishing_touch?: RawFinishingTouch | null;
  tryon_image_url?: string | null;
  saved: boolean;
  created_at: string;
}

interface RawWeather {
  city: string;
  temperature_c: number;
  feels_like_c: number;
  condition: string;
  icon: 'sun' | 'cloud' | 'rain' | 'wind';
  min_c: number;
  max_c: number;
  humidity: number;
  advice: string;
}

interface RawTrip {
  id: string;
  destination: string;
  start_date: string;
  end_date: string;
  luggage_type?: string;
  climate_note: string;
  min_temp_c?: number | null;
  max_temp_c?: number | null;
  rain_chance_pct?: number | null;
  weather_source?: string;
  occasions: string[];
  accessories_note?: string | null;
  trip_nail_recommendation?: {
    color_name: string;
    color_hex: string;
    finish: string;
    note: string;
  } | null;
  packed_items?: {
    id: string;
    garment_id: string;
    role: string;
    wear_in_transit: boolean;
    planned_uses: number;
    is_packed: boolean;
  }[];
  day_outfits?: {
    id: string;
    day_number: number;
    day_label: string;
    shift: string;
    occasion: string;
    title: string;
    rationale: string;
    garment_ids: string[];
  }[];
  capsule_outfits_count: number;
}

const DEFAULT_PALETTE = ['#FAF8F5', '#171513', '#C6A477', '#72806E', '#9E6240'];

function normalizePlan(raw?: string): SubscriptionPlan {
  if (raw === 'style' || raw === 'atelier') return 'style';
  if (raw === 'tryon' || raw === 'maison') return 'tryon';
  return 'free';
}

function mapUser(raw: RawUser): UserProfile {
  const plan = normalizePlan(raw.plan_tier || raw.plan);
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    city: raw.city || 'São Paulo, BR',
    segment: (raw.segment || 'feminino') as SegmentType,
    styleArchetypes: raw.style_archetypes || [],
    hairProfile: raw.hair_profile ?? null,
    colorPalette: DEFAULT_PALETTE,
    measurements: {
      heightCm: raw.height_cm ?? null,
      weightKg: raw.weight_kg ?? null,
      bustCm: raw.bust_cm ?? null,
      waistCm: raw.waist_cm ?? null,
      hipsCm: raw.hips_cm ?? null,
    },
    plan,
    planTier: plan,
    onboardingCompleted: Boolean(raw.onboarding_completed),
  };
}

function mapGarment(raw: RawGarment): Garment {
  return {
    id: raw.id,
    name: raw.name,
    category: raw.category,
    color: raw.color,
    colorHex: raw.color_hex,
    neutrality: raw.neutrality,
    brand: raw.brand ?? undefined,
    fabric: raw.fabric ?? undefined,
    season: raw.season,
    idealTempMinC: raw.ideal_temp_min_c ?? null,
    idealTempMaxC: raw.ideal_temp_max_c ?? null,
    metalTone: raw.metal_tone ?? null,
    occasions: raw.occasions || [],
    imageUrl: raw.image_url,
    cutoutUrl: raw.cutout_url ?? undefined,
    wearCount: raw.wear_count ?? 0,
    favorite: Boolean(raw.favorite),
    price: raw.price ?? undefined,
    createdAt: raw.created_at,
  };
}

function mapFinishingTouch(raw?: RawFinishingTouch | null): FinishingTouch | null {
  if (!raw) return null;
  return {
    proportionTip: raw.proportion_tip,
    accessories: raw.accessories,
    nails: {
      colorName: raw.nails.color_name,
      colorHex: raw.nails.color_hex,
      note: raw.nails.note,
    },
    hairstyle: raw.hairstyle ?? null,
  };
}

function mapOutfit(raw: RawOutfit): Outfit {
  return {
    id: raw.id,
    title: raw.title,
    occasion: raw.occasion,
    weatherFit: raw.weather_fit,
    rationale: raw.rationale,
    garmentIds: raw.garment_ids || [],
    finishingTouch: mapFinishingTouch(raw.finishing_touch),
    tryOnImageUrl: raw.tryon_image_url ?? undefined,
    saved: Boolean(raw.saved),
    createdAt: raw.created_at,
  };
}

function mapWeather(raw: RawWeather): WeatherSummary {
  return {
    city: raw.city,
    temperatureC: raw.temperature_c,
    feelsLikeC: raw.feels_like_c,
    condition: raw.condition,
    icon: raw.icon,
    minC: raw.min_c,
    maxC: raw.max_c,
    humidity: raw.humidity,
    advice: raw.advice,
  };
}

function mapTrip(raw: RawTrip): TripPlan {
  return {
    id: raw.id,
    destination: raw.destination,
    startDate: raw.start_date,
    endDate: raw.end_date,
    luggageType: (raw.luggage_type === 'despachada' ? 'despachada' : 'bordo_10kg') as LuggageType,
    climateNote: raw.climate_note,
    minTempC: raw.min_temp_c ?? null,
    maxTempC: raw.max_temp_c ?? null,
    rainChancePct: raw.rain_chance_pct ?? null,
    weatherSource: raw.weather_source || 'seasonal-estimate',
    occasions: raw.occasions || [],
    accessoriesNote: raw.accessories_note ?? null,
    tripNailRecommendation: raw.trip_nail_recommendation
      ? {
          colorName: raw.trip_nail_recommendation.color_name,
          colorHex: raw.trip_nail_recommendation.color_hex,
          finish: raw.trip_nail_recommendation.finish,
          note: raw.trip_nail_recommendation.note,
        }
      : null,
    packedItems: (raw.packed_items || []).map((item) => ({
      id: item.id,
      garmentId: item.garment_id,
      role: item.role,
      wearInTransit: Boolean(item.wear_in_transit),
      plannedUses: item.planned_uses ?? 1,
      isPacked: Boolean(item.is_packed),
    })),
    dayOutfits: (raw.day_outfits || []).map((o) => ({
      id: o.id,
      dayNumber: o.day_number,
      dayLabel: o.day_label,
      shift: o.shift,
      occasion: o.occasion,
      title: o.title,
      rationale: o.rationale,
      garmentIds: o.garment_ids || [],
    })),
    capsuleOutfitsCount: raw.capsule_outfits_count ?? 0,
  };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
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
    let message = response.statusText || 'Erro na requisição da API ModeLLISA';
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody?.detail) {
        message = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail);
      }
    } catch {
      const text = await response.text().catch(() => '');
      if (text) message = text;
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  baseUrl: API_BASE_URL,

  async register(payload: {
    name: string;
    email: string;
    password: string;
    city?: string;
  }): Promise<{ accessToken: string; user: UserProfile }> {
    const data = await request<{ access_token: string; user: RawUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { accessToken: data.access_token, user: mapUser(data.user) };
  },

  async login(payload: {
    email: string;
    password: string;
  }): Promise<{ accessToken: string; user: UserProfile }> {
    const data = await request<{ access_token: string; user: RawUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { accessToken: data.access_token, user: mapUser(data.user) };
  },

  async getMe(): Promise<UserProfile> {
    const raw = await request<RawUser>('/auth/me');
    return mapUser(raw);
  },

  async updateProfile(payload: {
    name?: string;
    city?: string;
    segment?: SegmentType;
    styleArchetypes?: string[];
    hairProfile?: string | null;
    onboardingCompleted?: boolean;
  }): Promise<UserProfile> {
    const raw = await request<RawUser>('/auth/me/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: payload.name,
        city: payload.city,
        segment: payload.segment,
        style_archetypes: payload.styleArchetypes,
        hair_profile: payload.hairProfile,
        onboarding_completed: payload.onboardingCompleted,
      }),
    });
    return mapUser(raw);
  },

  async updateMeasurements(payload: BodyMeasurements): Promise<UserProfile> {
    const raw = await request<RawUser>('/auth/me/measurements', {
      method: 'PUT',
      body: JSON.stringify({
        height_cm: payload.heightCm ?? null,
        weight_kg: payload.weightKg ?? null,
        bust_cm: payload.bustCm ?? null,
        waist_cm: payload.waistCm ?? null,
        hips_cm: payload.hipsCm ?? null,
      }),
    });
    return mapUser(raw);
  },

  async listItems(): Promise<Garment[]> {
    const rows = await request<RawGarment[]>('/wardrobe/items');
    return rows.map(mapGarment);
  },

  async createItem(payload: {
    name: string;
    category: GarmentCategory;
    color: string;
    colorHex: string;
    brand?: string;
    fabric?: string;
    season: Season;
    occasions: string[];
    imageUrl: string;
    price?: number;
  }): Promise<Garment> {
    const raw = await request<RawGarment>('/wardrobe/items', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name,
        category: payload.category,
        color: payload.color,
        color_hex: payload.colorHex,
        brand: payload.brand ?? null,
        fabric: payload.fabric ?? null,
        season: payload.season,
        occasions: payload.occasions,
        image_url: payload.imageUrl,
        price: payload.price ?? null,
      }),
    });
    return mapGarment(raw);
  },

  async uploadItem(
    file: File,
    options?: {
      mode?: 'single_item' | 'person_photo';
      name?: string;
      brand?: string;
    }
  ): Promise<{
    mode: 'single_item' | 'person_photo';
    items: Garment[];
    skippedDueToLimit: number;
    message: string;
  }> {
    const form = new FormData();
    form.append('file', file);
    form.append('mode', options?.mode || 'single_item');
    if (options?.name?.trim()) form.append('name', options.name.trim());
    if (options?.brand?.trim()) form.append('brand', options.brand.trim());

    const raw = await request<{
      mode: 'single_item' | 'person_photo';
      items: RawGarment[];
      skipped_due_to_limit: number;
      message: string;
    }>('/wardrobe/items/upload', {
      method: 'POST',
      body: form,
    });
    return {
      mode: raw.mode,
      items: (raw.items || []).map(mapGarment),
      skippedDueToLimit: raw.skipped_due_to_limit ?? 0,
      message: raw.message || '',
    };
  },

  async toggleFavoriteItem(id: string): Promise<Garment> {
    const raw = await request<RawGarment>(`/wardrobe/items/${id}/favorite`, {
      method: 'PATCH',
    });
    return mapGarment(raw);
  },

  async deleteItem(id: string): Promise<void> {
    await request<void>(`/wardrobe/items/${id}`, {
      method: 'DELETE',
    });
  },

  async listOutfits(): Promise<Outfit[]> {
    const rows = await request<RawOutfit[]>('/studio/outfits');
    return rows.map(mapOutfit);
  },

  async createOutfit(payload: {
    title: string;
    occasion: string;
    weatherFit: string;
    rationale: string;
    garmentIds: string[];
  }): Promise<Outfit> {
    const raw = await request<RawOutfit>('/studio/outfits', {
      method: 'POST',
      body: JSON.stringify({
        title: payload.title,
        occasion: payload.occasion,
        weather_fit: payload.weatherFit,
        rationale: payload.rationale,
        garment_ids: payload.garmentIds,
        saved: true,
      }),
    });
    return mapOutfit(raw);
  },

  async recommendOutfit(payload: {
    occasion: string;
    city: string;
    garmentIds?: string[];
  }): Promise<Outfit> {
    const raw = await request<RawOutfit>('/studio/recommend', {
      method: 'POST',
      body: JSON.stringify({
        occasion: payload.occasion,
        city: payload.city,
        garment_ids: payload.garmentIds,
      }),
    });
    return mapOutfit(raw);
  },

  async generateTryOn(payload: {
    garmentIds: string[];
    posePrompt?: string;
  }): Promise<{ preview_url: string; notes: string; model_used: string }> {
    return request('/studio/tryon', {
      method: 'POST',
      body: JSON.stringify({
        garment_ids: payload.garmentIds,
        pose_prompt: payload.posePrompt,
      }),
    });
  },

  async getWeather(city: string): Promise<WeatherSummary> {
    const raw = await request<RawWeather>(`/studio/weather?city=${encodeURIComponent(city)}`);
    return mapWeather(raw);
  },

  async listTrips(): Promise<TripPlan[]> {
    const rows = await request<RawTrip[]>('/trips');
    return rows.map(mapTrip);
  },

  async generateTripPlan(payload: {
    destination: string;
    startDate: string;
    endDate: string;
    luggageType: LuggageType;
    occasions: string[];
  }): Promise<TripPlan> {
    const raw = await request<RawTrip>('/trips/generate', {
      method: 'POST',
      body: JSON.stringify({
        destination: payload.destination,
        start_date: payload.startDate,
        end_date: payload.endDate,
        luggage_type: payload.luggageType,
        occasions: payload.occasions,
      }),
    });
    return mapTrip(raw);
  },

  async toggleTripItem(
    tripId: string,
    itemId: string,
    isPacked?: boolean
  ): Promise<{ id: string; isPacked: boolean }> {
    const raw = await request<{ id: string; is_packed: boolean }>(
      `/trips/${tripId}/items/${itemId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(isPacked === undefined ? {} : { is_packed: isPacked }),
      }
    );
    return { id: raw.id, isPacked: Boolean(raw.is_packed) };
  },

  async deleteTrip(tripId: string): Promise<void> {
    await request<void>(`/trips/${tripId}`, {
      method: 'DELETE',
    });
  },

  async createCheckoutSession(
    plan: 'style' | 'tryon'
  ): Promise<{ checkout_url: string; plan: string; mode: 'stripe' | 'demo' }> {
    return request('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    });
  },
};
