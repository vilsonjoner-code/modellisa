import { useState, type FormEvent } from 'react';
import {
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  CloudRain,
  Copy,
  Crown,
  Gem,
  Loader2,
  Lock,
  Luggage,
  MapPin,
  Palette,
  Plane,
  Plus,
  Printer,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Garment, LuggageType, TripPlan } from '../types';

const OCCASION_OPTIONS = [
  'Passeio',
  'Jantar',
  'Trabalho',
  'Academia',
  'Praia',
  'Frio / Inverno',
  'Evento',
];

type TripViewTab = 'days' | 'pieces' | 'checklist';

function buildWhatsAppChecklist(trip: TripPlan, garments: Garment[]): string {
  const luggageLabel =
    trip.luggageType === 'bordo_10kg' ? 'Mala de Bordo (10kg)' : 'Mala Despachada';
  const transitItems = trip.packedItems.filter((i) => i.wearInTransit);
  const bagItems = trip.packedItems.filter((i) => !i.wearInTransit);

  const formatItem = (item: TripPlan['packedItems'][number]) => {
    const g = garments.find((x) => x.id === item.garmentId);
    const mark = item.isPacked ? '✅' : '⬜';
    const name = g ? g.name : 'Peça selecionada';
    const reuse = item.plannedUses > 1 ? ` (Reuso ${item.plannedUses}x)` : '';
    return `${mark} ${name}${reuse} — ${item.role}`;
  };

  const lines = [
    `✈️ *Mala ModeLLISA — ${trip.destination}*`,
    `📅 ${trip.startDate} até ${trip.endDate} | 🧳 ${luggageLabel}`,
    `🌤️ ${trip.climateNote}`,
    '',
  ];

  if (transitItems.length > 0) {
    lines.push('*🛫 Look de Embarque (ir vestindo):*');
    transitItems.forEach((i) => lines.push(formatItem(i)));
    lines.push('');
  }

  lines.push('*🧳 Dentro da Mala:*');
  bagItems.forEach((i) => lines.push(formatItem(i)));

  if (trip.tripNailRecommendation) {
    lines.push(
      '',
      `💅 *Esmalte Único:* ${trip.tripNailRecommendation.colorName} (${trip.tripNailRecommendation.colorHex}) · ${trip.tripNailRecommendation.finish}`
    );
  }

  if (trip.accessoriesNote) {
    lines.push(`✨ *Acessórios:* ${trip.accessoriesNote}`);
  }

  return lines.join('\n');
}

export function TripsPage() {
  const { user, trips, garments, togglePackedItem, addTrip, deleteTrip, openPlansWithReason } =
    useApp();

  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 6);
    return d.toISOString().slice(0, 10);
  });
  const [luggageType, setLuggageType] = useState<LuggageType>('bordo_10kg');
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>(['Passeio', 'Jantar']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<Record<string, TripViewTab>>({});
  const [copiedTripId, setCopiedTripId] = useState<string | null>(null);

  const isTravelLocked = user?.planTier === 'free';

  const toggleOccasion = (occ: string) => {
    setSelectedOccasions((prev) =>
      prev.includes(occ) ? (prev.length > 1 ? prev.filter((o) => o !== occ) : prev) : [...prev, occ]
    );
  };

  const handleCreateTrip = async (e: FormEvent) => {
    e.preventDefault();
    if (isTravelLocked) {
      openPlansWithReason(
        'O Modo Mala Inteligente está disponível a partir do plano ModeLLISA Estilo (R$ 19,90/mês).'
      );
      return;
    }
    if (!destination.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      await addTrip({
        destination: destination.trim(),
        startDate,
        endDate,
        luggageType,
        occasions: selectedOccasions,
      });
      setDestination('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível gerar a mala inteligente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyWhatsApp = async (trip: TripPlan) => {
    const text = buildWhatsAppChecklist(trip, garments);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTripId(trip.id);
      setTimeout(() => setCopiedTripId(null), 2500);
    } catch {
      window.prompt('Copie seu checklist para o WhatsApp:', text);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
          Mala Cápsula · Open-Meteo + Gemini
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-semibold text-espresso sm:text-4xl">
          Modo Mala Inteligente
        </h1>
      </div>

      {isTravelLocked ? (
        <section className="relative overflow-hidden rounded-3xl border border-champagne/60 bg-white shadow-sm">
          <div className="pointer-events-none select-none opacity-35 blur-[2px] p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-linen p-4">
                <p className="text-xs font-semibold text-terracotta">Mapa por Dia</p>
                <p className="mt-1 font-editorial text-xl">Lisboa · 14°C a 21°C</p>
                <p className="mt-1 text-xs text-espresso/60">Dia 1 (Embarque + Jantar) · 8 looks</p>
              </div>
              <div className="rounded-2xl bg-linen p-4">
                <p className="text-xs font-semibold text-terracotta">Peças & Embarque</p>
                <p className="mt-1 font-editorial text-xl">Reuso 3x · Bordo 10kg</p>
                <p className="mt-1 text-xs text-espresso/60">Esmalte único: Nude Champagne #D8C3A5</p>
              </div>
              <div className="rounded-2xl bg-linen p-4">
                <p className="text-xs font-semibold text-terracotta">Checklist Exportável</p>
                <p className="mt-1 font-editorial text-xl">WhatsApp & PDF</p>
                <p className="mt-1 text-xs text-espresso/60">Sincronizado com seu guarda-roupa</p>
              </div>
            </div>
          </div>

          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ivory/80 p-6 text-center backdrop-blur-[1px]">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-espresso text-champagne shadow-md">
              <Lock className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-editorial text-3xl font-semibold text-espresso">
              Desbloqueie o Modo Mala Inteligente
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-espresso/75">
              Previsão do tempo real, look de embarque, reuso 2x/3x de peças-coringa, esmalte único
              da viagem e checklist exportável para WhatsApp e PDF.
            </p>
            <button
              type="button"
              onClick={() =>
                openPlansWithReason(
                  'Desbloqueie o Modo Mala Inteligente no plano ModeLLISA Estilo (R$ 19,90/mês) ou Provador.'
                )
              }
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-espresso px-6 py-3 text-xs font-semibold text-ivory shadow-sm transition hover:bg-espresso/90"
            >
              <Crown className="h-4 w-4 text-champagne" />
              <span>Fazer upgrade para ModeLLISA Estilo (R$ 19,90/mês)</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          <form
            onSubmit={handleCreateTrip}
            className="no-print space-y-4 rounded-3xl border border-espresso/10 bg-white p-5 shadow-sm"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="text-xs font-medium text-espresso/70">Destino</label>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Ex.: Lisboa, Portugal ou Gramado, RS"
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-terracotta"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-espresso/70">Ida</label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-2.5 py-2 text-xs outline-none focus:border-terracotta"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-espresso/70">Volta</label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-2.5 py-2 text-xs outline-none focus:border-terracotta"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="text-xs font-medium text-espresso/70">Tipo de bagagem</label>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLuggageType('bordo_10kg')}
                    className={`rounded-xl border py-2 text-[11px] font-semibold transition ${
                      luggageType === 'bordo_10kg'
                        ? 'border-espresso bg-espresso text-ivory'
                        : 'border-espresso/15 bg-ivory text-espresso/70'
                    }`}
                  >
                    Bordo 10kg
                  </button>
                  <button
                    type="button"
                    onClick={() => setLuggageType('despachada')}
                    className={`rounded-xl border py-2 text-[11px] font-semibold transition ${
                      luggageType === 'despachada'
                        ? 'border-espresso bg-espresso text-ivory'
                        : 'border-espresso/15 bg-ivory text-espresso/70'
                    }`}
                  >
                    Despachada
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-espresso/60">Ocasiões:</span>
                {OCCASION_OPTIONS.map((occ) => {
                  const active = selectedOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => toggleOccasion(occ)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        active
                          ? 'bg-espresso text-ivory'
                          : 'border border-espresso/15 bg-ivory text-espresso/70 hover:border-espresso/40'
                      }`}
                    >
                      {occ}
                    </button>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-champagne" />
                    <span>Consultando clima & montando mala...</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    <span>Gerar Mala Inteligente</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}
          </form>

          <div className="space-y-6">
            {trips.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-espresso/20 bg-white p-10 text-center">
                <p className="font-editorial text-2xl text-espresso">
                  Nenhuma viagem planejada ainda
                </p>
                <p className="mt-1 text-xs text-espresso/55">
                  Informe seu destino, datas e tipo de bagagem acima para a IA montar sua mala
                  cápsula com clima real.
                </p>
              </div>
            ) : (
              trips.map((trip) => {
                const tab: TripViewTab = activeSubTab[trip.id] || 'days';
                const packedCount = trip.packedItems.filter((item) => item.isPacked).length;
                const transitItems = trip.packedItems.filter((item) => item.wearInTransit);
                const bagItems = trip.packedItems.filter((item) => !item.wearInTransit);

                return (
                  <section
                    key={trip.id}
                    className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-terracotta">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {trip.destination}
                          </span>
                          <span className="rounded-full bg-linen px-2.5 py-0.5 text-[10px] font-medium text-espresso">
                            <Briefcase className="mr-1 inline h-3 w-3" />
                            {trip.luggageType === 'bordo_10kg' ? 'Bordo 10kg' : 'Despachada'}
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-espresso/55">
                          <Calendar className="h-3.5 w-3.5" />
                          {trip.startDate} até {trip.endDate} · {trip.packedItems.length} peças ·{' '}
                          {trip.dayOutfits.length} looks planejados
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-espresso/80">
                          <span className="inline-flex items-center gap-1 rounded-full bg-ivory px-3 py-1">
                            <Sun className="h-3.5 w-3.5 text-terracotta" />
                            {trip.minTempC != null && trip.maxTempC != null
                              ? `${Math.round(trip.minTempC)}°C – ${Math.round(trip.maxTempC)}°C`
                              : 'Clima estimado'}
                          </span>
                          {trip.rainChancePct != null && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-ivory px-3 py-1">
                              <CloudRain className="h-3.5 w-3.5 text-sage" />
                              Chuva {trip.rainChancePct}%
                            </span>
                          )}
                          <span className="text-[11px] text-espresso/55">{trip.climateNote}</span>
                        </div>
                      </div>

                      <div className="no-print flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-linen px-3.5 py-1.5 text-xs font-semibold text-espresso">
                          <Luggage className="h-4 w-4 text-terracotta" />
                          {packedCount}/{trip.packedItems.length} na mala
                        </span>
                        <button
                          type="button"
                          onClick={() => void deleteTrip(trip.id)}
                          aria-label="Excluir viagem"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-espresso/15 text-espresso/45 transition hover:border-red-300 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="no-print mt-5 flex flex-wrap gap-1.5 border-b border-espresso/10 pb-3">
                      {(
                        [
                          ['days', 'Mapa por Dia'],
                          ['pieces', 'Peças & Embarque'],
                          ['checklist', 'Checklist Interativo'],
                        ] as [TripViewTab, string][]
                      ).map(([tabKey, label]) => (
                        <button
                          key={tabKey}
                          type="button"
                          onClick={() =>
                            setActiveSubTab((prev) => ({ ...prev, [trip.id]: tabKey }))
                          }
                          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                            tab === tabKey
                              ? 'bg-espresso text-ivory'
                              : 'bg-linen text-espresso/70 hover:text-espresso'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {tab === 'days' && (
                      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        {trip.dayOutfits.map((outfit) => {
                          const pieces = outfit.garmentIds
                            .map((gid) => garments.find((g) => g.id === gid))
                            .filter((g): g is Garment => Boolean(g));
                          return (
                            <div
                              key={outfit.id}
                              className="rounded-2xl border border-espresso/10 bg-ivory/60 p-4"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
                                  {outfit.dayLabel}
                                </span>
                                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase text-espresso/75">
                                  {outfit.shift === 'embarque'
                                    ? 'Embarque'
                                    : outfit.shift === 'noite'
                                    ? 'Noite'
                                    : 'Dia'}{' '}
                                  · {outfit.occasion}
                                </span>
                              </div>
                              <h3 className="mt-1.5 font-editorial text-xl font-semibold text-espresso">
                                {outfit.title}
                              </h3>
                              <p className="mt-1 text-xs leading-relaxed text-espresso/70">
                                {outfit.rationale}
                              </p>

                              {pieces.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {pieces.map((p) => (
                                    <div
                                      key={p.id}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-espresso/10 bg-white py-1 pl-1 pr-2.5 text-[11px]"
                                    >
                                      <img
                                        src={p.cutoutUrl || p.imageUrl}
                                        alt={p.name}
                                        className="h-6 w-6 rounded-full bg-linen object-contain"
                                      />
                                      <span className="max-w-[130px] truncate font-medium text-espresso">
                                        {p.name}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {tab === 'pieces' && (
                      <div className="mt-5 space-y-5">
                        {transitItems.length > 0 && (
                          <div className="rounded-2xl border border-terracotta/30 bg-terracotta/5 p-4">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
                              <Plane className="h-3.5 w-3.5" /> Look de Embarque (ir vestindo)
                            </p>
                            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              {transitItems.map((entry) => {
                                const garment = garments.find((g) => g.id === entry.garmentId);
                                return (
                                  <div
                                    key={entry.id}
                                    className="flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-sm"
                                  >
                                    {garment && (
                                      <img
                                        src={garment.cutoutUrl || garment.imageUrl}
                                        alt={garment.name}
                                        className="h-12 w-12 rounded-lg bg-linen object-contain p-1"
                                      />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-xs font-semibold text-espresso">
                                        {garment?.name || 'Peça selecionada'}
                                      </p>
                                      <p className="text-[11px] text-espresso/55">{entry.role}</p>
                                    </div>
                                    {entry.plannedUses > 1 && (
                                      <span className="rounded-full bg-espresso px-2 py-0.5 text-[10px] font-semibold text-ivory">
                                        Reuso {entry.plannedUses}x
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso/60">
                            Peças na Mala Cápsula ({bagItems.length})
                          </p>
                          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {bagItems.map((entry) => {
                              const garment = garments.find((g) => g.id === entry.garmentId);
                              return (
                                <div
                                  key={entry.id}
                                  className="flex items-center gap-3 rounded-2xl border border-espresso/10 bg-ivory/50 p-2.5"
                                >
                                  {garment && (
                                    <img
                                      src={garment.cutoutUrl || garment.imageUrl}
                                      alt={garment.name}
                                      className="h-12 w-12 rounded-xl bg-linen object-contain p-1"
                                    />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-espresso">
                                      {garment?.name || 'Peça selecionada'}
                                    </p>
                                    <p className="text-[11px] text-espresso/55">{entry.role}</p>
                                  </div>
                                  {entry.plannedUses > 1 && (
                                    <span className="rounded-full bg-linen px-2.5 py-0.5 text-[10px] font-semibold text-terracotta">
                                      Reuso {entry.plannedUses}x
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          {trip.tripNailRecommendation && (
                            <div className="rounded-2xl border border-champagne/50 bg-linen/50 p-4">
                              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
                                <Palette className="h-3.5 w-3.5" /> Esmalte Único da Viagem
                              </p>
                              <div className="mt-3 flex items-center gap-3">
                                <span
                                  className="h-10 w-10 shrink-0 rounded-full border border-espresso/15 shadow-sm"
                                  style={{ backgroundColor: trip.tripNailRecommendation.colorHex }}
                                />
                                <div>
                                  <p className="text-sm font-semibold text-espresso">
                                    {trip.tripNailRecommendation.colorName}{' '}
                                    <span className="font-mono text-[11px] font-normal text-espresso/50">
                                      {trip.tripNailRecommendation.colorHex}
                                    </span>
                                  </p>
                                  <p className="text-[11px] font-medium text-terracotta">
                                    Acabamento: {trip.tripNailRecommendation.finish}
                                  </p>
                                  <p className="mt-0.5 text-xs text-espresso/70">
                                    {trip.tripNailRecommendation.note}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}

                          {trip.accessoriesNote && (
                            <div className="rounded-2xl border border-espresso/10 bg-ivory/70 p-4">
                              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
                                <Gem className="h-3.5 w-3.5" /> Acessórios & Metais
                              </p>
                              <p className="mt-2.5 text-xs leading-relaxed text-espresso/75">
                                {trip.accessoriesNote}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {tab === 'checklist' && (
                      <div className="mt-5 space-y-4">
                        <div className="no-print flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs text-espresso/65">
                            Marque os itens conforme coloca na mala — o progresso fica salvo na sua
                            conta.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => void handleCopyWhatsApp(trip)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-espresso/20 bg-ivory px-3.5 py-2 text-xs font-semibold text-espresso transition hover:border-espresso"
                            >
                              {copiedTripId === trip.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-sage" />
                                  <span>Copiado para WhatsApp!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5 text-terracotta" />
                                  <span>Copiar para WhatsApp</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => window.print()}
                              className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-3.5 py-2 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
                            >
                              <Printer className="h-3.5 w-3.5 text-champagne" />
                              <span>Imprimir / Salvar PDF</span>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {trip.packedItems.map((entry) => {
                            const garment = garments.find((g) => g.id === entry.garmentId);
                            return (
                              <button
                                key={entry.id}
                                type="button"
                                onClick={() => void togglePackedItem(trip.id, entry.id)}
                                className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                                  entry.isPacked
                                    ? 'border-sage/40 bg-sage/10'
                                    : 'border-espresso/10 bg-ivory/50 hover:border-espresso/30'
                                }`}
                              >
                                {garment ? (
                                  <img
                                    src={garment.cutoutUrl || garment.imageUrl}
                                    alt={garment.name}
                                    className="h-12 w-12 rounded-xl bg-linen object-contain p-1"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-linen text-espresso/40">
                                    <Sparkles className="h-4 w-4" />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`truncate text-xs font-semibold ${
                                      entry.isPacked
                                        ? 'text-espresso/50 line-through'
                                        : 'text-espresso'
                                    }`}
                                  >
                                    {garment?.name || 'Peça selecionada'}
                                  </p>
                                  <p className="text-[11px] text-espresso/55">
                                    {entry.wearInTransit ? '🛫 Embarque · ' : ''}
                                    {entry.role}
                                    {entry.plannedUses > 1 ? ` · ${entry.plannedUses}x` : ''}
                                  </p>
                                </div>
                                {entry.isPacked ? (
                                  <CheckCircle2 className="h-5 w-5 shrink-0 text-sage" />
                                ) : (
                                  <Circle className="h-5 w-5 shrink-0 text-espresso/30" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}
