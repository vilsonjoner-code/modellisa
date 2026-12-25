import { useState } from 'react';
import { Check, Crown, Loader2, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SubscriptionPlan } from '../types';

const PLANS: {
  id: SubscriptionPlan;
  name: string;
  capacity: string;
  monthlyPrice: string;
  annualPrice: string;
  annualNote?: string;
  tagline: string;
  features: string[];
  highlighted?: boolean;
}[] = [
  {
    id: 'free',
    name: 'ModeLLISA Grátis',
    capacity: 'Até 10 peças',
    monthlyPrice: 'R$ 0/mês',
    annualPrice: 'R$ 0/mês',
    tagline: 'Ideal para experimentar seu guarda-roupa cápsula inteligente.',
    features: [
      'Até 10 peças cadastradas no armário',
      'Até 5 looks gerados por semana',
      'Cor de unha básica por look',
      '1 prova virtual de boas-vindas',
      'Modo Mala bloqueado',
    ],
  },
  {
    id: 'style',
    name: 'ModeLLISA Estilo',
    capacity: 'Até 100 peças',
    monthlyPrice: 'R$ 19,90/mês',
    annualPrice: 'R$ 14,90/mês',
    annualNote: 'no plano anual',
    tagline: 'Curadoria completa de estilo, beleza e viagens para o seu closet.',
    features: [
      'Até 100 peças cadastradas no armário',
      'Looks e estúdio ilimitados',
      'Sugestão completa de acessórios, unhas (#HEX, acabamento e formato) e penteado/corte',
      'Modo Mala de Viagem Inteligente liberado (clima + checklist exportável)',
      'Provador virtual incluso para os looks do armário',
    ],
  },
  {
    id: 'tryon',
    name: 'ModeLLISA Provador',
    capacity: 'Peças ilimitadas',
    monthlyPrice: 'R$ 39,90/mês',
    annualPrice: 'R$ 29,90/mês',
    annualNote: 'no plano anual',
    tagline: 'Experiência completa sem limites de acervo e provador ilimitado.',
    features: [
      'Peças ilimitadas no guarda-roupa',
      'Tudo do plano ModeLLISA Estilo',
      'Provador Virtual ilimitado (uso justo com cache SHA-256)',
      'Simulação visual de penteados e cortes',
    ],
    highlighted: true,
  },
];

export function PlansModal() {
  const {
    isPlansModalOpen,
    setPlansModalOpen,
    user,
    selectPlan,
    planLimitReason,
    clearPlanLimitReason,
  } = useApp();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [loadingPlan, setLoadingPlan] = useState<SubscriptionPlan | null>(null);

  if (!isPlansModalOpen || !user) return null;

  const handleClose = () => {
    clearPlanLimitReason();
    setPlansModalOpen(false);
  };

  const handleSelect = async (planId: SubscriptionPlan) => {
    setLoadingPlan(planId);
    try {
      await selectPlan(planId);
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-ivory p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
              <Crown className="h-3.5 w-3.5" /> Planos ModeLLISA
            </p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold text-espresso">
              Escolha o plano pelo tamanho do seu closet
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-linen text-espresso/70 hover:text-espresso"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full bg-linen p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`rounded-full px-4 py-1.5 transition ${
                billingCycle === 'monthly'
                  ? 'bg-espresso text-ivory'
                  : 'text-espresso/65 hover:text-espresso'
              }`}
            >
              Mensal
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`rounded-full px-4 py-1.5 transition ${
                billingCycle === 'annual'
                  ? 'bg-espresso text-ivory'
                  : 'text-espresso/65 hover:text-espresso'
              }`}
            >
              Anual · Economize 25%
            </button>
          </div>
          <p className="text-xs text-espresso/55">
            Sem contagem de créditos — apenas o limite de peças do seu armário.
          </p>
        </div>

        {planLimitReason && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-terracotta/30 bg-terracotta/10 px-4 py-3 text-xs text-espresso">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-terracotta" />
            <span>{planLimitReason}</span>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent = user.planTier === plan.id;
            const isBusy = loadingPlan === plan.id;
            const displayedPrice =
              billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;

            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-5 transition ${
                  plan.highlighted
                    ? 'border-espresso bg-espresso text-ivory shadow-lg'
                    : 'border-espresso/15 bg-white text-espresso'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      plan.highlighted
                        ? 'bg-ivory/15 text-champagne'
                        : 'bg-linen text-terracotta'
                    }`}
                  >
                    {plan.capacity}
                  </span>
                  {plan.highlighted && (
                    <span className="rounded-full bg-champagne px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-espresso">
                      POPULAR
                    </span>
                  )}
                </div>

                <h3 className="mt-3 font-editorial text-2xl font-semibold">{plan.name}</h3>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <p className="text-2xl font-semibold">{displayedPrice}</p>
                  {billingCycle === 'annual' && plan.annualNote && (
                    <span
                      className={`text-[11px] ${
                        plan.highlighted ? 'text-ivory/70' : 'text-espresso/55'
                      }`}
                    >
                      {plan.annualNote}
                    </span>
                  )}
                </div>
                {billingCycle === 'monthly' && plan.annualNote && (
                  <p
                    className={`mt-0.5 text-[11px] ${
                      plan.highlighted ? 'text-champagne' : 'text-terracotta'
                    }`}
                  >
                    ou {plan.annualPrice} {plan.annualNote}
                  </p>
                )}

                <p
                  className={`mt-2 text-xs ${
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
                  disabled={isCurrent || loadingPlan !== null}
                  onClick={() => void handleSelect(plan.id)}
                  className={`mt-6 flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'cursor-default bg-champagne/30 text-current opacity-80'
                      : plan.highlighted
                      ? 'bg-ivory text-espresso hover:bg-linen'
                      : 'bg-espresso text-ivory hover:bg-espresso/90'
                  }`}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Ativando...</span>
                    </>
                  ) : isCurrent ? (
                    'Plano atual'
                  ) : (
                    `Escolher ${plan.name.replace('ModeLLISA ', '')}`
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
