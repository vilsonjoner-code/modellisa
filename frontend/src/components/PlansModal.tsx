import { Check, Crown, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SubscriptionPlan } from '../types';

const PLANS: {
  id: SubscriptionPlan;
  name: string;
  price: string;
  tagline: string;
  features: string[];
  highlighted?: boolean;
}[] = [
  {
    id: 'free',
    name: 'Essencial',
    price: 'R$ 0/mês',
    tagline: 'Para organizar o guarda-roupa cápsula inicial.',
    features: ['Até 40 peças catalogadas', 'Sugestão diária por clima', '3 provadores virtuais/mês'],
  },
  {
    id: 'atelier',
    name: 'Atelier',
    price: 'R$ 39/mês',
    tagline: 'Curadoria completa com IA e planejamento de viagens.',
    features: [
      'Peças ilimitadas com recorte automático',
      '30 provadores virtuais HD/mês',
      'Motor de mala cápsula inteligente',
      'Análise de custo por uso (CPW)',
    ],
    highlighted: true,
  },
  {
    id: 'maison',
    name: 'Maison',
    price: 'R$ 89/mês',
    tagline: 'Para stylists e amantes de moda editorial.',
    features: [
      '120 provadores virtuais/mês',
      'Múltiplos perfis e clientes',
      'Exportação de lookbooks em alta resolução',
      'Prioridade no processamento Gemini Vision',
    ],
  },
];

export function PlansModal() {
  const { isPlansModalOpen, setPlansModalOpen, user, selectPlan } = useApp();

  if (!isPlansModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-ivory p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
              <Crown className="h-3.5 w-3.5" /> Assinatura ModeLLISA
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold text-espresso">
              Escolha o seu plano de estilo
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setPlansModalOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-linen text-espresso/70 hover:text-espresso"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent = user.plan === plan.id;
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-5 transition ${
                  plan.highlighted
                    ? 'border-espresso bg-espresso text-ivory shadow-lg'
                    : 'border-espresso/15 bg-white text-espresso'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-2xl font-semibold">{plan.name}</h3>
                  {plan.highlighted && (
                    <span className="rounded-full bg-champagne px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-espresso">
                      Popular
                    </span>
                  )}
                </div>
                <p className="mt-2 text-2xl font-semibold">{plan.price}</p>
                <p
                  className={`mt-1 text-xs ${
                    plan.highlighted ? 'text-ivory/75' : 'text-espresso/60'
                  }`}
                >
                  {plan.tagline}
                </p>

                <ul className="mt-5 flex-1 space-y-2.5 text-xs">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          plan.highlighted ? 'text-champagne' : 'text-terracotta'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => selectPlan(plan.id)}
                  className={`mt-6 w-full rounded-full py-2.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'cursor-default bg-champagne/30 text-current opacity-80'
                      : plan.highlighted
                      ? 'bg-ivory text-espresso hover:bg-linen'
                      : 'bg-espresso text-ivory hover:bg-espresso/90'
                  }`}
                >
                  {isCurrent ? 'Plano atual' : `Selecionar ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
