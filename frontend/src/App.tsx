import { Loader2 } from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { BrandLogo } from './components/BrandLogo';
import { InstallAppBanner } from './components/InstallAppBanner';
import { PlansModal } from './components/PlansModal';
import { QuickCaptureSheet } from './components/QuickCaptureSheet';
import { useApp } from './context/AppContext';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProfilePage } from './pages/ProfilePage';
import { StudioPage } from './pages/StudioPage';
import { TodayPage } from './pages/TodayPage';
import { TripsPage } from './pages/TripsPage';
import { WardrobePage } from './pages/WardrobePage';

export default function App() {
  const { activeTab, authLoading, user } = useApp();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ivory text-espresso">
        <BrandLogo />
        <div className="inline-flex items-center gap-2 text-xs text-espresso/60">
          <Loader2 className="h-4 w-4 animate-spin text-terracotta" />
          <span>Carregando seu atelier...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (!user.onboardingCompleted) {
    return <OnboardingPage />;
  }

  return (
    <div className="min-h-screen bg-ivory pb-24 text-espresso">
      <AppHeader />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {activeTab === 'today' && <TodayPage />}
        {activeTab === 'wardrobe' && <WardrobePage />}
        {activeTab === 'studio' && <StudioPage />}
        {activeTab === 'trips' && <TripsPage />}
        {activeTab === 'profile' && <ProfilePage />}
      </main>

      <BottomNav />
      <InstallAppBanner />
      <QuickCaptureSheet />
      <PlansModal />
    </div>
  );
}
