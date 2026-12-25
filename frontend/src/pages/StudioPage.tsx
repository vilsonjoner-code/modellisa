import { useState } from 'react';
import { BookmarkCheck, Check, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { FlatLayCanvas } from '../components/FlatLayCanvas';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

export function StudioPage() {
  const { garments, saveOutfit } = useApp();
  const [selectedIds, setSelectedIds] = useState<string[]>(
    garments.slice(0, 3).map((g) => g.id)
  );
  const [title, setTitle] = useState('Look Editorial Personalizado');
  const [occasion, setOccasion] = useState('Jantar');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [tryOnMessage, setTryOnMessage] = useState<string | null>(null);

  const selectedGarments = garments.filter((g) => selectedIds.includes(g.id));

  const toggleGarment = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
          Estúdio Criativo
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-semibold text-espresso sm:text-4xl">
          Flat-Lay & Provador Virtual
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <FlatLayCanvas
            garments={selectedGarments}
            onRemove={toggleGarment}
            title={title}
          />

          {tryOnMessage && (
            <div className="rounded-2xl border border-champagne/60 bg-linen px-4 py-3 text-xs text-espresso">
              {tryOnMessage}
            </div>
          )}
        </div>

        <div className="space-y-4 rounded-3xl border border-espresso/10 bg-white p-5 shadow-sm lg:col-span-5">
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
              {['Trabalho', 'Almoço', 'Casual', 'Jantar', 'Evento', 'Viagem'].map((occ) => (
                <option key={occ} value={occ}>
                  {occ}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2 pt-2">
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
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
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
