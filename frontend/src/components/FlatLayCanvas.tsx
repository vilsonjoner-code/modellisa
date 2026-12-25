import { X } from 'lucide-react';
import type { Garment } from '../types';

interface FlatLayCanvasProps {
  garments: Garment[];
  onRemove?: (id: string) => void;
  title?: string;
}

const SLOTS = [
  { top: '8%', left: '10%', rotate: '-3deg', width: '40%' },
  { top: '12%', left: '52%', rotate: '2deg', width: '38%' },
  { top: '48%', left: '14%', rotate: '1.5deg', width: '38%' },
  { top: '52%', left: '54%', rotate: '-2deg', width: '34%' },
  { top: '32%', left: '34%', rotate: '0deg', width: '32%' },
];

export function FlatLayCanvas({ garments, onRemove, title }: FlatLayCanvasProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-espresso/10 bg-gradient-to-br from-linen via-ivory to-[#EDE4D8] p-4 shadow-inner">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso/55">
          {title || 'Composição Flat-Lay'}
        </span>
        <span className="rounded-full bg-ivory/80 px-2.5 py-0.5 text-[11px] font-medium text-espresso/70">
          {garments.length} {garments.length === 1 ? 'peça' : 'peças'}
        </span>
      </div>

      <div className="relative h-80 w-full sm:h-96">
        {garments.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-espresso/20 text-center">
            <p className="font-editorial text-xl text-espresso/70">Seu canvas está vazio</p>
            <p className="mt-1 max-w-xs text-xs text-espresso/50">
              Selecione peças do seu guarda-roupa abaixo para montar o look em flat-lay ou gerar o provador virtual.
            </p>
          </div>
        ) : (
          garments.slice(0, 5).map((item, idx) => {
            const slot = SLOTS[idx % SLOTS.length];
            return (
              <div
                key={item.id}
                style={{
                  top: slot.top,
                  left: slot.left,
                  width: slot.width,
                  transform: `rotate(${slot.rotate})`,
                }}
                className="group absolute rounded-2xl border border-white/80 bg-white p-1.5 shadow-md transition hover:z-20 hover:scale-[1.03]"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-linen">
                  <img
                    src={item.cutoutUrl || item.imageUrl}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remover ${item.name}`}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-espresso/80 text-ivory opacity-0 transition group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 truncate px-1 text-[11px] font-medium text-espresso/80">
                  {item.name}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
