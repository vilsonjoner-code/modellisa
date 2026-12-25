import { useState, type FormEvent } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Crown,
  Loader2,
  Lock,
  Luggage,
  MapPin,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function TripsPage() {
  const { user, trips, garments, togglePackedItem, addTrip, openPlansWithReason } = useApp();
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('2027-04-10');
  const [endDate, setEndDate] = useState('2027-04-15');
  const [submitting, setSubmitting] = useState(false);

  const isTravelLocked = user?.planTier === 'free';

  const handleCreateTrip = async (e: FormEvent) => {
    e.preventDefault();
    if (isTravelLocked) {
      openPlansWithReason(
        'O Modo Mala de Viagem Inteligente está disponível a partir do plano ModeLLISA Estilo (até 100 peças).'
      );
      return;
    }
    if (!destination.trim()) return;
    setSubmitting(true);
    try {
      await addTrip({
        destination: destination.trim(),
        startDate,
        endDate,
        occasions: ['Passeio', 'Jantar'],
      });
      setDestination('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
          Mala Cápsula Inteligente
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-semibold text-espresso sm:text-4xl">
          Modo Mala de Viagem
        </h1>
      </div>

      {isTravelLocked ? (
        <section className="rounded-3xl border border-champagne/60 bg-gradient-to-br from-white to-linen p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-espresso text-champagne">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-editorial text-3xl font-semibold text-espresso">
            Desbloqueie o Modo Mala Inteligente
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-espresso/70">
            Planeje malas cápsula automáticas com previsão do tempo do destino, combinações
            multiplicadas e checklist exportável no plano <strong>ModeLLISA Estilo</strong> ou{' '}
            <strong>ModeLLISA Provador</strong>.
          </p>
          <button
            type="button"
            onClick={() =>
              openPlansWithReason(
                'O Modo Mala de Viagem Inteligente é liberado nos planos ModeLLISA Estilo e ModeLLISA Provador.'
              )
            }
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-espresso px-6 py-3 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
          >
            <Crown className="h-4 w-4 text-champagne" />
            <span>Ver planos ModeLLISA</span>
          </button>
        </section>
      ) : (
        <>
          <form
            onSubmit={handleCreateTrip}
            className="grid grid-cols-1 gap-3 rounded-3xl border border-espresso/10 bg-white p-5 shadow-sm sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-5">
              <label className="text-xs font-medium text-espresso/70">Destino</label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Ex.: Milão, Itália"
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-espresso"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-espresso/70">Ida</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-2.5 py-2 text-xs outline-none focus:border-espresso"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-espresso/70">Volta</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-2.5 py-2 text-xs outline-none focus:border-espresso"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-espresso py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>Gerar mala cápsula</span>
              </button>
            </div>
          </form>

          <div className="space-y-5">
            {trips.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-espresso/20 bg-white p-10 text-center">
                <p className="font-editorial text-2xl text-espresso">
                  Nenhuma viagem planejada ainda
                </p>
                <p className="mt-1 text-xs text-espresso/55">
                  Informe seu próximo destino acima para montar uma mala cápsula com suas peças.
                </p>
              </div>
            ) : (
              trips.map((trip) => {
                const packedCount = trip.packingList.filter((item) => item.packed).length;
                return (
                  <section
                    key={trip.id}
                    className="rounded-3xl border border-espresso/10 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-medium text-terracotta">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>{trip.destination}</span>
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-espresso/55">
                          <Calendar className="h-3.5 w-3.5" />
                          {trip.startDate} até {trip.endDate} · {trip.capsuleOutfitsCount} looks
                          possíveis
                        </p>
                        <p className="mt-2 text-sm text-espresso/75">{trip.climateNote}</p>
                      </div>

                      <div className="inline-flex items-center gap-2 rounded-full bg-linen px-3.5 py-1.5 text-xs font-semibold text-espresso">
                        <Luggage className="h-4 w-4 text-terracotta" />
                        <span>
                          {packedCount}/{trip.packingList.length} na mala
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {trip.packingList.map((entry) => {
                        const garment = garments.find((g) => g.id === entry.garmentId);
                        if (!garment) return null;
                        return (
                          <button
                            key={entry.garmentId}
                            type="button"
                            onClick={() => togglePackedItem(trip.id, entry.garmentId)}
                            className={`flex items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                              entry.packed
                                ? 'border-sage/40 bg-sage/10'
                                : 'border-espresso/10 bg-ivory/50 hover:border-espresso/30'
                            }`}
                          >
                            <img
                              src={garment.cutoutUrl || garment.imageUrl}
                              alt={garment.name}
                              className="h-12 w-12 rounded-xl bg-linen object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p
                                className={`truncate text-xs font-semibold ${
                                  entry.packed ? 'line-through text-espresso/50' : 'text-espresso'
                                }`}
                              >
                                {garment.name}
                              </p>
                              <p className="text-[11px] text-espresso/55">{entry.role}</p>
                            </div>
                            {entry.packed ? (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-sage" />
                            ) : (
                              <Circle className="h-5 w-5 shrink-0 text-espresso/30" />
                            )}
                          </button>
                        );
                      })}
                    </div>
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
