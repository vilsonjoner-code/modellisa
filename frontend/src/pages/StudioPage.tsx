import { useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Camera,
  Check,
  Crown,
  Gem,
  Loader2,
  Lock,
  Palette,
  Ruler,
  Scissors,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { FlatLayCanvas } from '../components/FlatLayCanvas';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import type { HairSuggestionItem, HairSuggestionsResponse, Outfit } from '../types';

const STUDIO_OCCASIONS = [
  'Casamento',
  'Formatura',
  'Festa',
  'Jantar',
  'Trabalho',
  'Almoço',
  'Casual',
  'Evento',
  'Academia',
  'Viagem',
];

const CATEGORY_LABELS: Record<string, string> = {
  preso: 'Preso',
  'semi-preso': 'Semi-preso',
  solto: 'Solto',
  trançado: 'Trançado',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  fácil: 'Fácil',
  médio: 'Médio',
  salão: 'Salão',
};

export function StudioPage() {
  const {
    user,
    weather,
    garments,
    outfits,
    saveOutfit,
    saveOutfitHairstyle,
    recommendDailyOutfit,
    setActiveTab,
    openPlansWithReason,
  } = useApp();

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

  // Hair suggestions sheet state
  const [hairSheetOpen, setHairSheetOpen] = useState(false);
  const [hairLoading, setHairLoading] = useState(false);
  const [hairError, setHairError] = useState<string | null>(null);
  const [hairWeatherNote, setHairWeatherNote] = useState(
    `${Math.round(weather.temperatureC)}°C, ${weather.condition}, umidade ${weather.humidity}%`
  );
  const [hairResult, setHairResult] = useState<HairSuggestionsResponse | null>(null);
  const [selectedHairstyle, setSelectedHairstyle] = useState<HairSuggestionItem | null>(
    outfits[0]?.finishingTouch?.selectedHairstyle ?? null
  );
  const [savingHairTitle, setSavingHairTitle] = useState<string | null>(null);

  const hairDetails = user?.hairProfileDetails;
  const hairPhotosCount = hairDetails?.photosCount ?? 0;
  const hairProfileComplete = Boolean(hairDetails?.isComplete);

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
        setSelectedHairstyle(created.finishingTouch?.selectedHairstyle ?? null);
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
      const baseFinishing = activeOutfit?.finishingTouch
        ? {
            ...activeOutfit.finishingTouch,
            hairstyle: selectedHairstyle?.title ?? activeOutfit.finishingTouch.hairstyle,
            selectedHairstyle: selectedHairstyle ?? activeOutfit.finishingTouch.selectedHairstyle,
          }
        : selectedHairstyle
          ? {
              proportionTip: 'Equilíbrio personalizado no Estúdio ModeLLISA.',
              accessories: selectedHairstyle.accessoriesTip,
              nails: {
                colorName: 'Nude Linho',
                colorHex: '#D8C3A5',
                note: 'Harmonia clássica com o look.',
              },
              hairstyle: selectedHairstyle.title,
              selectedHairstyle,
            }
          : null;

      const created = await saveOutfit({
        title: title.trim() || 'Look sem título',
        occasion,
        weatherFit: 'Personalizado no Estúdio',
        rationale: 'Composição montada no Estúdio Flat-Lay do ModeLLISA.',
        garmentIds: selectedIds,
        finishingTouch: baseFinishing,
        saved: true,
      });
      if (created) {
        setActiveOutfit(created);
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

  const fetchHairSuggestions = async (targetOccasion = occasion) => {
    setHairError(null);
    setHairLoading(true);
    try {
      const res = await api.generateHairSuggestions({
        occasion: targetOccasion,
        outfitId: activeOutfit?.id ?? null,
        garmentIds: selectedIds.length ? selectedIds : undefined,
        weatherContext: hairWeatherNote.trim() || null,
      });
      setHairResult(res);
    } catch (err) {
      setHairError(
        err instanceof Error ? err.message : 'Erro ao gerar sugestões de penteado com IA.'
      );
    } finally {
      setHairLoading(false);
    }
  };

  const handleOpenHairSheet = () => {
    setHairSheetOpen(true);
    void fetchHairSuggestions(occasion);
  };

  const handleSelectHairstyle = async (item: HairSuggestionItem) => {
    setSelectedHairstyle(item);
    if (activeOutfit?.id) {
      setSavingHairTitle(item.title);
      try {
        const updated = await saveOutfitHairstyle(activeOutfit.id, item);
        setActiveOutfit(updated);
      } catch (err) {
        setHairError(
          err instanceof Error ? err.message : 'Penteado selecionado localmente, mas houve erro ao salvar no look.'
        );
      } finally {
        setSavingHairTitle(null);
      }
    }
  };

  const finishing = activeOutfit?.finishingTouch;
  const displayedHairstyle = selectedHairstyle || finishing?.selectedHairstyle || null;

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
              <label className="text-xs font-medium text-espresso/70">Ocasião / Evento</label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/60 px-3 py-2 text-sm outline-none focus:border-espresso"
              >
                {STUDIO_OCCASIONS.map((occ) => (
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

                {(displayedHairstyle || finishing.hairstyle) && (
                  <div className="rounded-2xl bg-white/90 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 font-semibold text-espresso">
                        <Scissors className="h-3.5 w-3.5 text-terracotta" /> Penteado & Cabelo
                      </p>
                      {displayedHairstyle && (
                        <span className="rounded-full bg-sage/20 px-2 py-0.5 text-[10px] font-semibold text-espresso">
                          Favorito salvo
                        </span>
                      )}
                    </div>
                    {displayedHairstyle ? (
                      <div className="mt-1.5 space-y-1">
                        <p className="font-semibold text-espresso">{displayedHairstyle.title}</p>
                        <p className="text-[11px] text-espresso/70">
                          {CATEGORY_LABELS[displayedHairstyle.styleCategory] || displayedHairstyle.styleCategory}{' '}
                          · {DIFFICULTY_LABELS[displayedHairstyle.difficulty] || displayedHairstyle.difficulty}
                        </p>
                        <p className="leading-relaxed text-espresso/75">
                          {displayedHairstyle.whyItFits}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1 leading-relaxed text-espresso/75">{finishing.hairstyle}</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-espresso/60">
                Clique em <strong>Gerar Curadoria com IA</strong> para receber dicas personalizadas
                de proporções (usando suas medidas), acessórios, cor de esmalte (#HEX) e penteado.
              </p>
            )}

            {/* Seção dedicada: Opções de Penteado para o Evento */}
            <div className="mt-4 space-y-2.5 border-t border-espresso/10 pt-4">
              {!hairProfileComplete && (
                <div className="rounded-2xl border border-terracotta/25 bg-white/90 p-3">
                  <p className="text-[11px] font-semibold text-espresso">
                    Perfil Capilar ({hairPhotosCount}/4 fotos)
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-espresso/65">
                    Envie suas 4 fotos (frente, perfis e nuca) para o Gemini Flash sugerir
                    penteados reais com base no seu rosto e volume.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-terracotta underline underline-offset-4 hover:text-espresso"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Preencher Perfil Capilar (4 fotos)</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleOpenHairSheet}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-terracotta/30 bg-white px-4 py-2.5 text-xs font-semibold text-espresso shadow-sm transition hover:border-espresso hover:bg-ivory"
              >
                <Scissors className="h-3.5 w-3.5 text-terracotta" />
                <span>Opções de Penteado para o Evento ({occasion})</span>
              </button>
            </div>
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

      {/* Sheet / Modal: Opções de Penteado para o Evento */}
      {hairSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-ivory p-5 shadow-2xl sm:rounded-3xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
                  <Scissors className="h-3.5 w-3.5" /> Visagismo IA · Gemini Flash
                </p>
                <h2 className="mt-1 font-editorial text-2xl font-semibold text-espresso sm:text-3xl">
                  Opções de Penteado para o Evento
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHairSheetOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso/15 bg-white text-espresso/70 transition hover:text-espresso"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filtros de Evento e Clima */}
            <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-espresso/10 bg-white p-3.5 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="text-[11px] font-medium text-espresso/65">Evento / Ocasião</label>
                <select
                  value={occasion}
                  onChange={(e) => {
                    const nextOcc = e.target.value;
                    setOccasion(nextOcc);
                    void fetchHairSuggestions(nextOcc);
                  }}
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/70 px-3 py-2 text-xs font-medium text-espresso outline-none focus:border-terracotta"
                >
                  {STUDIO_OCCASIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="text-[11px] font-medium text-espresso/65">
                  Clima local (opcional)
                </label>
                <input
                  type="text"
                  value={hairWeatherNote}
                  onChange={(e) => setHairWeatherNote(e.target.value)}
                  placeholder="Ex.: Vento, umidade alta, 28°C"
                  className="mt-1 w-full rounded-xl border border-espresso/15 bg-ivory/70 px-3 py-2 text-xs text-espresso outline-none focus:border-terracotta"
                />
              </div>

              <div className="flex items-end sm:col-span-2">
                <button
                  type="button"
                  disabled={hairLoading}
                  onClick={() => void fetchHairSuggestions(occasion)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-espresso py-2 text-xs font-semibold text-ivory transition hover:bg-espresso/90 disabled:opacity-50"
                >
                  {hairLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-champagne" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-champagne" />
                  )}
                  <span>Gerar</span>
                </button>
              </div>
            </div>

            {!hairProfileComplete && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-terracotta/25 bg-linen/70 px-4 py-3 text-xs">
                <span className="text-espresso/80">
                  Você tem <strong>{hairPhotosCount}/4 fotos</strong> no Perfil Capilar. Complete as
                  4 fotos para máxima precisão no visagismo.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHairSheetOpen(false);
                    setActiveTab('profile');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-terracotta underline underline-offset-4 hover:text-espresso"
                >
                  <Camera className="h-3.5 w-3.5" /> Completar 4 fotos
                </button>
              </div>
            )}

            {hairError && (
              <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {hairError}
              </div>
            )}

            {hairLoading ? (
              <div className="mt-8 flex flex-col items-center justify-center gap-3 py-10 text-center">
                <Loader2 className="h-7 w-7 animate-spin text-terracotta" />
                <p className="text-sm font-medium text-espresso">
                  Analisando suas fotos e o look para {occasion}...
                </p>
                <p className="text-xs text-espresso/60">
                  O Gemini Flash está criando opções personalizadas de visagismo.
                </p>
              </div>
            ) : hairResult ? (
              <div className="mt-4 space-y-4">
                {hairResult.suggestions.map((item, idx) => {
                  const isChosen = selectedHairstyle?.title === item.title;
                  const isSavingThis = savingHairTitle === item.title;

                  return (
                    <article
                      key={`${item.title}-${idx}`}
                      className={`rounded-2xl border p-4 transition ${
                        isChosen
                          ? 'border-espresso bg-white shadow-md'
                          : 'border-espresso/12 bg-white/95 shadow-sm'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-linen px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-terracotta">
                              Opção {idx + 1}
                            </span>
                            <span className="rounded-full bg-espresso/5 px-2.5 py-0.5 text-[10px] font-semibold text-espresso/80">
                              {CATEGORY_LABELS[item.styleCategory] || item.styleCategory}
                            </span>
                            <span className="rounded-full bg-champagne/25 px-2.5 py-0.5 text-[10px] font-semibold text-espresso">
                              Dificuldade: {DIFFICULTY_LABELS[item.difficulty] || item.difficulty}
                            </span>
                          </div>
                          <h3 className="mt-2 font-editorial text-xl font-semibold text-espresso">
                            {item.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          disabled={isSavingThis}
                          onClick={() => void handleSelectHairstyle(item)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                            isChosen
                              ? 'bg-espresso text-ivory'
                              : 'border border-espresso/20 bg-ivory text-espresso hover:border-espresso'
                          }`}
                        >
                          {isSavingThis ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isChosen ? (
                            <Check className="h-3.5 w-3.5 text-champagne" />
                          ) : (
                            <BookmarkCheck className="h-3.5 w-3.5 text-terracotta" />
                          )}
                          <span>{isChosen ? 'Selecionado no look' : 'Selecionar penteado'}</span>
                        </button>
                      </div>

                      <div className="mt-3 space-y-2.5 text-xs">
                        <div className="rounded-xl bg-ivory/80 p-3">
                          <p className="font-semibold text-espresso">Por que combina com você</p>
                          <p className="mt-1 leading-relaxed text-espresso/75">{item.whyItFits}</p>
                        </div>

                        <div className="rounded-xl bg-ivory/80 p-3">
                          <p className="inline-flex items-center gap-1 font-semibold text-espresso">
                            <Gem className="h-3 w-3 text-terracotta" /> Dica de Acessórios
                          </p>
                          <p className="mt-1 leading-relaxed text-espresso/75">
                            {item.accessoriesTip}
                          </p>
                        </div>

                        <div className="rounded-xl bg-ivory/80 p-3">
                          <p className="font-semibold text-espresso">Passo a passo</p>
                          <p className="mt-1 leading-relaxed text-espresso/75">{item.stepByStep}</p>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {hairResult.upgradeRequired && (
                  <div className="rounded-2xl border border-champagne bg-gradient-to-br from-espresso to-espresso/90 p-5 text-ivory shadow-md">
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-champagne/20 text-champagne">
                        <Lock className="h-5 w-5" />
                      </span>
                      <div className="flex-1">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-champagne">
                          +2 Opções Exclusivas Bloqueadas
                        </p>
                        <h3 className="mt-1 font-editorial text-xl font-semibold">
                          Desbloqueie as 3 opções completas de penteado
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-ivory/80">
                          {hairResult.upgradeMessage ||
                            'Faça upgrade para ModeLLISA Estilo ou Provador para liberar todas as 3 opções personalizadas com justificativa de visagismo, acessórios e passo a passo.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setHairSheetOpen(false);
                            openPlansWithReason(
                              'Libere as 3 opções completas de penteado com visagismo IA nos planos ModeLLISA Estilo ou Provador.'
                            );
                          }}
                          className="mt-3 inline-flex items-center gap-2 rounded-full bg-champagne px-5 py-2.5 text-xs font-semibold text-espresso transition hover:bg-champagne/90"
                        >
                          <Crown className="h-4 w-4" />
                          <span>Conhecer planos Estilo & Provador</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

