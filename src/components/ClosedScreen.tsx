import React from 'react';
import { CalendarOff, ArrowLeft } from 'lucide-react';
import { HERO_BANNER } from '../data';

interface ClosedScreenProps {
  isPreviewMode?: boolean;
  onExitPreview?: () => void;
}

export const ClosedScreen: React.FC<ClosedScreenProps> = ({
  isPreviewMode = false,
  onExitPreview,
}) => {
  return (
    <section className="relative mx-auto flex min-h-[72vh] w-full max-w-5xl items-center justify-center px-4 py-16 sm:px-6">
      <div className="relative w-full overflow-hidden rounded-2xl border border-[#222A3D] bg-[#131722] p-8 text-center sm:p-14">
        {/* Subtle background banner art */}
        <img
          src={HERO_BANNER}
          alt=""
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C0F16] via-[#0C0F16]/80 to-[#0C0F16]/60"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-xl">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
            <CalendarOff className="h-7 w-7" />
          </div>

          <p className="text-xs font-medium tracking-wide text-amber-300/90">
            Tier List &amp; Top 3 da Comunidade · Prazo finalizado em 26/12/2026
          </p>

          <h1 className="text-balance mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Votação encerrada! Acompanhe os resultados em breve.
          </h1>

          <p className="mt-4 text-[15px] leading-relaxed text-slate-300">
            O período público de envios foi concluído em{' '}
            <span className="font-mono font-medium tabular-nums text-slate-100">
              26/12/2026 às 23:59:59
            </span>{' '}
            (Horário de Brasília). Obrigado a todos os jogadores que
            participaram e ajudaram a montar o ranking oficial da comunidade.
          </p>

          {isPreviewMode && onExitPreview && (
            <div className="mt-8 flex flex-col items-center gap-3 border-t border-white/10 pt-6">
              <p className="text-xs text-slate-400">
                Você está visualizando a simulação da tela pós-26/12/2026 (modo
                administrador).
              </p>
              <button
                type="button"
                onClick={onExitPreview}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-sm font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar ao Painel / Visualização Normal
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
