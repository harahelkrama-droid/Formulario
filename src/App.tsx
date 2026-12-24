import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Send,
  Shield,
  User,
  Eye,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { ClosedScreen } from './components/ClosedScreen';
import { Countdown } from './components/Countdown';
import { PromoPlayer } from './components/PromoPlayer';
import { SummaryScreen } from './components/SummaryScreen';
import { VotingSection } from './components/VotingSection';
import { HERO_BANNER, countTotalVotes, countVotesInGame } from './data';
import { submitVoteToFirestore } from './lib/firebase';
import {
  DEADLINE_TIMESTAMP,
  createEmptyEscolhas,
  type VotoEscolhas,
} from './types/voting';

const DRAFT_STORAGE_KEY = 'tierlist_top3_draft_v1';

type ViewMode = 'voting' | 'summary' | 'admin' | 'promo';

function loadDraftEscolhas(): VotoEscolhas {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return createEmptyEscolhas();
    const parsed = JSON.parse(raw) as Partial<VotoEscolhas>;
    const base = createEmptyEscolhas();
    return {
      genshin: parsed.genshin ? { ...base.genshin, ...parsed.genshin } : base.genshin,
      endfield: parsed.endfield ? { ...base.endfield, ...parsed.endfield } : base.endfield,
      lol: parsed.lol ? { ...base.lol, ...parsed.lol } : base.lol,
    };
  } catch {
    return createEmptyEscolhas();
  }
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('promo') === 'true') return 'promo';
    return params.get('admin') === 'true' ? 'admin' : 'voting';
  });

  const [isDeadlinePassed, setIsDeadlinePassed] = useState<boolean>(
    () => Date.now() > DEADLINE_TIMESTAMP
  );
  const [simulateClosed, setSimulateClosed] = useState<boolean>(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);

  const [usuarioNome, setUsuarioNome] = useState<string>('');
  const [escolhas, setEscolhas] = useState<VotoEscolhas>(() => loadDraftEscolhas());

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedOnline, setSavedOnline] = useState<boolean>(false);
  const [canShowPreviewSummary, setCanShowPreviewSummary] = useState<boolean>(false);

  const submitSectionRef = useRef<HTMLDivElement | null>(null);

  // Persist user voting draft locally for accidental refreshes (no auth tokens).
  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(escolhas));
    } catch {
      // Ignore storage quota errors
    }
  }, [escolhas]);

  const handleDeadlineExpire = useCallback(() => {
    setIsDeadlinePassed(true);
  }, []);

  const totalVotes = useMemo(() => countTotalVotes(escolhas), [escolhas]);
  const genshinVotes = useMemo(() => countVotesInGame(escolhas, 'genshin'), [escolhas]);
  const endfieldVotes = useMemo(() => countVotesInGame(escolhas, 'endfield'), [escolhas]);
  const lolVotes = useMemo(() => countVotesInGame(escolhas, 'lol'), [escolhas]);

  const isPublicLocked = isDeadlinePassed || simulateClosed;

  const scrollToSubmit = () => {
    submitSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleOpenAdmin = () => {
    setSimulateClosed(false);
    setViewMode('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseAdmin = () => {
    setViewMode('voting');
    const url = new URL(window.location.href);
    if (url.searchParams.has('admin')) {
      url.searchParams.delete('admin');
      window.history.replaceState({}, '', url.toString());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClosePromo = () => {
    setViewMode('voting');
    const url = new URL(window.location.href);
    if (url.searchParams.has('promo')) {
      url.searchParams.delete('promo');
      window.history.replaceState({}, '', url.toString());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviewClosed = () => {
    setSimulateClosed(true);
    setViewMode('voting');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitVotes = async () => {
    if (isPublicLocked) {
      setSubmitError('A votação foi encerrada em 26/12/2026 às 23:59:59 (Brasília).');
      return;
    }

    if (totalVotes === 0) {
      setSubmitError(
        'Selecione pelo menos 1 personagem em qualquer um dos jogos antes de enviar.'
      );
      return;
    }

    setSubmitError(null);
    setCanShowPreviewSummary(false);
    setSubmitting(true);

    const result = await submitVoteToFirestore(
      usuarioNome.trim() ? usuarioNome.trim() : null,
      escolhas
    );

    setSubmitting(false);

    if (result.ok) {
      setSavedOnline(true);
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      setViewMode('summary');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setSavedOnline(false);
      setSubmitError(result.error);
      setCanShowPreviewSummary(true);
    }
  };

  const handleOpenPreviewSummary = () => {
    setSavedOnline(false);
    setViewMode('summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewVote = () => {
    setEscolhas(createEmptyEscolhas());
    setUsuarioNome('');
    setSavedOnline(false);
    setSubmitError(null);
    setCanShowPreviewSummary(false);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setViewMode('voting');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (viewMode === 'promo') {
    return <PromoPlayer onExit={handleClosePromo} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#090B10] text-slate-100">
      {/* Top Bar — clean single-row 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-[#1D2434] bg-[#090B10]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => {
              if (viewMode === 'admin') {
                handleCloseAdmin();
              } else {
                setViewMode('voting');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-white transition-colors hover:text-amber-300"
          >
            Tier List &amp; Top 3
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-400 md:flex">
            {viewMode === 'admin' ? (
              <span className="whitespace-nowrap shrink-0 text-amber-300">
                Modo Administrador
              </span>
            ) : !isPublicLocked ? (
              <>
                <a
                  href="#votacao"
                  onClick={() => setViewMode('voting')}
                  className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
                >
                  Votação
                </a>
                <button
                  type="button"
                  onClick={handleOpenPreviewSummary}
                  className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
                >
                  Meu Resumo
                </button>
                <a
                  href="#regras"
                  onClick={() => setViewMode('voting')}
                  className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
                >
                  Como Funciona
                </a>
              </>
            ) : (
              <span className="whitespace-nowrap shrink-0 text-slate-400">
                Edição 2026
              </span>
            )}
          </nav>

          {/* Zone 3: Single compact action or countdown */}
          <div className="flex shrink-0 items-center gap-3">
            {viewMode === 'admin' ? (
              <button
                type="button"
                onClick={handleCloseAdmin}
                className="whitespace-nowrap shrink-0 rounded-lg border border-[#2C364E] bg-[#131722] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:text-white"
              >
                Voltar ao Site
              </button>
            ) : isPublicLocked ? (
              <span className="whitespace-nowrap shrink-0 text-xs font-medium text-amber-300">
                Encerrada
              </span>
            ) : (
              <Countdown compact onExpire={handleDeadlineExpire} />
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {viewMode === 'admin' ? (
          <AdminPanel
            isAuthenticated={isAdminAuthenticated}
            onAuthenticated={() => setIsAdminAuthenticated(true)}
            onClose={handleCloseAdmin}
            onPreviewClosedScreen={handlePreviewClosed}
          />
        ) : isPublicLocked ? (
          <ClosedScreen
            isPreviewMode={simulateClosed}
            onExitPreview={() => {
              setSimulateClosed(false);
              setViewMode('admin');
            }}
          />
        ) : viewMode === 'summary' ? (
          <SummaryScreen
            usuarioNome={usuarioNome}
            escolhas={escolhas}
            savedOnline={savedOnline}
            onBackToVoting={() => {
              setViewMode('voting');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartNewVote={handleStartNewVote}
          />
        ) : (
          <>
            {/* Hero Section */}
            <section className="relative overflow-hidden border-b border-[#1D2434]">
              <img
                src={HERO_BANNER}
                alt="Arena escura da votação da comunidade gamer"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/75 to-[#090B10]/45"
                aria-hidden="true"
              />

              <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
                <div className="max-w-3xl">
                  <div className="mb-3">
                    <Countdown onExpire={handleDeadlineExpire} />
                  </div>

                  <h1 className="text-balance font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                    Tier List &amp; Top 3 da Comunidade
                  </h1>

                  <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300">
                    Escolha seu pódio em{' '}
                    <strong className="font-semibold text-white">
                      Genshin Impact
                    </strong>
                    ,{' '}
                    <strong className="font-semibold text-white">
                      Arknights: Endfield
                    </strong>{' '}
                    e{' '}
                    <strong className="font-semibold text-white">
                      League of Legends
                    </strong>
                    . Você pode votar anonimamente e pular categorias ou jogos que
                    não joga.
                  </p>
                </div>

                {/* Optional User Identification Field */}
                <div className="mt-8 max-w-2xl rounded-xl border border-[#2A354E] bg-[#131722]/90 p-4 backdrop-blur-sm sm:p-5">
                  <label
                    htmlFor="usuario-nome"
                    className="flex items-center gap-2 text-sm font-semibold text-white"
                  >
                    <User className="h-4 w-4 text-amber-400" />
                    Seu @, Canal do YouTube ou Nickname (Opcional - para ser
                    mencionado nos resultados)
                  </label>
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      id="usuario-nome"
                      type="text"
                      maxLength={120}
                      value={usuarioNome}
                      onChange={(e) => setUsuarioNome(e.target.value)}
                      placeholder="Ex.: @seunick, Meu Canal Gamer ou deixe em branco"
                      className="w-full rounded-lg border border-[#2C364E] bg-[#090B10] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Deixe em branco para votar de forma totalmente anônima. Esse
                    campo serve apenas caso queira aparecer nos resultados do
                    vídeo ou live.
                  </p>
                </div>
              </div>
            </section>

            {/* Voting Tabs & Character Selection */}
            <VotingSection
              escolhas={escolhas}
              onUpdatePicks={setEscolhas}
              totalVotesAllGames={totalVotes}
              onOpenSubmitArea={scrollToSubmit}
            />

            {/* How It Works & Final Submit Section */}
            <section
              id="regras"
              ref={submitSectionRef}
              className="mx-auto w-full max-w-7xl px-4 pb-16 pt-4 sm:px-6"
            >
              <div className="overflow-hidden rounded-2xl border border-[#2A354E] bg-[#131722] p-6 sm:p-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-7">
                    <h2 className="font-display text-2xl font-bold text-white">
                      Pronto para enviar seus votos?
                    </h2>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
                      Cada escolha recebe peso no ranking oficial:{' '}
                      <span className="font-mono text-amber-300">1º = 3 pts</span>
                      ,{' '}
                      <span className="font-mono text-slate-200">2º = 2 pts</span>{' '}
                      e{' '}
                      <span className="font-mono text-orange-300">3º = 1 pt</span>
                      . Ao enviar, você receberá uma tela visual com todas as suas
                      escolhas para tirar print.
                    </p>

                    <div className="mt-5 grid grid-cols-3 gap-4 border-t border-[#222A3D] pt-5">
                      <div>
                        <div className="text-xs text-slate-400">Genshin</div>
                        <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-amber-300">
                          {genshinVotes}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Endfield</div>
                        <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-sky-300">
                          {endfieldVotes}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">LoL</div>
                        <div className="mt-0.5 font-mono text-xl font-bold tabular-nums text-indigo-300">
                          {lolVotes}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
                    <button
                      type="button"
                      onClick={handleSubmitVotes}
                      disabled={submitting}
                      className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-amber-400 px-6 py-4 font-display text-base font-bold text-[#090B10] transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-60 lg:w-auto lg:min-w-[260px]"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          Enviando votos...
                        </>
                      ) : (
                        <>
                          <Send className="h-5 w-5" />
                          Enviar Meus Votos
                        </>
                      )}
                    </button>

                    <p className="text-center text-xs text-slate-400 lg:text-right">
                      {usuarioNome.trim()
                        ? `Enviando como: ${usuarioNome.trim()}`
                        : 'Enviando como: Voto Anônimo'}
                      {' · '}
                      <span className="font-mono tabular-nums">{totalVotes}</span>{' '}
                      {totalVotes === 1 ? 'escolha' : 'escolhas'}
                    </p>
                  </div>
                </div>

                {/* Error Feedback */}
                {submitError && (
                  <div className="mt-6 flex flex-col gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2.5 text-sm text-rose-100">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <span>{submitError}</span>
                    </div>

                    {canShowPreviewSummary && (
                      <button
                        type="button"
                        onClick={handleOpenPreviewSummary}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-400/20"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver Resumo para Print
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Discreet Footer */}
      <footer className="border-t border-[#1D2434] bg-[#090B10]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="text-center sm:text-left">
            Tier List &amp; Top 3 da Comunidade · Votação aberta até 26/12/2026
            às 23:59 (Horário de Brasília)
          </div>

          <button
            type="button"
            onClick={handleOpenAdmin}
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-500 transition-colors hover:text-slate-300"
          >
            <Shield className="h-3.5 w-3.5" />
            Área Admin
          </button>
        </div>
      </footer>
    </div>
  );
}
