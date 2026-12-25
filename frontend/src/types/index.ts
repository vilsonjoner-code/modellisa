export type AppTab = 'today' | 'wardrobe' | 'studio' | 'trips' | 'profile';

export type GarmentCategory =
  | 'top'
  | 'bottom'
  | 'dress'
  | 'outerwear'
  | 'shoes'
  | 'bag'
  | 'accessory';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all';

export type SubscriptionPlan = 'free' | 'atelier' | 'maison';

export type SegmentType = 'feminino' | 'masculino' | 'sem_genero';

export interface BodyMeasurements {
  heightCm?: number | null;
  weightKg?: number | null;
  bustCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
}

export interface Garment {
  id: string;
  name: string;
  category: GarmentCategory;
  color: string;
  colorHex: string;
  brand?: string;
  fabric?: string;
  season: Season;
  occasions: string[];
  imageUrl: string;
  cutoutUrl?: string;
  wearCount: number;
  favorite: boolean;
  price?: number;
  createdAt: string;
}

export interface FlatLayPlacement {
  garmentId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
}

export interface Outfit {
  id: string;
  title: string;
  occasion: string;
  weatherFit: string;
  rationale: string;
  garmentIds: string[];
  placements?: FlatLayPlacement[];
  tryOnImageUrl?: string;
  createdAt: string;
  saved: boolean;
}

export interface WeatherSummary {
  city: string;
  temperatureC: number;
  feelsLikeC: number;
  condition: string;
  icon: 'sun' | 'cloud' | 'rain' | 'wind';
  minC: number;
  maxC: number;
  humidity: number;
  advice: string;
}

export interface PackingItem {
  garmentId: string;
  packed: boolean;
  role: string;
}

export interface TripPlan {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  climateNote: string;
  occasions: string[];
  packingList: PackingItem[];
  capsuleOutfitsCount: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  city: string;
  segment: SegmentType;
  styleArchetypes: string[];
  colorPalette: string[];
  measurements: BodyMeasurements;
  plan: SubscriptionPlan;
  planTier: SubscriptionPlan;
  tryOnCreditsRemaining: number;
  onboardingCompleted: boolean;
}
