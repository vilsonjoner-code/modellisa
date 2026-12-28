import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePwaInstall } from '../hooks/usePwaInstall';

export function InstallAppBanner() {
  const { canPromptInstall, isInstalled, isIos, isDismissed, promptInstall, dismissBanner } =
    usePwaInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled || isDismissed) return null;
  if (!canPromptInstall && !isIos) return null;

  const handleAction = async () => {
    if (canPromptInstall) {
      await promptInstall();
    } else if (isIos) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      <div className="fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-md sm:bottom-24">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-champagne/60 bg-espresso px-4 py-3 text-ivory shadow-xl">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ivory/10 text-champagne">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ivory">
                Instalar ModeLLISA no celular
              </p>
              <p className="truncate text-[11px] text-ivory/70">
                Abra direto da tela inicial, sem navegador
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleAction}
              className="inline-flex items-center gap-1.5 rounded-full bg-champagne px-3.5 py-1.5 text-xs font-semibold text-espresso transition hover:bg-champagne/90"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isIos && !canPromptInstall ? 'Como instalar' : 'Instalar'}</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Fechar aviso de instalação"
              className="rounded-full p-1.5 text-ivory/60 transition hover:bg-ivory/10 hover:text-ivory"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {showIosGuide && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/50 p-4 backdrop-blur-sm sm:items-center">
          <div className="w-full max-w-md rounded-3xl border border-espresso/10 bg-ivory p-6 text-espresso shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-terracotta">
                  Instalação no iPhone / iPad
                </p>
                <h2 className="mt-1 font-editorial text-2xl font-semibold text-espresso">
                  Adicionar à Tela de Início
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                aria-label="Fechar instruções"
                className="rounded-full p-1.5 text-espresso/60 transition hover:bg-linen hover:text-espresso"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-espresso/85">
              <li className="flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-espresso text-xs font-semibold text-ivory">
                  1
                </span>
                <div className="flex-1">
                  <p className="font-medium text-espresso">
                    Toque no botão <span className="font-semibold">Compartilhar</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-espresso/65">
                    Ícone <Share className="inline h-3.5 w-3.5 text-terracotta" /> na barra inferior do Safari.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-espresso text-xs font-semibold text-ivory">
                  2
                </span>
                <div className="flex-1">
                  <p className="font-medium text-espresso">
                    Selecione <span className="font-semibold">Adicionar à Tela de Início</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-espresso/65">
                    Role as opções e toque em <PlusSquare className="inline h-3.5 w-3.5 text-terracotta" />.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-sm">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-espresso text-xs font-semibold text-ivory">
                  3
                </span>
                <div className="flex-1">
                  <p className="font-medium text-espresso">
                    Confirme tocando em <span className="font-semibold">Adicionar</span>
                  </p>
                  <p className="mt-0.5 text-xs text-espresso/65">
                    O ícone do ModeLLISA aparecerá junto aos seus aplicativos.
                  </p>
                </div>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-5 w-full rounded-full bg-espresso py-3 text-xs font-semibold text-ivory transition hover:bg-espresso/90"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
