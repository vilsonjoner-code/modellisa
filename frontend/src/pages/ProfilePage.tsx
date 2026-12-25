import { Crown, MapPin, Palette, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ProfilePage() {
  const { user, garments, outfits, setPlansModalOpen, updateUser } = useApp();

  const totalWears = garments.reduce((acc, item) => acc + item.wearCount, 0);
  const totalValue = garments.reduce((acc, item) => acc + (item.price || 0), 0);
  const avgCpw = totalWears > 0 ? Math.round(totalValue / totalWears) : 0;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-espresso font-editorial text-2xl font-semibold text-ivory">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="font-editorial text-3xl font-semibold text-espresso">{user.name}</h1>
              <p className="text-xs text-espresso/60">{user.email}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-terracotta">
                <MapPin className="h-3.5 w-3.5" /> {user.city}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPlansModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
          >
            <Crown className="h-4 w-4 text-champagne" />
            <span className="capitalize">Plano {user.plan}</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-linen p-4 text-center">
            <p className="font-editorial text-3xl font-semibold text-espresso">{garments.length}</p>
            <p className="text-[11px] text-espresso/60">Peças no closet</p>
          </div>
          <div className="rounded-2xl bg-linen p-4 text-center">
            <p className="font-editorial text-3xl font-semibold text-espresso">{outfits.length}</p>
            <p className="text-[11px] text-espresso/60">Looks salvos</p>
          </div>
          <div className="rounded-2xl bg-linen p-4 text-center">
            <p className="font-editorial text-3xl font-semibold text-espresso">R$ {avgCpw}</p>
            <p className="text-[11px] text-espresso/60">Custo médio/uso</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
            <Sparkles className="h-3.5 w-3.5" /> DNA de Estilo
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {user.styleArchetypes.map((style) => (
              <span
                key={style}
                className="rounded-full bg-linen px-3.5 py-1.5 text-xs font-medium text-espresso"
              >
                {style}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => updateUser({ onboardingCompleted: false })}
            className="mt-5 text-xs font-medium text-terracotta underline underline-offset-4 hover:text-espresso"
          >
            Refazer questionário de estilo
          </button>
        </div>

        <div className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
            <Palette className="h-3.5 w-3.5" /> Cartela Pessoal
          </div>
          <div className="mt-4 flex items-center gap-3">
            {user.colorPalette.map((hex) => (
              <div key={hex} className="flex flex-col items-center gap-1">
                <span
                  className="h-10 w-10 rounded-full border border-espresso/15 shadow-sm"
                  style={{ backgroundColor: hex }}
                />
                <span className="font-mono text-[10px] text-espresso/55">{hex}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
