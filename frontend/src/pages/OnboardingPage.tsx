import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Loader2, Ruler, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { HairProfileSection } from '../components/HairProfileSection';
import { useApp } from '../context/AppContext';
import { STYLE_ARCHETYPES } from '../data/mockCatalog';
import type { SegmentType } from '../types';

const SEGMENTS: { id: SegmentType; label: string }[] = [
  { id: 'feminino', label: 'Feminino' },
  { id: 'masculino', label: 'Masculino' },
  { id: 'sem_genero', label: 'Sem gênero' },
];

function parseOptionalNumber(val: string): number | null {
  const trimmed = val.trim().replace(',', '.');
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function OnboardingPage() {
  const { user, completeOnboarding } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [city, setCity] = useState(user?.city || 'São Paulo, BR');
  const [segment, setSegment] = useState<SegmentType>(user?.segment || 'feminino');
  const [selectedStyles, setSelectedStyles] = useState<string[]>(
    user?.styleArchetypes?.length ? user.styleArchetypes : ['Minimalista Urbano']
  );
  const [hairProfile, setHairProfile] = useState(user?.hairProfile || '');

  const [heightCm, setHeightCm] = useState(
    user?.measurements.heightCm ? String(user.measurements.heightCm) : ''
  );
  const [weightKg, setWeightKg] = useState(
    user?.measurements.weightKg ? String(user.measurements.weightKg) : ''
  );
  const [bustCm, setBustCm] = useState(
    user?.measurements.bustCm ? String(user.measurements.bustCm) : ''
  );
  const [waistCm, setWaistCm] = useState(
    user?.measurements.waistCm ? String(user.measurements.waistCm) : ''
  );
  const [hipsCm, setHipsCm] = useState(
    user?.measurements.hipsCm ? String(user.measurements.hipsCm) : ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleStyle = (style: string) => {
    setSelectedStyles((prev) =>
      prev.includes(style) ? prev.filter((item) => item !== style) : [...prev, style]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await completeOnboarding({
        name: name.trim(),
        city: city.trim(),
        segment,
        styleArchetypes: selectedStyles,
        hairProfile: hairProfile.trim() || null,
        measurements: {
          heightCm: parseOptionalNumber(heightCm),
          weightKg: parseOptionalNumber(weightKg),
          bustCm: parseOptionalNumber(bustCm),
          waistCm: parseOptionalNumber(waistCm),
          hipsCm: parseOptionalNumber(hipsCm),
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar perfil e medidas.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-ivory px-5 py-10 text-espresso">
      <div className="mx-auto w-full max-w-2xl">
        <BrandLogo />

        <div className="mt-8">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-linen px-3 py-1 text-xs font-medium text-terracotta">
            <Sparkles className="h-3.5 w-3.5" /> Perfil & Medidas Pessoais
          </p>
          <h1 className="mt-4 font-editorial text-4xl font-semibold leading-tight sm:text-5xl">
            Personalize seu atelier digital.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-espresso/65">
            Suas preferências de estilo, cidade e medidas ficam salvas na sua conta para recomendações
            de caimento, clima e provador virtual sob medida.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-7 space-y-6 rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-espresso/70">Como prefere ser chamada(o)?</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/50 px-3.5 py-2.5 text-sm outline-none focus:border-terracotta"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-espresso/70">Sua cidade (clima diário)</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/50 px-3.5 py-2.5 text-sm outline-none focus:border-terracotta"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-espresso/70">Segmento de guarda-roupa</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {SEGMENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSegment(item.id)}
                  className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                    segment === item.id
                      ? 'border-espresso bg-espresso text-ivory'
                      : 'border-espresso/15 bg-ivory text-espresso/75 hover:border-espresso/40'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-espresso/70">
              Arquétipos de estilo
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {STYLE_ARCHETYPES.map((style) => {
                const active = selectedStyles.includes(style);
                return (
                  <button
                    key={style}
                    type="button"
                    onClick={() => toggleStyle(style)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-espresso bg-espresso text-ivory'
                        : 'border-espresso/15 bg-ivory text-espresso/75 hover:border-espresso/40'
                    }`}
                  >
                    {active && <Check className="h-3 w-3 text-champagne" />}
                    <span>{style}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <HairProfileSection compact />

          <div>
            <label className="text-xs font-medium text-espresso/70">
              Observação capilar adicional (opcional)
            </label>
            <input
              type="text"
              value={hairProfile}
              onChange={(e) => setHairProfile(e.target.value)}
              placeholder="Ex.: Prefiro penteados presos no calor ou tenho franja lateral"
              className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/50 px-3.5 py-2.5 text-sm outline-none focus:border-terracotta"
            />
          </div>

          <div className="rounded-2xl border border-espresso/10 bg-linen/50 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
              <Ruler className="h-3.5 w-3.5" /> Medidas Corporais (opcional, recomendado)
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div>
                <label className="text-[11px] font-medium text-espresso/70">Altura (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  min={100}
                  max={240}
                  placeholder="168"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-2.5 py-2 text-sm outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-espresso/70">Peso (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  min={30}
                  max={250}
                  placeholder="62"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-2.5 py-2 text-sm outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-espresso/70">Busto/Tórax (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  min={50}
                  max={180}
                  placeholder="90"
                  value={bustCm}
                  onChange={(e) => setBustCm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-2.5 py-2 text-sm outline-none focus:border-terracotta"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-espresso/70">Cintura (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  min={40}
                  max={180}
                  placeholder="70"
                  value={waistCm}
                  onChange={(e) => setWaistCm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-2.5 py-2 text-sm outline-none focus:border-terracotta"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-[11px] font-medium text-espresso/70">Quadril (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  min={50}
                  max={190}
                  placeholder="98"
                  value={hipsCm}
                  onChange={(e) => setHipsCm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-2.5 py-2 text-sm outline-none focus:border-terracotta"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3.5 text-sm font-medium text-ivory transition hover:bg-espresso/90 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Salvando seu perfil...</span>
              </>
            ) : (
              <>
                <span>Salvar e entrar no meu closet</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <footer className="mx-auto mt-8 w-full max-w-2xl text-center text-xs text-espresso/45">
        ModeLLISA · Privacidade em primeiro lugar · Dados salvos de forma criptografada no PostgreSQL.
      </footer>
    </div>
  );
}
