import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  INITIAL_OUTFITS,
  INITIAL_TRIPS,
  INITIAL_USER,
  INITIAL_WEATHER,
  MOCK_GARMENTS,
} from '../data/mockCatalog';
import type {
  AppTab,
  Garment,
  Outfit,
  SubscriptionPlan,
  TripPlan,
  UserProfile,
  WeatherSummary,
} from '../types';

interface AppContextValue {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  user: UserProfile;
  updateUser: (patch: Partial<UserProfile>) => void;
  completeOnboarding: (payload: { name: string; city: string; styleArchetypes: string[] }) => void;
  weather: WeatherSummary;
  garments: Garment[];
  addGarment: (garment: Omit<Garment, 'id' | 'createdAt' | 'wearCount'>) => void;
  toggleFavoriteGarment: (id: string) => void;
  removeGarment: (id: string) => void;
  outfits: Outfit[];
  saveOutfit: (outfit: Omit<Outfit, 'id' | 'createdAt'>) => void;
  trips: TripPlan[];
  addTrip: (trip: Omit<TripPlan, 'id'>) => void;
  togglePackedItem: (tripId: string, garmentId: string) => void;
  isQuickCaptureOpen: boolean;
  setQuickCaptureOpen: (open: boolean) => void;
  isPlansModalOpen: boolean;
  setPlansModalOpen: (open: boolean) => void;
  selectPlan: (plan: SubscriptionPlan) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [weather, setWeather] = useState<WeatherSummary>(INITIAL_WEATHER);
  const [garments, setGarments] = useState<Garment[]>(MOCK_GARMENTS);
  const [outfits, setOutfits] = useState<Outfit[]>(INITIAL_OUTFITS);
  const [trips, setTrips] = useState<TripPlan[]>(INITIAL_TRIPS);
  const [isQuickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [isPlansModalOpen, setPlansModalOpen] = useState(false);

  const updateUser = (patch: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...patch }));
    if (patch.city) {
      setWeather((prev) => ({ ...prev, city: patch.city!.split(',')[0].trim() }));
    }
  };

  const completeOnboarding = (payload: {
    name: string;
    city: string;
    styleArchetypes: string[];
  }) => {
    updateUser({
      name: payload.name || INITIAL_USER.name,
      city: payload.city || INITIAL_USER.city,
      styleArchetypes: payload.styleArchetypes.length
        ? payload.styleArchetypes
        : INITIAL_USER.styleArchetypes,
      onboardingCompleted: true,
    });
  };

  const addGarment = (garment: Omit<Garment, 'id' | 'createdAt' | 'wearCount'>) => {
    const newItem: Garment = {
      ...garment,
      id: `g_${Date.now()}`,
      wearCount: 0,
      createdAt: new Date().toISOString(),
    };
    setGarments((prev) => [newItem, ...prev]);
  };

  const toggleFavoriteGarment = (id: string) => {
    setGarments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item))
    );
  };

  const removeGarment = (id: string) => {
    setGarments((prev) => prev.filter((item) => item.id !== id));
  };

  const saveOutfit = (outfit: Omit<Outfit, 'id' | 'createdAt'>) => {
    const newOutfit: Outfit = {
      ...outfit,
      id: `out_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setOutfits((prev) => [newOutfit, ...prev]);
  };

  const addTrip = (trip: Omit<TripPlan, 'id'>) => {
    setTrips((prev) => [{ ...trip, id: `trip_${Date.now()}` }, ...prev]);
  };

  const togglePackedItem = (tripId: string, garmentId: string) => {
    setTrips((prev) =>
      prev.map((trip) =>
        trip.id !== tripId
          ? trip
          : {
              ...trip,
              packingList: trip.packingList.map((item) =>
                item.garmentId === garmentId ? { ...item, packed: !item.packed } : item
              ),
            }
      )
    );
  };

  const selectPlan = (plan: SubscriptionPlan) => {
    const credits = plan === 'maison' ? 120 : plan === 'atelier' ? 30 : 3;
    setUser((prev) => ({ ...prev, plan, tryOnCreditsRemaining: credits }));
    setPlansModalOpen(false);
  };

  const value = useMemo<AppContextValue>(
    () => ({
      activeTab,
      setActiveTab,
      user,
      updateUser,
      completeOnboarding,
      weather,
      garments,
      addGarment,
      toggleFavoriteGarment,
      removeGarment,
      outfits,
      saveOutfit,
      trips,
      addTrip,
      togglePackedItem,
      isQuickCaptureOpen,
      setQuickCaptureOpen,
      isPlansModalOpen,
      setPlansModalOpen,
      selectPlan,
    }),
    [activeTab, user, weather, garments, outfits, trips, isQuickCaptureOpen, isPlansModalOpen]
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
