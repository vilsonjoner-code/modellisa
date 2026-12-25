import { Crown, Plus, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

const PLAN_SHORT_NAMES = {
  free: 'Grátis',
  style: 'Estilo',
  tryon: 'Provador',
} as const;

export function AppHeader() {
  const { user, garments, setQuickCaptureOpen, setPlansModalOpen } = useApp();
  if (!user) return null;

  const pieceCounter =
    user.planTier === 'free'
      ? `${garments.length}/10 peças`
      : user.planTier === 'style'
      ? `${garments.length}/100 peças`
      : `${garments.length} peças • Ilimitado`;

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
            <span>{PLAN_SHORT_NAMES[user.planTier]}</span>
            <span className="text-espresso/60">· {pieceCounter}</span>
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
