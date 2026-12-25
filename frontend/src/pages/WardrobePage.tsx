import { useMemo, useState } from 'react';
import { Heart, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_LABELS } from '../data/mockCatalog';
import type { GarmentCategory } from '../types';

export function WardrobePage() {
  const { user, garments, toggleFavoriteGarment, removeGarment, setQuickCaptureOpen } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GarmentCategory | 'all'>('all');

  const filtered = useMemo(() => {
    return garments.filter((item) => {
      const matchesCat = category === 'all' || item.category === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q) ||
        (item.brand?.toLowerCase().includes(q) ?? false);
      return matchesCat && matchesQuery;
    });
  }, [garments, query, category]);

  const planCounterLabel =
    user?.planTier === 'free'
      ? `${garments.length}/10 peças (ModeLLISA Grátis)`
      : user?.planTier === 'style'
      ? `${garments.length}/100 peças (ModeLLISA Estilo)`
      : `${garments.length} peças • Ilimitado (ModeLLISA Provador)`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-terracotta">
            Acervo Digital · rembg + Gemini
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-semibold text-espresso sm:text-4xl">
            Meu Guarda-Roupa
          </h1>
          <p className="mt-1 text-sm text-espresso/60">{planCounterLabel}</p>
        </div>

        <button
          type="button"
          onClick={() => setQuickCaptureOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-espresso px-4 py-2.5 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
        >
          <Plus className="h-4 w-4" />
          <span>Catalogar peça</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso/40" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nome, marca ou cor..."
            className="w-full rounded-full border border-espresso/15 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-espresso"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition ${
              category === 'all'
                ? 'bg-espresso text-ivory'
                : 'border border-espresso/10 bg-white text-espresso/70'
            }`}
          >
            Todas
          </button>
          {(Object.entries(CATEGORY_LABELS) as [GarmentCategory, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                category === key
                  ? 'bg-espresso text-ivory'
                  : 'border border-espresso/10 bg-white text-espresso/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-espresso/20 bg-white p-10 text-center">
          <p className="font-editorial text-2xl text-espresso">Nenhuma peça encontrada</p>
          <p className="mt-1 text-xs text-espresso/55">
            {garments.length === 0
              ? 'Tire uma foto ou escolha da galeria para recortar automaticamente com IA.'
              : 'Tente limpar os filtros de busca ou categoria.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group overflow-hidden rounded-2xl border border-espresso/10 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-linen">
                <img
                  src={item.cutoutUrl || item.imageUrl}
                  alt={item.name}
                  loading="lazy"
                  className={`h-full w-full transition duration-500 group-hover:scale-105 ${
                    item.cutoutUrl ? 'object-contain p-3' : 'object-cover'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => void toggleFavoriteGarment(item.id)}
                  aria-label="Favoritar peça"
                  className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-ivory/90 text-espresso shadow-sm transition hover:scale-105"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      item.favorite ? 'fill-terracotta text-terracotta' : 'text-espresso/60'
                    }`}
                  />
                </button>
              </div>

              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-espresso/55">
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-espresso/15"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    {item.color}
                  </span>
                  {item.idealTempMinC != null && item.idealTempMaxC != null ? (
                    <span className="text-[10px] text-espresso/45">
                      {item.idealTempMinC}°–{item.idealTempMaxC}°C
                    </span>
                  ) : (
                    <span className="text-[11px] text-espresso/45">{item.wearCount} usos</span>
                  )}
                </div>
                <h3 className="mt-1 truncate text-sm font-semibold text-espresso">{item.name}</h3>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-espresso/55">
                    {item.brand || CATEGORY_LABELS[item.category]}
                    {item.metalTone && item.metalTone !== 'nenhum' ? ` · ${item.metalTone}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeGarment(item.id)}
                    aria-label={`Excluir ${item.name}`}
                    className="text-espresso/35 transition hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
