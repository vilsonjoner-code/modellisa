import { CheckCircle2, Crown, Download, LogOut, MapPin, Palette, Ruler, Smartphone, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { HairProfileSection } from '../components/HairProfileSection';
import { useApp } from '../context/AppContext';
import { usePwaInstall } from '../hooks/usePwaInstall';

const SEGMENT_LABELS: Record<string, string> = {
  feminino: 'Feminino',
  masculino: 'Masculino',
  sem_genero: 'Sem gênero',
};

const PLAN_LABELS: Record<string, string> = {
  free: 'ModeLLISA Grátis',
  style: 'ModeLLISA Estilo',
  tryon: 'ModeLLISA Provador',
};

export function ProfilePage() {
  const { user, garments, outfits, setPlansModalOpen, updateUser, logout } = useApp();
  const { canPromptInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  if (!user) return null;

  const totalWears = garments.reduce((acc, item) => acc + item.wearCount, 0);
  const totalValue = garments.reduce((acc, item) => acc + (item.price || 0), 0);
  const avgCpw = totalWears > 0 ? Math.round(totalValue / totalWears) : 0;

  const measurementItems = [
    { label: 'Altura', value: user.measurements.heightCm ? `${user.measurements.heightCm} cm` : '—' },
    { label: 'Peso', value: user.measurements.weightKg ? `${user.measurements.weightKg} kg` : '—' },
    { label: 'Busto/Tórax', value: user.measurements.bustCm ? `${user.measurements.bustCm} cm` : '—' },
    { label: 'Cintura', value: user.measurements.waistCm ? `${user.measurements.waistCm} cm` : '—' },
    { label: 'Quadril', value: user.measurements.hipsCm ? `${user.measurements.hipsCm} cm` : '—' },
  ];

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
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-terracotta">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {user.city}
                </span>
                <span className="text-espresso/45">
                  · Segmento {SEGMENT_LABELS[user.segment] || user.segment}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPlansModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
            >
              <Crown className="h-4 w-4 text-champagne" />
              <span>{PLAN_LABELS[user.planTier] || user.planTier}</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-espresso/15 bg-ivory px-4 py-2.5 text-xs font-medium text-espresso/75 transition hover:border-espresso hover:text-espresso"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>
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

      <section className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
            <Ruler className="h-3.5 w-3.5" /> Medidas Corporais Persistidas
          </div>
          <button
            type="button"
            onClick={() => updateUser({ onboardingCompleted: false })}
            className="text-xs font-medium text-terracotta underline underline-offset-4 hover:text-espresso"
          >
            Editar perfil e medidas
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {measurementItems.map((m) => (
            <div key={m.label} className="rounded-2xl bg-ivory p-3.5 text-center">
              <p className="text-[11px] text-espresso/55">{m.label}</p>
              <p className="mt-1 font-editorial text-2xl font-semibold text-espresso">{m.value}</p>
            </div>
          ))}
        </div>
      </section>

      <HairProfileSection />

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
            <Sparkles className="h-3.5 w-3.5" /> DNA de Estilo
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {user.styleArchetypes.length > 0 ? (
              user.styleArchetypes.map((style) => (
                <span
                  key={style}
                  className="rounded-full bg-linen px-3.5 py-1.5 text-xs font-medium text-espresso"
                >
                  {style}
                </span>
              ))
            ) : (
              <span className="text-xs text-espresso/55">Nenhum arquétipo selecionado ainda.</span>
            )}
          </div>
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

      <section className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linen text-terracotta">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
                Aplicativo no Celular
              </div>
              <h2 className="mt-0.5 font-editorial text-2xl font-semibold text-espresso">
                {isInstalled ? 'ModeLLISA instalado' : 'Instalar ModeLLISA na tela inicial'}
              </h2>
              <p className="mt-1 text-xs text-espresso/65">
                {isInstalled
                  ? 'Você já está usando o ModeLLISA em modo aplicativo.'
                  : 'Acesse seu guarda-roupa e looks com um toque, em tela cheia, no Android ou iPhone.'}
              </p>
            </div>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-linen px-4 py-2 text-xs font-semibold text-espresso sm:self-center">
              <CheckCircle2 className="h-4 w-4 text-terracotta" />
              <span>Instalado</span>
            </span>
          ) : canPromptInstall ? (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
            >
              <Download className="h-4 w-4 text-champagne" />
              <span>Instalar aplicativo</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowInstallHelp((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-espresso/15 bg-ivory px-5 py-2.5 text-xs font-semibold text-espresso transition hover:border-espresso"
            >
              <Download className="h-4 w-4 text-terracotta" />
              <span>{showInstallHelp ? 'Ocultar instruções' : 'Como instalar'}</span>
            </button>
          )}
        </div>

        {!isInstalled && !canPromptInstall && showInstallHelp && (
          <div className="mt-4 rounded-2xl bg-linen p-4 text-xs text-espresso/80">
            {isIos ? (
              <p>
                No <strong>Safari</strong>, toque no ícone <strong>Compartilhar</strong> na barra inferior e escolha{' '}
                <strong>Adicionar à Tela de Início</strong>.
              </p>
            ) : (
              <p>
                No <strong>Chrome</strong> ou navegador do celular, abra o menu (<strong>⋮</strong>) no canto superior
                direito e toque em <strong>Instalar aplicativo</strong> ou{' '}
                <strong>Adicionar à tela inicial</strong>.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
