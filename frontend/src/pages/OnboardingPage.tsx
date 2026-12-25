import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useApp } from '../context/AppContext';
import { STYLE_ARCHETYPES } from '../data/mockCatalog';

export function OnboardingPage() {
  const { user, completeOnboarding } = useApp();
  const [name, setName] = useState(user.name);
  const [city, setCity] = useState(user.city);
  const [selectedStyles, setSelectedStyles] = useState<string[]>(user.styleArchetypes);

  const toggleStyle = (style: string) => {
    setSelectedStyles((prev) =>
      prev.includes(style) ? prev.filter((item) => item !== style) : [...prev, style]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    completeOnboarding({
      name: name.trim(),
      city: city.trim(),
      styleArchetypes: selectedStyles,
    });
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-ivory px-5 py-10 text-espresso">
      <div className="mx-auto w-full max-w-xl">
        <BrandLogo />

        <div className="mt-10">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-linen px-3 py-1 text-xs font-medium text-terracotta">
            <Sparkles className="h-3.5 w-3.5" /> Curadoria Pessoal com IA
          </p>
          <h1 className="mt-4 font-editorial text-4xl font-semibold leading-tight sm:text-5xl">
            Vista-se com intenção, todos os dias.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-espresso/65">
            O ModeLLISA organiza seu guarda-roupa, cruza previsões climáticas em tempo real e monta
            looks editoriais a partir das peças que você já ama.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6 rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-espresso/70">Como prefere ser chamada(o)?</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/50 px-3.5 py-2.5 text-sm outline-none focus:border-espresso"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-espresso/70">Sua cidade (clima diário)</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/50 px-3.5 py-2.5 text-sm outline-none focus:border-espresso"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-espresso/70">
              Selecione seus arquétipos de estilo
            </label>
            <div className="mt-2.5 flex flex-wrap gap-2">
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

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3.5 text-sm font-medium text-ivory transition hover:bg-espresso/90"
          >
            <span>Entrar no meu closet inteligente</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>

      <footer className="mx-auto mt-8 w-full max-w-xl text-center text-xs text-espresso/45">
        ModeLLISA · Privacidade em primeiro lugar · Suas fotos permanecem seguras no seu atelier.
      </footer>
    </div>
  );
}
