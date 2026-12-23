import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Gamepad2,
} from 'lucide-react';
import { GAME_META, countVotesInGame, flattenEscolhas } from '../data';
import type { GameId, VotoEscolhas } from '../types/voting';

interface SummaryScreenProps {
  usuarioNome: string;
  escolhas: VotoEscolhas;
  savedOnline: boolean;
  onBackToVoting: () => void;
  onStartNewVote: () => void;
}

const GAME_ORDER: GameId[] = ['genshin', 'endfield', 'lol'];

export const SummaryScreen: React.FC<SummaryScreenProps> = ({
  usuarioNome,
  escolhas,
  savedOnline,
  onBackToVoting,
  onStartNewVote,
}) => {
  const flat = useMemo(() => flattenEscolhas(escolhas), [escolhas]);

  const byGame = useMemo(() => {
    return GAME_ORDER.map((gameId) => ({
      gameId,
      meta: GAME_META[gameId],
      totalPicks: countVotesInGame(escolhas, gameId),
      categories: flat.filter((item) => item.game === gameId),
    }));
  }, [escolhas, flat]);

  const totalVotes = flat.reduce((acc, item) => acc + item.picks.length, 0);
  const displayName = usuarioNome.trim() || 'Participação Anônima';

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      {/* Status Banner */}
      <div
        className={`mb-6 flex flex-col gap-3 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
          savedOnline
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
            : 'border-amber-400/30 bg-amber-400/10 text-amber-100'
        }`}
      >
        <div className="flex items-start gap-3">
          {savedOnline ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          )}
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {savedOnline
                ? 'Votos registrados com sucesso!'
                : 'Prévia do seu resumo visual'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">
              {savedOnline
                ? 'Seu Top 3 foi salvo online automaticamente no banco de dados da comunidade. Tire um print do card abaixo para compartilhar!'
                : 'Estas são as escolhas selecionadas até agora. Volte para a votação e clique em "Enviar Meus Votos" para registrar oficialmente.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToVoting}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-[#0C0F16]/70 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-[#191F2E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {savedOnline ? 'Voltar ao início' : 'Editar escolhas'}
        </button>
      </div>

      {/* Screenshot-ready Card */}
      <div className="overflow-hidden rounded-2xl border border-[#2A354E] bg-[#0E121B]">
        {/* Header band */}
        <div className="relative border-b border-[#222A3D] bg-[#131722] px-6 py-7 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-amber-300">
                Tier List &amp; Top 3 da Comunidade · Edição 2026
              </p>
              <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white">
                {displayName}
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                Resumo oficial das minhas escolhas ·{' '}
                <span className="font-mono tabular-nums text-slate-200">
                  {totalVotes}
                </span>{' '}
                {totalVotes === 1 ? 'personagem votado' : 'personagens votados'} em{' '}
                <span className="font-mono tabular-nums text-slate-200">
                  {flat.length}
                </span>{' '}
                {flat.length === 1 ? 'categoria' : 'categorias'}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 text-xs text-slate-400">
              <Camera className="h-4 w-4 text-amber-400" />
              <span>Pronto para captura de tela</span>
            </div>
          </div>

          {/* Per-game quick stats */}
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#222A3D] pt-5">
            {byGame.map(({ gameId, meta, totalPicks }) => (
              <div key={gameId} className="min-w-0">
                <div className="truncate text-xs text-slate-400">
                  {meta.shortName}
                </div>
                <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-white">
                  {totalPicks}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="space-y-8 p-6 sm:p-8">
          {totalVotes === 0 ? (
            <div className="rounded-xl border border-dashed border-[#222A3D] py-12 text-center">
              <Gamepad2 className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-3 font-display text-base font-semibold text-slate-200">
                Nenhum personagem selecionado ainda
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Volte para a votação e escolha pelo menos um personagem em qualquer
                jogo.
              </p>
            </div>
          ) : (
            byGame.map(({ gameId, meta, categories }) => {
              if (categories.length === 0) return null;
              return (
                <div key={gameId} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#222A3D] pb-2.5">
                    <h3 className="font-display text-lg font-bold text-white">
                      {meta.name}
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      {categories.length}{' '}
                      {categories.length === 1 ? 'categoria' : 'categorias'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {categories.map((cat, idx) => (
                      <div
                        key={`${cat.game}-${cat.gender}-${cat.rarity ?? 'all'}-${cat.group}-${idx}`}
                        className="rounded-xl border border-[#222A3D] bg-[#131722] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-semibold text-white">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-sm"
                              style={{ backgroundColor: cat.color }}
                              aria-hidden="true"
                            />
                            <span>{cat.group}</span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {cat.gender}
                            {cat.rarity ? ` · ${cat.rarity}` : ''}
                          </div>
                        </div>

                        <ol className="mt-3 space-y-1.5">
                          {cat.picks.map((name, rankIdx) => {
                            const badgeClass =
                              rankIdx === 0
                                ? 'bg-amber-400 text-[#090B10]'
                                : rankIdx === 1
                                  ? 'bg-slate-200 text-[#090B10]'
                                  : 'bg-orange-500 text-[#090B10]';

                            return (
                              <li
                                key={`${name}-${rankIdx}`}
                                className="flex items-center gap-2.5 text-sm"
                              >
                                <span
                                  className={`inline-flex w-7 shrink-0 items-center justify-center rounded py-0.5 font-mono text-[11px] font-bold tabular-nums ${badgeClass}`}
                                >
                                  {rankIdx + 1}º
                                </span>
                                <span className="truncate font-medium text-slate-100">
                                  {name}
                                </span>
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer inside screenshot card */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#222A3D] bg-[#131722]/60 px-6 py-4 text-xs text-slate-400 sm:px-8">
          <span>Votação aberta até 26/12/2026 às 23:59 (Horário de Brasília)</span>
          <span className="font-mono text-slate-500">Top 3 · Comunidade Gamer</span>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onBackToVoting}
          className="rounded-lg border border-[#2C364E] bg-[#131722] px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#415072] hover:text-white"
        >
          Voltar para minhas escolhas
        </button>
        <button
          type="button"
          onClick={onStartNewVote}
          className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-[#090B10] transition-colors hover:bg-amber-300"
        >
          Iniciar nova votação
        </button>
      </div>
    </section>
  );
};
