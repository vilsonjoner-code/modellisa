import { Crown, Plus, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

export function AppHeader() {
  const { user, setQuickCaptureOpen, setPlansModalOpen } = useApp();
  if (!user) return null;

  return (
    <header className="sticky top-0 z-30 border-b border-espresso/10 bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <BrandLogo />

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setPlansModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-champagne/60 bg-linen px-3 py-1.5 text-xs font-medium text-espresso transition hover:border-espresso/40"
          >
            <Crown className="h-3.5 w-3.5 text-terracotta" />
            <span className="capitalize">{user.planTier}</span>
            <span className="hidden text-espresso/50 sm:inline">
              · {user.tryOnCreditsRemaining} créditos
            </span>
          </button>

          <button
            type="button"
            onClick={() => setQuickCaptureOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-3.5 py-1.5 text-xs font-medium text-ivory shadow-sm transition hover:bg-espresso/90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova peça</span>
            <Sparkles className="hidden h-3 w-3 text-champagne sm:inline" />
          </button>
        </div>
      </div>
    </header>
  );
}
