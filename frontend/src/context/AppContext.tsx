import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { INITIAL_WEATHER } from '../data/mockCatalog';
import { ApiError, TOKEN_STORAGE_KEY, api } from '../services/api';
import type {
  AppTab,
  BodyMeasurements,
  Garment,
  HairSuggestionItem,
  LuggageType,
  Outfit,
  SegmentType,
  SubscriptionPlan,
  TripPlan,
  UserHairProfile,
  UserProfile,
  WeatherSummary,
} from '../types';

interface AppContextValue {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  authLoading: boolean;
  isAuthenticated: boolean;
  user: UserProfile | null;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    city?: string;
  }) => Promise<void>;
  logout: () => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  uploadHairProfilePhotos: (files: {
    frontFace?: File | null;
    leftProfile?: File | null;
    rightProfile?: File | null;
    backNeck?: File | null;
  }) => Promise<UserHairProfile>;
  completeOnboarding: (payload: {
    name: string;
    city: string;
    segment: SegmentType;
    styleArchetypes: string[];
    hairProfile?: string | null;
    measurements: BodyMeasurements;
  }) => Promise<void>;
  weather: WeatherSummary;
  garments: Garment[];
  refreshWardrobe: () => Promise<void>;
  addGarment: (garment: Omit<Garment, 'id' | 'createdAt' | 'wearCount'>) => Promise<boolean>;
  uploadGarmentPhoto: (
    file: File,
    options?: {
      mode?: 'single_item' | 'person_photo';
      name?: string;
      brand?: string;
    }
  ) => Promise<{ items: Garment[]; skippedDueToLimit: number; message: string } | null>;
  toggleFavoriteGarment: (id: string) => Promise<void>;
  removeGarment: (id: string) => Promise<void>;
  outfits: Outfit[];
  recommendDailyOutfit: (occasion: string) => Promise<Outfit | null>;
  saveOutfit: (outfit: Omit<Outfit, 'id' | 'createdAt'>) => Promise<Outfit | null>;
  saveOutfitHairstyle: (outfitId: string, hairstyle: HairSuggestionItem) => Promise<Outfit>;
  trips: TripPlan[];
  addTrip: (payload: {
    destination: string;
    startDate: string;
    endDate: string;
    luggageType: LuggageType;
    occasions: string[];
  }) => Promise<TripPlan | null>;
  togglePackedItem: (tripId: string, itemId: string) => Promise<void>;
  deleteTrip: (tripId: string) => Promise<void>;
  isQuickCaptureOpen: boolean;
  setQuickCaptureOpen: (open: boolean) => void;
  isPlansModalOpen: boolean;
  setPlansModalOpen: (open: boolean) => void;
  openPlansWithReason: (reason?: string) => void;
  planLimitReason: string | null;
  clearPlanLimitReason: () => void;
  selectPlan: (plan: SubscriptionPlan) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [weather, setWeather] = useState<WeatherSummary>(INITIAL_WEATHER);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [trips, setTrips] = useState<TripPlan[]>([]);
  const [isQuickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [isPlansModalOpen, setPlansModalOpen] = useState(false);
  const [planLimitReason, setPlanLimitReason] = useState<string | null>(null);

  const handlePaymentRequired = useCallback((err: unknown): boolean => {
    if (err instanceof ApiError && err.status === 402) {
      setPlanLimitReason(err.message);
      setQuickCaptureOpen(false);
      setPlansModalOpen(true);
      return true;
    }
    return false;
  }, []);

  const hydrateUserData = useCallback(async (profile: UserProfile) => {
    const [itemsRes, outfitsRes, tripsRes, weatherRes] = await Promise.allSettled([
      api.listItems(),
      api.listOutfits(),
      api.listTrips(),
      api.getWeather(profile.city || 'São Paulo'),
    ]);

    if (itemsRes.status === 'fulfilled') setGarments(itemsRes.value);
    if (outfitsRes.status === 'fulfilled') setOutfits(outfitsRes.value);
    if (tripsRes.status === 'fulfilled') setTrips(tripsRes.value);
    if (weatherRes.status === 'fulfilled') setWeather(weatherRes.value);
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        if (active) setAuthLoading(false);
        return;
      }
      try {
        const me = await api.getMe();
        if (!active) return;
        setUser(me);
        await hydrateUserData(me);
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (active) setUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [hydrateUserData]);

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const { accessToken, user: loggedUser } = await api.login(payload);
      localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
      setUser(loggedUser);
      await hydrateUserData(loggedUser);
    },
    [hydrateUserData]
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; city?: string }) => {
      const { accessToken, user: createdUser } = await api.register(payload);
      localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
      setUser(createdUser);
      await hydrateUserData(createdUser);
    },
    [hydrateUserData]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
    setGarments([]);
    setOutfits([]);
    setTrips([]);
    setActiveTab('today');
  }, []);

  const updateUser = useCallback((patch: Partial<UserProfile>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const uploadHairProfilePhotos = useCallback(
    async (files: {
      frontFace?: File | null;
      leftProfile?: File | null;
      rightProfile?: File | null;
      backNeck?: File | null;
    }): Promise<UserHairProfile> => {
      const updatedHair = await api.uploadHairProfilePhotos(files);
      const summaryParts = [
        updatedHair.faceShape ? `Rosto ${updatedHair.faceShape}` : null,
        updatedHair.hairLength ? `Comprimento ${updatedHair.hairLength}` : null,
        updatedHair.hairTexture || null,
        updatedHair.hairDensity ? `Volume ${updatedHair.hairDensity}` : null,
        updatedHair.hairColor || null,
      ].filter(Boolean);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              hairProfile: summaryParts.length ? summaryParts.join(' • ') : prev.hairProfile,
              hairProfileDetails: updatedHair,
            }
          : prev
      );
      return updatedHair;
    },
    []
  );

  const completeOnboarding = useCallback(
    async (payload: {
      name: string;
      city: string;
      segment: SegmentType;
      styleArchetypes: string[];
      hairProfile?: string | null;
      measurements: BodyMeasurements;
    }) => {
      await api.updateProfile({
        name: payload.name,
        city: payload.city,
        segment: payload.segment,
        styleArchetypes: payload.styleArchetypes,
        hairProfile: payload.hairProfile,
        onboardingCompleted: true,
      });
      const updated = await api.updateMeasurements(payload.measurements);
      setUser(updated);
      try {
        const w = await api.getWeather(updated.city);
        setWeather(w);
      } catch {
        // mantém clima atual
      }
    },
    []
  );

  const refreshWardrobe = useCallback(async () => {
    const items = await api.listItems();
    setGarments(items);
  }, []);

  const addGarment = useCallback(
    async (garment: Omit<Garment, 'id' | 'createdAt' | 'wearCount'>): Promise<boolean> => {
      try {
        const created = await api.createItem({
          name: garment.name,
          category: garment.category,
          color: garment.color,
          colorHex: garment.colorHex,
          brand: garment.brand,
          fabric: garment.fabric,
          season: garment.season,
          occasions: garment.occasions,
          imageUrl: garment.imageUrl,
          price: garment.price,
        });
        setGarments((prev) => [created, ...prev]);
        return true;
      } catch (err) {
        if (handlePaymentRequired(err)) {
          return false;
        }
        throw err;
      }
    },
    [handlePaymentRequired]
  );

  const uploadGarmentPhoto = useCallback(
    async (
      file: File,
      options?: {
        mode?: 'single_item' | 'person_photo';
        name?: string;
        brand?: string;
      }
    ): Promise<{ items: Garment[]; skippedDueToLimit: number; message: string } | null> => {
      try {
        const res = await api.uploadItem(file, options);
        if (res.items.length > 0) {
          setGarments((prev) => [...res.items, ...prev]);
        }
        if (res.skippedDueToLimit > 0) {
          setPlanLimitReason(res.message);
          setPlansModalOpen(true);
        }
        return {
          items: res.items,
          skippedDueToLimit: res.skippedDueToLimit,
          message: res.message,
        };
      } catch (err) {
        if (handlePaymentRequired(err)) {
          return null;
        }
        throw err;
      }
    },
    [handlePaymentRequired]
  );

  const toggleFavoriteGarment = useCallback(async (id: string) => {
    const updated = await api.toggleFavoriteItem(id);
    setGarments((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }, []);

  const removeGarment = useCallback(async (id: string) => {
    await api.deleteItem(id);
    setGarments((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const recommendDailyOutfit = useCallback(
    async (occasion: string): Promise<Outfit | null> => {
      try {
        const created = await api.recommendOutfit({
          occasion,
          city: user?.city || weather.city,
        });
        setOutfits((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        if (handlePaymentRequired(err)) {
          return null;
        }
        throw err;
      }
    },
    [handlePaymentRequired, user?.city, weather.city]
  );

  const saveOutfit = useCallback(
    async (outfit: Omit<Outfit, 'id' | 'createdAt'>): Promise<Outfit | null> => {
      try {
        const created = await api.createOutfit({
          title: outfit.title,
          occasion: outfit.occasion,
          weatherFit: outfit.weatherFit,
          rationale: outfit.rationale,
          garmentIds: outfit.garmentIds,
          finishingTouch: outfit.finishingTouch ?? null,
        });
        setOutfits((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        if (handlePaymentRequired(err)) {
          return null;
        }
        throw err;
      }
    },
    [handlePaymentRequired]
  );

  const saveOutfitHairstyle = useCallback(
    async (outfitId: string, hairstyle: HairSuggestionItem): Promise<Outfit> => {
      const updated = await api.saveOutfitHairstyle(outfitId, hairstyle);
      setOutfits((prev) => prev.map((item) => (item.id === outfitId ? updated : item)));
      return updated;
    },
    []
  );

  const addTrip = useCallback(
    async (payload: {
      destination: string;
      startDate: string;
      endDate: string;
      luggageType: LuggageType;
      occasions: string[];
    }): Promise<TripPlan | null> => {
      try {
        const created = await api.generateTripPlan(payload);
        setTrips((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        if (handlePaymentRequired(err)) {
          return null;
        }
        throw err;
      }
    },
    [handlePaymentRequired]
  );

  const togglePackedItem = useCallback(async (tripId: string, itemId: string) => {
    const updated = await api.toggleTripItem(tripId, itemId);
    setTrips((prev) =>
      prev.map((trip) =>
        trip.id !== tripId
          ? trip
          : {
              ...trip,
              packedItems: trip.packedItems.map((item) =>
                item.id === itemId ? { ...item, isPacked: updated.isPacked } : item
              ),
            }
      )
    );
  }, []);

  const deleteTrip = useCallback(async (tripId: string) => {
    await api.deleteTrip(tripId);
    setTrips((prev) => prev.filter((trip) => trip.id !== tripId));
  }, []);

  const selectPlan = useCallback(async (plan: SubscriptionPlan) => {
    if (plan === 'free') {
      setPlansModalOpen(false);
      return;
    }
    await api.createCheckoutSession(plan);
    const refreshed = await api.getMe();
    setUser(refreshed);
    setPlanLimitReason(null);
    setPlansModalOpen(false);
  }, []);

  const clearPlanLimitReason = useCallback(() => setPlanLimitReason(null), []);

  const openPlansWithReason = useCallback((reason?: string) => {
    if (reason) setPlanLimitReason(reason);
    setPlansModalOpen(true);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      authLoading,
      isAuthenticated: Boolean(user),
      user,
      login,
      register,
      logout,
      updateUser,
      uploadHairProfilePhotos,
      completeOnboarding,
      weather,
      garments,
      refreshWardrobe,
      addGarment,
      uploadGarmentPhoto,
      toggleFavoriteGarment,
      removeGarment,
      outfits,
      recommendDailyOutfit,
      saveOutfit,
      saveOutfitHairstyle,
      trips,
      addTrip,
      togglePackedItem,
      deleteTrip,
      isQuickCaptureOpen,
      setQuickCaptureOpen,
      isPlansModalOpen,
      setPlansModalOpen,
      openPlansWithReason,
      planLimitReason,
      clearPlanLimitReason,
      selectPlan,
    }),
    [
      activeTab,
      authLoading,
      user,
      login,
      register,
      logout,
      updateUser,
      uploadHairProfilePhotos,
      completeOnboarding,
      weather,
      garments,
      refreshWardrobe,
      addGarment,
      uploadGarmentPhoto,
      toggleFavoriteGarment,
      removeGarment,
      outfits,
      recommendDailyOutfit,
      saveOutfit,
      saveOutfitHairstyle,
      trips,
      addTrip,
      togglePackedItem,
      deleteTrip,
      isQuickCaptureOpen,
      isPlansModalOpen,
      openPlansWithReason,
      planLimitReason,
      clearPlanLimitReason,
      selectPlan,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp deve ser utilizado dentro de AppProvider');
  }
  return ctx;
}
