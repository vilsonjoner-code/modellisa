import { useRef, useState } from 'react';
import { Camera, CheckCircle2, Loader2, Scissors, Sparkles, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserHairProfile } from '../types';

type AngleKey = 'frontFace' | 'leftProfile' | 'rightProfile' | 'backNeck';

interface SlotConfig {
  key: AngleKey;
  urlKey: keyof Pick<
    UserHairProfile,
    'frontFaceUrl' | 'leftProfileUrl' | 'rightProfileUrl' | 'backNeckUrl'
  >;
  label: string;
  hint: string;
}

const HAIR_SLOTS: SlotConfig[] = [
  {
    key: 'frontFace',
    urlKey: 'frontFaceUrl',
    label: 'Frente',
    hint: 'Rosto frontal com cabelo solto',
  },
  {
    key: 'leftProfile',
    urlKey: 'leftProfileUrl',
    label: 'Perfil Esquerdo',
    hint: 'Contorno e volume lateral esquerdo',
  },
  {
    key: 'rightProfile',
    urlKey: 'rightProfileUrl',
    label: 'Perfil Direito',
    hint: 'Contorno e volume lateral direito',
  },
  {
    key: 'backNeck',
    urlKey: 'backNeckUrl',
    label: 'Costas / Nuca',
    hint: 'Comprimento e volume posterior',
  },
];

interface HairProfileSectionProps {
  compact?: boolean;
}

export function HairProfileSection({ compact = false }: HairProfileSectionProps) {
  const { user, uploadHairProfilePhotos } = useApp();
  const [uploadingSlot, setUploadingSlot] = useState<AngleKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const inputRefs = useRef<Record<AngleKey, HTMLInputElement | null>>({
    frontFace: null,
    leftProfile: null,
    rightProfile: null,
    backNeck: null,
  });

  const details = user?.hairProfileDetails;
  const photosCount = details?.photosCount ?? 0;

  const handleFileSelected = async (slot: SlotConfig, file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    setUploadingSlot(slot.key);
    try {
      const updated = await uploadHairProfilePhotos({ [slot.key]: file });
      setSuccessMsg(
        `Foto "${slot.label}" salva e analisada pela IA (${updated.photosCount}/4 fotos).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar foto do perfil capilar.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const aiAttributes = [
    details?.faceShape ? `Rosto ${details.faceShape}` : null,
    details?.hairLength ? `Comprimento ${details.hairLength}` : null,
    details?.hairTexture || null,
    details?.hairDensity ? `Volume ${details.hairDensity}` : null,
    details?.hairColor || null,
  ].filter(Boolean) as string[];

  return (
    <div
      id="hair-profile-section"
      className={`rounded-2xl border border-espresso/10 ${
        compact ? 'bg-linen/45 p-4' : 'rounded-3xl bg-white p-6 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-terracotta">
          <Scissors className="h-3.5 w-3.5" /> Perfil Capilar · Visagismo IA
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            photosCount === 4
              ? 'bg-sage/20 text-espresso'
              : 'bg-linen text-espresso/70'
          }`}
        >
          {photosCount === 4 && <CheckCircle2 className="h-3 w-3 text-sage" />}
          {photosCount}/4 fotos
        </span>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-espresso/65">
        Tire fotos com boa luz natural e o cabelo na forma atual. Envie os 4 ângulos para o{' '}
        <strong>Gemini Flash</strong> identificar formato de rosto, volume e sugerir penteados sob
        medida para cada evento.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {HAIR_SLOTS.map((slot) => {
          const url = details?.[slot.urlKey] ?? null;
          const isUploading = uploadingSlot === slot.key;

          return (
            <div key={slot.key} className="relative">
              <input
                ref={(el) => {
                  inputRefs.current[slot.key] = el;
                }}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void handleFileSelected(slot, file);
                }}
              />

              <button
                type="button"
                disabled={uploadingSlot !== null}
                onClick={() => inputRefs.current[slot.key]?.click()}
                className={`group relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border text-center transition ${
                  url
                    ? 'border-espresso/20 bg-ivory'
                    : 'border-dashed border-espresso/25 bg-ivory/70 hover:border-terracotta hover:bg-linen/70'
                } disabled:opacity-60`}
              >
                {url ? (
                  <>
                    <img
                      src={url}
                      alt={slot.label}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso/80 via-espresso/35 to-transparent px-2.5 pb-2 pt-5 text-left">
                      <p className="text-xs font-semibold text-ivory">{slot.label}</p>
                      <p className="text-[10px] text-ivory/80">Toque para trocar</p>
                    </div>
                    <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-espresso/80 text-ivory backdrop-blur-sm">
                      <Upload className="h-3 w-3" />
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center px-3 py-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-terracotta shadow-sm">
                      <Camera className="h-4 w-4" />
                    </span>
                    <p className="mt-2 text-xs font-semibold text-espresso">{slot.label}</p>
                    <p className="mt-0.5 text-[10px] leading-snug text-espresso/55">{slot.hint}</p>
                  </div>
                )}

                {isUploading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-espresso/65 text-ivory backdrop-blur-[2px]">
                    <Loader2 className="h-5 w-5 animate-spin text-champagne" />
                    <span className="text-[11px] font-medium">Analisando com IA...</span>
                  </div>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mt-3 rounded-xl border border-sage/30 bg-sage/10 px-3 py-2 text-xs text-espresso">
          {successMsg}
        </div>
      )}

      <div className="mt-4 rounded-2xl border border-espresso/10 bg-ivory/80 p-3.5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-terracotta">
          <Sparkles className="h-3 w-3" /> Atributos identificados pela IA
        </p>

        {aiAttributes.length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {aiAttributes.map((attr) => (
              <span
                key={attr}
                className="rounded-full border border-espresso/10 bg-white px-3 py-1 text-xs font-medium text-espresso"
              >
                {attr}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-1.5 text-xs text-espresso/55">
            Envie suas fotos acima para a IA extrair automaticamente formato do rosto, comprimento,
            textura, volume e cor do cabelo.
          </p>
        )}
      </div>
    </div>
  );
}
