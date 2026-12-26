import { useState } from 'react';
import { CloudSun, Droplets, Loader2, Plus, Sparkles, ThermometerSun } from 'lucide-react';
import { FlatLayCanvas } from '../components/FlatLayCanvas';
import { useApp } from '../context/AppContext';

const OCCASIONS = ['Trabalho', 'Almoço', 'Casual', 'Academia', 'Jantar', 'Viagem'];

export function TodayPage() {
  const {
    user,
    weather,
    garments,
    outfits,
    recommendDailyOutfit,
    setActiveTab,
    setQuickCaptureOpen,
  } = useApp();
  const [selectedOccasion, setSelectedOccasion] = useState('Trabalho');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const currentOutfit = outfits[0];
  const outfitGarments = currentOutfit
    ? garments.filter((g) => currentOutfit.garmentIds.includes(g.id))
    : [];

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      await recommendDailyOutfit(selectedOccasion);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível gerar o look agora.');
    } finally {
      setGenerating(false);
    }
  };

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
              {Math.round(weather.temperatureC)}°C
            </p>
            <div className="mt-1 flex items-center gap-3 text-[11px] text-espresso/60">
              <span className="inline-flex items-center gap-1">
                <ThermometerSun className="h-3 w-3" /> {Math.round(weather.minC)}° /{' '}
                {Math.round(weather.maxC)}°
              </span>
              <span className="inline-flex items-center gap-1">
                <Droplets className="h-3 w-3" /> {weather.humidity}%
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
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
                    : 'border border-espresso/10 bg-white text-espresso/70 hover:border-espresso/30'
                }`}
              >
                {occ}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={generating || garments.length === 0}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-espresso/90 disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Curando look...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-champagne" />
                <span>Gerar look com IA</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {garments.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-espresso/20 bg-white p-10 text-center">
            <h2 className="font-editorial text-2xl font-semibold text-espresso">
              Seu guarda-roupa está pronto para começar
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-espresso/60">
              Cadastre suas primeiras peças para a IA montar looks sob medida para o clima de{' '}
              {weather.city}.
            </p>
            <button
              type="button"
              onClick={() => setQuickCaptureOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
            >
              <Plus className="h-4 w-4" />
              <span>Catalogar primeira peça</span>
            </button>
          </div>
        ) : currentOutfit ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <FlatLayCanvas
                garments={outfitGarments}
                title={`Look para ${currentOutfit.occasion}`}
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
        ) : (
          <div className="rounded-3xl border border-espresso/10 bg-white p-8 text-center">
            <h2 className="font-editorial text-2xl font-semibold text-espresso">
              Você já tem {garments.length} {garments.length === 1 ? 'peça' : 'peças'} no closet!
            </h2>
            <p className="mt-2 text-sm text-espresso/60">
              Clique em <strong>Gerar look com IA</strong> acima para receber sua primeira curadoria
              personalizada.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
