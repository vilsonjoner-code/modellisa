import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Loader2, Sparkles, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_LABELS } from '../data/mockCatalog';
import type { GarmentCategory, Season } from '../types';

const DEFAULT_PLACEHOLDER =
  'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=600&q=80';

export function QuickCaptureSheet() {
  const { isQuickCaptureOpen, setQuickCaptureOpen, addGarment } = useApp();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('top');
  const [color, setColor] = useState('Off-white');
  const [brand, setBrand] = useState('');
  const [season, setSeason] = useState<Season>('all');
  const [imageUrl, setImageUrl] = useState<string>(DEFAULT_PLACEHOLDER);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isQuickCaptureOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!name) {
      setName(file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const ok = await addGarment({
        name: name.trim() || 'Nova Peça Curada',
        category,
        color: color.trim() || 'Neutro',
        colorHex: '#D8C3A5',
        brand: brand.trim() || undefined,
        season,
        occasions: ['Casual', 'Trabalho'],
        imageUrl: imageUrl.startsWith('data:') ? DEFAULT_PLACEHOLDER : imageUrl,
        favorite: false,
      });
      if (ok) {
        setName('');
        setBrand('');
        setImageUrl(DEFAULT_PLACEHOLDER);
        setQuickCaptureOpen(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar peça no closet.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/45 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl bg-ivory p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
              Captura Rápida · PostgreSQL
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-espresso">
              Adicionar peça ao closet
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-linen text-espresso/70 hover:text-espresso"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-espresso/20 bg-linen/60 p-3 transition hover:border-espresso/45">
            <img
              src={imageUrl}
              alt="Pré-visualização"
              className="h-20 w-16 rounded-xl object-cover"
            />
            <div className="flex-1">
              <div className="flex items-center gap-1.5 text-sm font-medium text-espresso">
                <Camera className="h-4 w-4 text-terracotta" />
                <span>Selecionar foto da peça</span>
              </div>
              <p className="mt-0.5 text-xs text-espresso/60">
                Salva diretamente no seu acervo no servidor (ou use uma URL de imagem abaixo).
              </p>
            </div>
            <Upload className="h-4 w-4 text-espresso/50" />
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-espresso/70">Nome da peça</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Trench Coat Bege"
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-3 py-2 text-sm outline-none focus:border-espresso"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-espresso/70">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-3 py-2 text-sm outline-none focus:border-espresso"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-espresso/70">Cor predominante</label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Off-white, Preto..."
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-3 py-2 text-sm outline-none focus:border-espresso"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-espresso/70">Marca (opcional)</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ex.: COS, Animale"
                className="mt-1 w-full rounded-xl border border-espresso/15 bg-white px-3 py-2 text-sm outline-none focus:border-espresso"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-espresso/70">Estação ideal</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {(
                [
                  ['all', 'Todas'],
                  ['spring', 'Primavera'],
                  ['summer', 'Verão'],
                  ['autumn', 'Outono'],
                  ['winter', 'Inverno'],
                ] as [Season, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setSeason(value)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    season === value
                      ? 'bg-espresso text-ivory'
                      : 'bg-linen text-espresso/70 hover:bg-espresso/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3 text-sm font-medium text-ivory transition hover:bg-espresso/90 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Salvando no closet...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-champagne" />
                <span>Catalogar no Guarda-Roupa</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
