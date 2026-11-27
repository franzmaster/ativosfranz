import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'secondary',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  const buttonStyles =
    variant === 'primary'
      ? 'bg-franz-green hover:bg-franz-greenDark text-black font-bold border border-transparent'
      : 'bg-franz-card hover:border-franz-green text-white font-semibold border border-franz-border';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm transition-all cursor-pointer whitespace-nowrap shrink-0 ${buttonStyles} ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{isIOS ? 'Instalar no iPhone/iPad' : 'Instalar App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-franz-surface border border-franz-border p-6 shadow-2xl relative text-left"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-guide-title"
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Fechar instruções de instalação"
              className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-franz-green/15 border border-franz-green/30 text-franz-green flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="pwa-guide-title"
                  className="text-lg font-extrabold text-white"
                >
                  Instalar Ativos Franz no Dispositivo
                </h3>
                <p className="text-xs text-gray-400">
                  Acesso direto pela tela inicial em modo aplicativo.
                </p>
              </div>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-gray-300 bg-franz-card border border-franz-border rounded-2xl p-4">
                <li>
                  1. Toque no botão <strong className="text-white">Compartilhar</strong>{' '}
                  na barra do Safari.
                </li>
                <li>
                  2. Role a lista e escolha{' '}
                  <strong className="text-white">
                    Adicionar à Tela de Início
                  </strong>
                  .
                </li>
                <li>
                  3. Confirme tocando em{' '}
                  <strong className="text-franz-green">Adicionar</strong>.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-gray-300 bg-franz-card border border-franz-border rounded-2xl p-4">
                <li>
                  1. Abra o site diretamente em uma guia principal do{' '}
                  <strong className="text-white">Chrome</strong>,{' '}
                  <strong className="text-white">Edge</strong> ou navegador
                  Android.
                </li>
                <li>
                  2. Clique no ícone de{' '}
                  <strong className="text-white">Instalar aplicativo</strong>{' '}
                  na barra de endereços ou abra o menu do navegador.
                </li>
                <li>
                  3. Selecione{' '}
                  <strong className="text-franz-green">
                    Instalar Ativos Franz
                  </strong>{' '}
                  para fixar no computador ou celular.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-full bg-franz-orange hover:bg-franz-orangeHover text-black font-bold text-sm transition-colors cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-franz-surface border border-franz-orange/60 px-3.5 py-2 text-xs font-medium text-white shadow-xl"
    >
      <WifiOff className="w-4 h-4 text-franz-orange shrink-0" />
      <span>Modo Offline · Exibindo dados em cache</span>
    </div>
  );
};
