import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, ImagePlus, Layers, Loader2, RefreshCw, Shirt, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_LABELS } from '../data/mockCatalog';
import type { GarmentCategory, Season } from '../types';

const DEFAULT_PLACEHOLDER =
  'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=600&q=80';

export function QuickCaptureSheet() {
  const { isQuickCaptureOpen, setQuickCaptureOpen, addGarment, uploadGarmentPhoto } = useApp();
  const [uploadMode, setUploadMode] = useState<'single_item' | 'person_photo'>('single_item');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('top');
  const [color, setColor] = useState('Off-white');
  const [season, setSeason] = useState<Season>('all');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live camera state (works on laptop webcams & mobile cameras via HTTPS)
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
    setCameraStarting(false);
  }, []);

  const startCamera = useCallback(
    async (preferredFacing: 'environment' | 'user' = facingMode) => {
      setError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          'Câmera ao vivo não suportada neste navegador. Use a opção Galeria para selecionar uma foto.'
        );
        return;
      }

      stopCamera();
      setCameraStarting(true);
      setIsCameraOpen(true);

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: preferredFacing },
              width: { ideal: 1280 },
              height: { ideal: 1280 },
            },
            audio: false,
          });
        } catch {
          // Fallback to default available webcam when facingMode constraint is rejected
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch (err) {
        stopCamera();
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Permissão da câmera negada. Autorize o acesso à câmera no navegador ou use a Galeria.'
            : 'Não foi possível acessar a câmera deste dispositivo. Verifique se outra aba está usando a webcam ou use a Galeria.';
        setError(msg);
      } finally {
        setCameraStarting(false);
      }
    },
    [facingMode, stopCamera]
  );

  useEffect(() => {
    if (!isQuickCaptureOpen) {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isQuickCaptureOpen, stopCamera]);

  if (!isQuickCaptureOpen) return null;

  const handleFlipCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    void startCamera(next);
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `modellisa-camera-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        setSelectedFile(captured);
        setPreviewUrl(URL.createObjectURL(captured));
        stopCamera();
      },
      'image/jpeg',
      0.92
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const resetForm = () => {
    stopCamera();
    setSelectedFile(null);
    setPreviewUrl(null);
    setName('');
    setBrand('');
    setError(null);
  };

  const handleClose = () => {
    stopCamera();
    setQuickCaptureOpen(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (selectedFile) {
        const result = await uploadGarmentPhoto(selectedFile, {
          mode: uploadMode,
          name: uploadMode === 'single_item' ? name.trim() || undefined : undefined,
          brand: uploadMode === 'single_item' ? brand.trim() || undefined : undefined,
        });
        if (result) {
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
            onClick={handleClose}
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
              {uploadMode === 'person_photo'
                ? 'Fatiando look no espelho e recortando cada peça...'
                : 'Recortando peça e analisando estilo...'}
            </h3>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-espresso/60">
              {uploadMode === 'person_photo'
                ? 'Detectando cada peça do look com Gemini, recortando individualmente com rembg e catalogando no seu closet.'
                : 'Removendo o fundo com precisão, centralizando em estúdio transparente e extraindo cor, tecido, neutralidade e temperatura ideal com IA.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-linen p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setUploadMode('single_item')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 transition ${
                  uploadMode === 'single_item'
                    ? 'bg-espresso text-ivory shadow-sm'
                    : 'text-espresso/65 hover:text-espresso'
                }`}
              >
                <Shirt className="h-3.5 w-3.5" />
                <span>Peça única</span>
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('person_photo')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 transition ${
                  uploadMode === 'person_photo'
                    ? 'bg-espresso text-ivory shadow-sm'
                    : 'text-espresso/65 hover:text-espresso'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Fatiar look no espelho</span>
              </button>
            </div>
            <div className="rounded-2xl border border-dashed border-espresso/20 bg-linen/60 p-4">
              {isCameraOpen ? (
                <div className="space-y-3">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-espresso">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full object-cover"
                    />
                    {cameraStarting && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-espresso/70 text-xs text-ivory">
                        <Loader2 className="h-6 w-6 animate-spin text-champagne" />
                        <span>Abrindo câmera...</span>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-4 rounded-xl border border-dashed border-ivory/50" />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="rounded-full border border-espresso/20 bg-white px-3.5 py-2 text-xs font-medium text-espresso/75 hover:border-espresso"
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      disabled={cameraStarting}
                      onClick={handleCapturePhoto}
                      className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-xs font-semibold text-ivory shadow-sm transition hover:bg-terracotta/90 disabled:opacity-50"
                    >
                      <Camera className="h-4 w-4" />
                      <span>Capturar foto</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      title="Alternar câmera"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-espresso/20 bg-white text-espresso hover:border-espresso"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : previewUrl ? (
                <div className="flex items-center gap-4">
                  <img
                    src={previewUrl}
                    alt="Pré-visualização da peça"
                    className="h-24 w-20 rounded-xl bg-white object-cover shadow-sm"
                  />
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-espresso">
                      {uploadMode === 'person_photo'
                        ? 'Foto do look pronta para fatiamento automático'
                        : 'Foto pronta para recorte automático'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-espresso/60">
                      {uploadMode === 'person_photo'
                        ? 'O Gemini vai identificar cada peça visível na foto e recortar todas separadamente com rembg.'
                        : 'Nome, categoria, cor, neutralidade, temperatura e metais serão preenchidos automaticamente pelo Gemini.'}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        className="text-[11px] font-medium text-terracotta underline underline-offset-2"
                      >
                        Tirar outra
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setPreviewUrl(null);
                        }}
                        className="text-[11px] font-medium text-espresso/60 underline underline-offset-2"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-espresso/15 bg-white px-3 py-4 text-center transition hover:border-terracotta"
                  >
                    <Camera className="h-5 w-5 text-terracotta" />
                    <span className="text-xs font-semibold text-espresso">Tirar foto</span>
                    <span className="text-[10px] text-espresso/50">Webcam ou celular</span>
                  </button>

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

            {uploadMode === 'single_item' && (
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
            )}

            {uploadMode === 'single_item' && !selectedFile && (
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
              disabled={submitting || isCameraOpen || (uploadMode === 'person_photo' && !selectedFile)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso py-3 text-sm font-medium text-ivory transition hover:bg-espresso/90 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-champagne" />
              <span>
                {selectedFile
                  ? uploadMode === 'person_photo'
                    ? 'Fatiar Look no Espelho com IA'
                    : 'Recortar com IA & Catalogar'
                  : uploadMode === 'person_photo'
                  ? 'Tire ou escolha uma foto do look'
                  : 'Catalogar manualmente no Closet'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
