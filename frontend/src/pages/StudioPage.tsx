import { useState } from 'react';
import {
  BookmarkCheck,
  Check,
  Gem,
  Loader2,
  Palette,
  Ruler,
  Scissors,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { FlatLayCanvas } from '../components/FlatLayCanvas';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import type { Outfit } from '../types';

export function StudioPage() {
  const { garments, outfits, saveOutfit, recommendDailyOutfit } = useApp();
  const [activeOutfit, setActiveOutfit] = useState<Outfit | null>(outfits[0] ?? null);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    outfits[0]?.garmentIds?.length ? outfits[0].garmentIds : garments.slice(0, 3).map((g) => g.id)
  );
  const [title, setTitle] = useState(outfits[0]?.title || 'Look Editorial Personalizado');
  const [occasion, setOccasion] = useState(outfits[0]?.occasion || 'Trabalho');
  const [recommending, setRecommending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [tryOnMessage, setTryOnMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedGarments = garments.filter((g) => selectedIds.includes(g.id));

  const toggleGarment = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleRecommend = async () => {
    setError(null);
    setRecommending(true);
    try {
      const created = await recommendDailyOutfit(occasion);
      if (created) {
        setActiveOutfit(created);
        setTitle(created.title);
        setSelectedIds(created.garmentIds);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar curadoria com IA.');
    } finally {
      setRecommending(false);
    }
  };

  const handleSave = async () => {
    if (!selectedIds.length) return;
    setSaving(true);
    try {
      const ok = await saveOutfit({
        title: title.trim() || 'Look sem título',
        occasion,
        weatherFit: 'Personalizado no Estúdio',
        rationale: 'Composição montada no Estúdio Flat-Lay do ModeLLISA.',
        garmentIds: selectedIds,
        saved: true,
      });
      if (ok) {
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTryOn = async () => {
    if (!selectedIds.length) return;
    setTryOnLoading(true);
    setTryOnMessage(null);
    try {
      const res = await api.generateTryOn({ garmentIds: selectedIds });
      setTryOnMessage(`${res.notes} (modelo: ${res.model_used})`);
    } catch (err) {
      setTryOnMessage(err instanceof Error ? err.message : 'Erro ao executar o provador IA.');
    } finally {
      setTryOnLoading(false);
    }
  };

  const finishing = activeOutfit?.finishingTouch;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
            Estúdio Criativo · Gemini IA
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-espresso sm:text-4xl">
            Flat-Lay & Curadoria
          </h1>
        </div>

        <button
          type="button"
          disabled={recommending || garments.length === 0}
          onClick={() => void handleRecommend()}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90 disabled:opacity-50"
        >
          {recommending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-champagne" />
              <span>Montando look com IA...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-champagne" />
              <span>Gerar Curadoria com IA</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <FlatLayCanvas
            garments={selectedGarments}
            onRemove={toggleGarment}
            title={title}
          />

          {activeOutfit?.rationale && (
            <div className="rounded-2xl border border-espresso/10 bg-white p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-terracotta">
                Nota da Stylist · {activeOutfit.weatherFit}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-espresso/80">
                {activeOutfit.rationale}
              </p>
            </div>
          )}

          {tryOnMessage && (
            <div className="rounded-2xl border border-champagne/60 bg-linen px-4 py-3 text-xs text-espresso">
              {tryOnMessage}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-4 rounded-3xl border border-espresso/10 bg-white p-5 shadow-sm">
            <div>
              <label className="text-xs font-medium text-espresso/70">Nome do look</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-espresso"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-espresso/70">Ocasião</label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-espresso"
              >
                {['Trabalho', 'Almoço', 'Casual', 'Academia', 'Jantar', 'Evento', 'Viagem'].map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleTryOn()}
                disabled={!selectedIds.length || tryOnLoading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3 text-xs font-semibold text-ivory transition hover:bg-espresso/90 disabled:opacity-40"
              >
                {tryOnLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Gerando provador...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4 text-champagne" />
                    <span>Simular Provador IA</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={!selectedIds.length || saving}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-espresso/20 bg-ivory py-2.5 text-xs font-semibold text-espresso transition hover:border-espresso disabled:opacity-40"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : savedNotice ? (
                  <>
                    <BookmarkCheck className="h-4 w-4 text-sage" />
                    <span>Look salvo no seu lookbook!</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-terracotta" />
                    <span>Salvar composição</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <section className="rounded-3xl border border-champagne/50 bg-gradient-to-br from-white to-linen/70 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
                <Sparkles className="h-3.5 w-3.5" /> Toque Final
              </p>
              <span className="text-[10px] font-medium uppercase tracking-wider text-espresso/45">
                Proporções · Beleza
              </span>
            </div>

            {finishing ? (
              <div className="mt-4 space-y-3.5 text-xs">
                <div className="rounded-2xl bg-white/90 p-3">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-espresso">
                    <Ruler className="h-3.5 w-3.5 text-terracotta" /> Equilíbrio de Proporções
                  </p>
                  <p className="mt-1 leading-relaxed text-espresso/75">{finishing.proportionTip}</p>
                </div>

                <div className="rounded-2xl bg-white/90 p-3">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-espresso">
                    <Gem className="h-3.5 w-3.5 text-terracotta" /> Acessórios
                  </p>
                  <p className="mt-1 leading-relaxed text-espresso/75">{finishing.accessories}</p>
                </div>

                <div className="rounded-2xl bg-white/90 p-3">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-espresso">
                    <Palette className="h-3.5 w-3.5 text-terracotta" /> Unhas
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <span
                      className="h-8 w-8 shrink-0 rounded-full border border-espresso/15 shadow-sm"
                      style={{ backgroundColor: finishing.nails.colorHex }}
                    />
                    <div>
                      <p className="font-semibold text-espresso">
                        {finishing.nails.colorName}{' '}
                        <span className="font-mono text-[10px] font-normal text-espresso/50">
                          {finishing.nails.colorHex}
                        </span>
                      </p>
                      <p className="text-[11px] text-espresso/65">{finishing.nails.note}</p>
                    </div>
                  </div>
                </div>

                {finishing.hairstyle && (
                  <div className="rounded-2xl bg-white/90 p-3">
                    <p className="inline-flex items-center gap-1.5 font-semibold text-espresso">
                      <Scissors className="h-3.5 w-3.5 text-terracotta" /> Penteado & Cabelo
                    </p>
                    <p className="mt-1 leading-relaxed text-espresso/75">{finishing.hairstyle}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-espresso/60">
                Clique em <strong>Gerar Curadoria com IA</strong> para receber dicas personalizadas
                de proporções (usando suas medidas), acessórios, cor de esmalte (#HEX) e penteado.
              </p>
            )}
          </section>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-editorial text-2xl font-semibold text-espresso">
          Selecionar peças do closet
        </h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {garments.map((item) => {
            const selected = selectedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleGarment(item.id)}
                className={`relative overflow-hidden rounded-2xl border p-1.5 text-left transition ${
                  selected
                    ? 'border-espresso bg-linen shadow-sm'
                    : 'border-espresso/10 bg-white hover:border-espresso/30'
                }`}
              >
                <div className="relative aspect-square overflow-hidden rounded-xl bg-linen">
                  <img
                    src={item.cutoutUrl || item.imageUrl}
                    alt={item.name}
                    className={`h-full w-full ${
                      item.cutoutUrl ? 'object-contain p-1.5' : 'object-cover'
                    }`}
                  />
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-espresso text-ivory">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="mt-1.5 truncate text-[11px] font-medium text-espresso">{item.name}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
