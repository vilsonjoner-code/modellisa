import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, ImagePlus, Loader2, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_LABELS } from '../data/mockCatalog';
import type { GarmentCategory, Season } from '../types';

const DEFAULT_PLACEHOLDER =
  'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=600&q=80';

export function QuickCaptureSheet() {
  const { isQuickCaptureOpen, setQuickCaptureOpen, addGarment, uploadGarmentPhoto } = useApp();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('top');
  const [color, setColor] = useState('Off-white');
  const [season, setSeason] = useState<Season>('all');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isQuickCaptureOpen) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setName('');
    setBrand('');
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (selectedFile) {
        const created = await uploadGarmentPhoto(selectedFile, {
          name: name.trim() || undefined,
          brand: brand.trim() || undefined,
        });
        if (created) {
          resetForm();
          setQuickCaptureOpen(false);
        }
      } else {
        const ok = await addGarment({
          name: name.trim() || 'Nova Peça Curada',
          category,
          color: color.trim() || 'Neutro',
          colorHex: '#D8C3A5',
          brand: brand.trim() || undefined,
          season,
          occasions: ['Casual', 'Trabalho'],
          imageUrl: DEFAULT_PLACEHOLDER,
          favorite: false,
        });
        if (ok) {
          resetForm();
          setQuickCaptureOpen(false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar peça.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/45 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-ivory p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
              Captura Inteligente · rembg + Gemini
            </p>
            <h2 className="font-editorial text-2xl font-semibold text-espresso">
              Adicionar peça ao closet
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => setQuickCaptureOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-linen text-espresso/70 hover:text-espresso disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitting && selectedFile ? (
          <div className="my-8 flex flex-col items-center justify-center rounded-3xl border border-champagne/50 bg-white px-6 py-10 text-center shadow-inner">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-linen">
              <Loader2 className="h-8 w-8 animate-spin text-terracotta" />
              <Sparkles className="absolute -right-1 -top-1 h-4 w-4 text-champagne" />
            </div>
            <h3 className="mt-4 font-editorial text-2xl font-semibold text-espresso">
              Recortando peça e analisando estilo...
            </h3>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-espresso/60">
              Removendo o fundo com precisão, centralizando em estúdio transparente e extraindo cor,
              tecido, neutralidade e temperatura ideal com IA.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="rounded-2xl border border-dashed border-espresso/20 bg-linen/60 p-4">
              {previewUrl ? (
                <div className="flex items-center gap-4">
                  <img
                    src={previewUrl}
                    alt="Pré-visualização da peça"
                    className="h-24 w-20 rounded-xl bg-white object-cover shadow-sm"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-espresso">
                      Foto pronta para recorte automático
                    </p>
                    <p className="mt-0.5 text-[11px] text-espresso/60">
                      Nome, categoria, cor, neutralidade, temperatura e metais serão preenchidos
                      automaticamente pelo Gemini.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl(null);
                      }}
                      className="mt-2 text-[11px] font-medium text-terracotta underline underline-offset-2"
                    >
                      Trocar foto
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-espresso/15 bg-white px-3 py-4 text-center transition hover:border-terracotta">
                    <Camera className="h-5 w-5 text-terracotta" />
                    <span className="text-xs font-semibold text-espresso">Tirar foto</span>
                    <span className="text-[10px] text-espresso/50">Câmera do celular</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-espresso/15 bg-white px-3 py-4 text-center transition hover:border-terracotta">
                    <ImagePlus className="h-5 w-5 text-terracotta" />
                    <span className="text-xs font-semibold text-espresso">Galeria</span>
                    <span className="text-[10px] text-espresso/50">PNG, JPG ou WebP</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-espresso/70">
                  Nome da peça {selectedFile ? '(opcional — IA sugere)' : ''}
                </label>
                <input
                  type="text"
                  required={!selectedFile}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={selectedFile ? 'Deixe vazio para IA nomear' : 'Ex.: Trench Coat Bege'}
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

              {!selectedFile && (
                <>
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
                </>
              )}
            </div>

            {!selectedFile && (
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
            )}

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
              <Sparkles className="h-4 w-4 text-champagne" />
              <span>
                {selectedFile
                  ? 'Recortar com IA & Catalogar'
                  : 'Catalogar manualmente no Closet'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
