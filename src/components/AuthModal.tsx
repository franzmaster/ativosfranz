import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';

export type AuthModalMode = 'demo' | 'real' | null;

const REAL_CFG = {
  wa: '5585992121215',
  pixKey: 'SUA-CHAVE-PIX',
  rate: 5.5,
  packs: [10, 25, 50, 100, 250, 500],
};

const formatBrl = (v: number) =>
  'R$ ' +
  v.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

interface AuthModalProps {
  mode: AuthModalMode;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ mode, onClose }) => {
  const [demoSuccess, setDemoSuccess] = useState(false);
  const [realStep, setRealStep] = useState(0);
  const [credit, setCredit] = useState(25);
  const [orderId, setOrderId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [activationKey, setActivationKey] = useState('');
  const [activationMsg, setActivationMsg] = useState('');

  useEffect(() => {
    if (!mode) return;
    setDemoSuccess(false);
    setRealStep(0);
    setCopyStatus('');
    setActivationMsg('');
  }, [mode]);

  useEffect(() => {
    if (!mode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const handleMakeOrder = () => {
    setOrderId('FRZ-' + Date.now().toString(36).toUpperCase().slice(-6));
    setRealStep(2);
  };

  const handleCopyPix = async () => {
    try {
      await navigator.clipboard.writeText(REAL_CFG.pixKey);
      setCopyStatus('Chave Pix copiada.');
    } catch {
      setCopyStatus('Não foi possível copiar. Selecione a chave acima.');
    }
  };

  const handleOpenWhatsApp = () => {
    const text = [
      `Olá! Fiz o pedido ${orderId} na Ativos Franz.`,
      `Nome: ${name}`,
      `E-mail: ${email}`,
      `Créditos: $${credit} (${formatBrl(credit * REAL_CFG.rate)})`,
      'Segue o comprovante do Pix.',
    ].join('\n');
    const url = `https://wa.me/${REAL_CFG.wa}?text=${encodeURIComponent(text)}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = activationKey.trim().toUpperCase();
    if (!/^FRZ(-[A-Z0-9]{4}){3}$/.test(cleaned)) {
      setActivationMsg(
        'Chave inválida. Confira o formato FRZ-XXXX-XXXX-XXXX.',
      );
      return;
    }
    setActivationMsg('Validação indisponível. Fale com o administrador.');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-franz-surface border border-franz-border rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 relative shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>

        {mode === 'demo' ? (
          <div>
            <div className="text-center mb-6">
              <span className="inline-block text-xs font-mono font-bold text-franz-green mb-2">
                CONTA DEMO GRATUITA · $10.000
              </span>
              <h3 className="text-2xl font-extrabold text-white">
                Ativar conta demo
              </h3>
              <p className="text-xs text-gray-400 mt-1">
                Acesso imediato aos 113 ativos globais.
              </p>
            </div>

            {!demoSuccess ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setDemoSuccess(true);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Seu melhor e-mail
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="voce@exemplo.com"
                    className="w-full px-4 py-3 rounded-xl bg-franz-black border border-franz-border text-white text-base focus:outline-none focus:border-franz-orange"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Crie uma senha
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl bg-franz-black border border-franz-border text-white text-base focus:outline-none focus:border-franz-orange"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-full bg-franz-orange hover:bg-franz-orangeHover text-black font-bold transition-all active:scale-[0.98] cursor-pointer"
                >
                  Liberar acesso agora
                </button>
              </form>
            ) : (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-franz-green/20 text-franz-green flex items-center justify-center mx-auto">
                  <Check className="w-7 h-7" />
                </div>
                <h4 className="text-lg font-bold text-white">
                  Conta criada com sucesso!
                </h4>
                <p className="text-xs text-gray-400">
                  Seu saldo de demonstração de $10.000 foi creditado. Utilize o
                  simulador ou explore os 113 ativos.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-lg bg-franz-green text-black font-bold text-xs cursor-pointer"
                >
                  Ir para o terminal
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex gap-1.5 mb-6 pr-8" aria-hidden="true">
              {[0, 1, 2, 3].map((stepIdx) => (
                <i
                  key={stepIdx}
                  className={`flex-1 h-[3px] rounded ${
                    stepIdx <= realStep ? 'bg-franz-orange' : 'bg-franz-border'
                  }`}
                />
              ))}
            </div>

            {realStep === 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setRealStep(1);
                }}
                className="space-y-3"
              >
                <h3 className="text-2xl font-extrabold text-white tracking-tight">
                  Criar conta real
                </h3>
                <p className="text-sm text-gray-400 pb-2">
                  Informe seus dados. O administrador libera sua conta depois de
                  confirmar o pagamento.
                </p>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Nome completo"
                  autoComplete="name"
                  className="w-full px-4 py-3 rounded-xl bg-franz-black border border-franz-border text-white text-base focus:outline-none focus:border-franz-orange"
                />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  required
                  placeholder="E-mail"
                  autoComplete="email"
                  className="w-full px-4 py-3 rounded-xl bg-franz-black border border-franz-border text-white text-base focus:outline-none focus:border-franz-orange"
                />
                <input
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  type="tel"
                  required
                  placeholder="WhatsApp com DDD"
                  autoComplete="tel"
                  className="w-full px-4 py-3 rounded-xl bg-franz-black border border-franz-border text-white text-base focus:outline-none focus:border-franz-orange"
                />
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-full bg-franz-orange hover:bg-franz-orangeHover text-black font-bold transition-all active:scale-[0.98] cursor-pointer"
                >
                  Continuar
                </button>
              </form>
            )}

            {realStep === 1 && (
              <div>
                <h3 className="text-2xl font-extrabold text-white tracking-tight">
                  Escolha seus créditos
                </h3>
                <p className="text-sm text-gray-400 mb-4">
                  Pague por Pix e receba os créditos assim que o administrador
                  confirmar.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {REAL_CFG.packs.map((c) => {
                    const selected = c === credit;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCredit(c)}
                        aria-pressed={selected}
                        className={`min-h-[58px] rounded-xl border font-bold leading-tight cursor-pointer transition-colors ${
                          selected
                            ? 'bg-white text-black border-white'
                            : 'bg-franz-card text-white border-franz-border hover:border-franz-orange'
                        }`}
                      >
                        ${c}
                        <small
                          className={`block font-normal text-xs ${
                            selected ? 'text-gray-700' : 'text-gray-400'
                          }`}
                        >
                          {formatBrl(c * REAL_CFG.rate)}
                        </small>
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-2xl bg-franz-card border border-franz-border p-4 text-sm mb-4 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Créditos</span>
                    <b className="text-white font-mono tabular-nums">
                      ${credit}
                    </b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Total no Pix</span>
                    <b className="text-franz-green font-mono tabular-nums">
                      {formatBrl(credit * REAL_CFG.rate)}
                    </b>
                  </div>
                </div>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleMakeOrder}
                    className="w-full min-h-[48px] rounded-full bg-franz-orange hover:bg-franz-orangeHover text-black font-bold transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Gerar pedido
                  </button>
                  <button
                    type="button"
                    onClick={() => setRealStep(0)}
                    className="w-full min-h-[48px] rounded-full bg-franz-card border border-franz-border text-white font-semibold hover:border-franz-orange transition-all cursor-pointer"
                  >
                    Voltar
                  </button>
                </div>
              </div>
            )}

            {realStep === 2 && (
              <div>
                <h3 className="text-2xl font-extrabold text-white tracking-tight">
                  Pague com Pix
                </h3>
                <p className="text-sm text-gray-400 mb-4">
                  Pague e envie o comprovante no WhatsApp para receber sua chave
                  de ativação.
                </p>
                <div className="rounded-2xl bg-franz-card border border-franz-border p-4 text-sm mb-4 space-y-1.5">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Pedido</span>
                    <b className="text-white font-mono">{orderId}</b>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Valor</span>
                    <b className="text-franz-green font-mono tabular-nums">
                      {formatBrl(credit * REAL_CFG.rate)}
                    </b>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-400">Chave Pix</span>
                    <b className="text-white font-mono break-all text-right">
                      {REAL_CFG.pixKey}
                    </b>
                  </div>
                </div>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleCopyPix}
                    className="w-full min-h-[48px] rounded-full bg-franz-card border border-franz-border text-white font-semibold hover:border-franz-orange transition-all cursor-pointer"
                  >
                    Copiar chave Pix
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenWhatsApp}
                    className="w-full min-h-[48px] rounded-full bg-franz-orange hover:bg-franz-orangeHover text-black font-bold transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Enviar comprovante no WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setRealStep(3)}
                    className="w-full min-h-[48px] rounded-full bg-franz-card border border-franz-border text-white font-semibold hover:border-franz-orange transition-all cursor-pointer"
                  >
                    Já tenho minha chave
                  </button>
                </div>
                <p role="status" className="text-xs text-gray-500 mt-3 min-h-[1rem]">
                  {copyStatus}
                </p>
              </div>
            )}

            {realStep === 3 && (
              <form onSubmit={handleActivate} className="space-y-3">
                <h3 className="text-2xl font-extrabold text-white tracking-tight">
                  Ative sua conta
                </h3>
                <p className="text-sm text-gray-400 pb-2">
                  Cole a chave que o administrador enviou no WhatsApp.
                </p>
                <input
                  value={activationKey}
                  onChange={(e) => setActivationKey(e.target.value)}
                  required
                  placeholder="FRZ-XXXX-XXXX-XXXX"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="w-full px-4 py-3 rounded-xl bg-franz-black border border-franz-border text-white text-base focus:outline-none focus:border-franz-orange font-mono"
                />
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-full bg-franz-orange hover:bg-franz-orangeHover text-black font-bold transition-all active:scale-[0.98] cursor-pointer"
                >
                  Ativar conta
                </button>
                <p role="status" className="text-sm text-gray-400 min-h-[1.25rem]">
                  {activationMsg}
                </p>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
