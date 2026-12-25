import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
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
  const { activeTab, user } = useApp();

  if (!user.onboardingCompleted) {
    return <OnboardingPage />;
  }

  return (
    <div className="min-h-screen bg-ivory text-espresso pb-24">
      <AppHeader />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {activeTab === 'today' && <TodayPage />}
        {activeTab === 'wardrobe' && <WardrobePage />}
        {activeTab === 'studio' && <StudioPage />}
        {activeTab === 'trips' && <TripsPage />}
        {activeTab === 'profile' && <ProfilePage />}
      </main>

      <BottomNav />
      <QuickCaptureSheet />
      <PlansModal />
    </div>
  );
}
