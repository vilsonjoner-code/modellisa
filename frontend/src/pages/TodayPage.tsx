import { useState } from 'react';
import { CloudSun, Droplets, RefreshCw, Sparkles, ThermometerSun } from 'lucide-react';
import { FlatLayCanvas } from '../components/FlatLayCanvas';
import { useApp } from '../context/AppContext';

const OCCASIONS = ['Trabalho', 'Almoço', 'Casual', 'Jantar', 'Viagem'];

export function TodayPage() {
  const { user, weather, garments, outfits, setActiveTab } = useApp();
  const [selectedOccasion, setSelectedOccasion] = useState('Trabalho');
  const [outfitIndex, setOutfitIndex] = useState(0);

  const currentOutfit = outfits[outfitIndex % Math.max(outfits.length, 1)];
  const outfitGarments = currentOutfit
    ? garments.filter((g) => currentOutfit.garmentIds.includes(g.id))
    : [];

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
            Curadoria de Hoje
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-espresso sm:text-4xl">
            Bom dia, {user.name}
          </h1>
          <p className="mt-1.5 max-w-lg text-sm text-espresso/65">{weather.advice}</p>
        </div>

        <div className="flex items-center gap-4 rounded-2xl bg-linen px-4 py-3">
          <CloudSun className="h-9 w-9 text-terracotta" />
          <div>
            <p className="text-xs font-medium text-espresso/60">{weather.city}</p>
            <p className="text-2xl font-semibold leading-none text-espresso">
              {weather.temperatureC}°C
            </p>
            <div className="mt-1 flex items-center gap-3 text-[11px] text-espresso/60">
              <span className="inline-flex items-center gap-1">
                <ThermometerSun className="h-3 w-3" /> {weather.minC}° / {weather.maxC}°
              </span>
              <span className="inline-flex items-center gap-1">
                <Droplets className="h-3 w-3" /> {weather.humidity}%
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map((occ) => (
              <button
                key={occ}
                type="button"
                onClick={() => setSelectedOccasion(occ)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedOccasion === occ
                    ? 'bg-espresso text-ivory'
                    : 'bg-white text-espresso/70 border border-espresso/10 hover:border-espresso/30'
                }`}
              >
                {occ}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOutfitIndex((i) => i + 1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-3.5 py-1.5 text-xs font-medium text-espresso transition hover:border-espresso"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Outra sugestão</span>
          </button>
        </div>

        {currentOutfit && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <FlatLayCanvas
                garments={outfitGarments}
                title={`Look para ${selectedOccasion}`}
              />
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm lg:col-span-5">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-linen px-3 py-1 text-[11px] font-medium text-terracotta">
                  <Sparkles className="h-3 w-3" /> {currentOutfit.weatherFit}
                </span>
                <h2 className="mt-3 font-editorial text-3xl font-semibold text-espresso">
                  {currentOutfit.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-espresso/70">
                  {currentOutfit.rationale}
                </p>

                <div className="mt-5 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso/50">
                    Peças selecionadas
                  </p>
                  <ul className="space-y-1.5">
                    {outfitGarments.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between rounded-xl bg-ivory px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-espresso">{item.name}</span>
                        <span className="text-espresso/50">{item.brand || item.color}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('studio')}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
              >
                <Sparkles className="h-3.5 w-3.5 text-champagne" />
                <span>Abrir no Estúdio & Provador IA</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
