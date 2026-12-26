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

export type SubscriptionPlan = 'free' | 'style' | 'tryon';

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
  neutrality?: string;
  brand?: string;
  fabric?: string;
  season: Season;
  idealTempMinC?: number | null;
  idealTempMaxC?: number | null;
  metalTone?: string | null;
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

export interface NailSuggestion {
  colorName: string;
  colorHex: string;
  note: string;
}

export type HairStyleCategory = 'preso' | 'semi-preso' | 'solto' | 'trançado';
export type HairDifficulty = 'fácil' | 'médio' | 'salão';

export interface UserHairProfile {
  frontFaceUrl?: string | null;
  leftProfileUrl?: string | null;
  rightProfileUrl?: string | null;
  backNeckUrl?: string | null;
  faceShape?: string | null;
  hairLength?: string | null;
  hairTexture?: string | null;
  hairDensity?: string | null;
  hairColor?: string | null;
  updatedAt?: string | null;
  photosCount: number;
  isComplete: boolean;
}

export interface HairSuggestionItem {
  title: string;
  styleCategory: HairStyleCategory;
  whyItFits: string;
  difficulty: HairDifficulty;
  accessoriesTip: string;
  stepByStep: string;
}

export interface HairSuggestionsResponse {
  occasion: string;
  weatherContext?: string | null;
  planTier: SubscriptionPlan;
  totalGenerated: number;
  unlockedCount: number;
  upgradeRequired: boolean;
  upgradeMessage?: string | null;
  hairProfileComplete: boolean;
  photosCount: number;
  suggestions: HairSuggestionItem[];
}

export interface FinishingTouch {
  proportionTip: string;
  accessories: string;
  nails: NailSuggestion;
  hairstyle?: string | null;
  selectedHairstyle?: HairSuggestionItem | null;
}

export interface Outfit {
  id: string;
  title: string;
  occasion: string;
  weatherFit: string;
  rationale: string;
  garmentIds: string[];
  finishingTouch?: FinishingTouch | null;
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

export type LuggageType = 'bordo_10kg' | 'despachada';

export interface TripNailRecommendation {
  colorName: string;
  colorHex: string;
  finish: string;
  note: string;
}

export interface TripPackedItem {
  id: string;
  garmentId: string;
  role: string;
  wearInTransit: boolean;
  plannedUses: number;
  isPacked: boolean;
}

export interface TripDayOutfit {
  id: string;
  dayNumber: number;
  dayLabel: string;
  shift: 'embarque' | 'dia' | 'noite' | string;
  occasion: string;
  title: string;
  rationale: string;
  garmentIds: string[];
}

export interface TripPlan {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  luggageType: LuggageType;
  climateNote: string;
  minTempC?: number | null;
  maxTempC?: number | null;
  rainChancePct?: number | null;
  weatherSource: string;
  occasions: string[];
  accessoriesNote?: string | null;
  tripNailRecommendation?: TripNailRecommendation | null;
  packedItems: TripPackedItem[];
  dayOutfits: TripDayOutfit[];
  capsuleOutfitsCount: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  city: string;
  segment: SegmentType;
  styleArchetypes: string[];
  hairProfile?: string | null;
  hairProfileDetails?: UserHairProfile | null;
  colorPalette: string[];
  measurements: BodyMeasurements;
  plan: SubscriptionPlan;
  planTier: SubscriptionPlan;
  onboardingCompleted: boolean;
}
