import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  CalendarOff,
  Download,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  GAME_META,
  computeRanking,
  countTotalVotes,
  countVotesInGame,
  flattenEscolhas,
} from '../data';
import { getPortraitUrlsForGame, useLivePortraitData } from '../lib/portraits';
import { CharacterAvatar } from './CharacterAvatar';
import {
  ADMIN_EMAIL,
  deleteVoteFromFirestore,
  fetchAllVotesFromFirestore,
  isVerifiedAdminUser,
  signInAdminWithGoogle,
  signOutAdmin,
  subscribeToAuth,
} from '../lib/firebase';
import {
  ENDFIELD_ELEMENTS,
  ENDFIELD_ELEMENT_THEME,
  ENDFIELD_RARITIES,
  GENDERS,
  GENSHIN_ELEMENTS,
  GENSHIN_ELEMENT_THEME,
  GENSHIN_RARITIES,
  LOL_REGIONS,
  LOL_REGION_THEME,
  type GameId,
  type Gender,
  type VotoRecord,
} from '../types/voting';

interface AdminPanelProps {
  onClose: () => void;
  onPreviewClosedScreen: () => void;
  isAuthenticated: boolean;
  onAuthenticated: () => void;
}

// SHA-256 digest of the requested admin passcode.
const ADMIN_PASS_HASH =
  '6051fc84a7a0d74c225fb18a496b09952da5642e60723ecae543298edd7d82d6';

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatDatePtBr(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  onClose,
  onPreviewClosedScreen,
  isAuthenticated,
  onAuthenticated,
}) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [verifying, setVerifying] = useState(false);

  const [records, setRecords] = useState<VotoRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Admin navigation tabs
  const [activeTab, setActiveTab] = useState<'ranking' | 'participants'>('ranking');

  // Ranking filters
  const [filterGame, setFilterGame] = useState<GameId>('genshin');
  const [filterGender, setFilterGender] = useState<Gender | 'Todos'>('Todos');
  const [filterRarity, setFilterRarity] = useState<string>('Todas');
  const [filterGroup, setFilterGroup] = useState<string>('Todos');
  const [rankingView, setRankingView] = useState<'podium' | 'chart'>('podium');

  const { lolVersion, genshinTick } = useLivePortraitData();

  // Participants filters & modal
  const [onlyNamed, setOnlyNamed] = useState(false);
  const [participantSearch, setParticipantSearch] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState<VotoRecord | null>(null);

  useEffect(() => {
    const unsub = subscribeToAuth((user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (isVerifiedAdminUser(user)) {
        onAuthenticated();
      }
    });
    return unsub;
  }, [onAuthenticated]);

  const hasAdminGoogleSession = isVerifiedAdminUser(firebaseUser);

  const loadVotes = useCallback(async () => {
    if (!hasAdminGoogleSession) {
      setRecords([]);
      setFetchError(null);
      return;
    }
    setLoading(true);
    setFetchError(null);
    const result = await fetchAllVotesFromFirestore();
    if (result.ok) {
      setRecords(result.records);
    } else {
      setRecords([]);
      setFetchError(result.error);
    }
    setLoading(false);
  }, [hasAdminGoogleSession]);

  useEffect(() => {
    if (isAuthenticated && hasAdminGoogleSession && authReady) {
      void loadVotes();
    }
  }, [isAuthenticated, hasAdminGoogleSession, authReady, loadVotes]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setVerifying(true);
    try {
      const hash = await sha256Hex(passwordInput);
      if (hash === ADMIN_PASS_HASH) {
        onAuthenticated();
        setPasswordInput('');
      } else {
        setAuthError('Senha incorreta. Tente novamente.');
      }
    } catch {
      setAuthError('Não foi possível validar a senha neste navegador.');
    } finally {
      setVerifying(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      const user = await signInAdminWithGoogle();
      if (!isVerifiedAdminUser(user)) {
        await signOutAdmin();
        setAuthError(
          `Esta conta (${user.email ?? 'desconhecida'}) não é a conta de administrador autorizada (${ADMIN_EMAIL}).`
        );
      } else {
        onAuthenticated();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha no login Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(`Erro ao entrar com Google: ${msg}`);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleDeleteParticipant = async (record: VotoRecord) => {
    if (!record.id) return;
    const idStr = String(record.id);
    setDeletingId(idStr);
    const res = await deleteVoteFromFirestore(idStr);
    setDeletingId(null);
    if (res.ok) {
      setRecords((prev) => prev.filter((item) => String(item.id) !== idStr));
      setSelectedParticipant(null);
    } else {
      setFetchError(res.error);
    }
  };

  // Summary metrics
  const metrics = useMemo(() => {
    let genshinVotes = 0;
    let endfieldVotes = 0;
    let lolVotes = 0;
    let namedCount = 0;

    for (const r of records) {
      genshinVotes += countVotesInGame(r.escolhas, 'genshin');
      endfieldVotes += countVotesInGame(r.escolhas, 'endfield');
      lolVotes += countVotesInGame(r.escolhas, 'lol');
      if (r.usuario_nome && r.usuario_nome.trim()) namedCount++;
    }

    return {
      totalParticipants: records.length,
      namedCount,
      genshinVotes,
      endfieldVotes,
      lolVotes,
    };
  }, [records]);

  // Ranking calculation
  const ranking = useMemo(
    () =>
      computeRanking(records, {
        game: filterGame,
        gender: filterGender,
        rarity: filterGame === 'lol' ? 'Todas' : filterRarity,
        group: filterGroup,
      }),
    [records, filterGame, filterGender, filterRarity, filterGroup]
  );

  const groupOptions = useMemo(() => {
    if (filterGame === 'genshin') return GENSHIN_ELEMENTS;
    if (filterGame === 'endfield') return ENDFIELD_ELEMENTS;
    return LOL_REGIONS;
  }, [filterGame]);

  const getGroupTheme = useCallback(
    (group: string): { color: string; bgFrom: string; bgTo: string } => {
      if (filterGame === 'genshin') {
        return (
          GENSHIN_ELEMENT_THEME[group as keyof typeof GENSHIN_ELEMENT_THEME] ?? {
            color: '#F59E0B',
            bgFrom: '#451A03',
            bgTo: '#1C1917',
          }
        );
      }
      if (filterGame === 'endfield') {
        return (
          ENDFIELD_ELEMENT_THEME[group as keyof typeof ENDFIELD_ELEMENT_THEME] ?? {
            color: '#38BDF8',
            bgFrom: '#0C4A6E',
            bgTo: '#0F172A',
          }
        );
      }
      return (
        LOL_REGION_THEME[group as keyof typeof LOL_REGION_THEME] ?? {
          color: '#818CF8',
          bgFrom: '#1E1B4B',
          bgTo: '#0F172A',
        }
      );
    },
    [filterGame]
  );

  const getGroupColor = useCallback(
    (group: string): string => getGroupTheme(group).color,
    [getGroupTheme]
  );

  // Organize ranking strictly by Element/Region -> 2 separated categories (Feminino / Masculino) -> Rarity (when applicable) -> Top 3 only
  const elementSections = useMemo(() => {
    const activeGroups =
      filterGroup === 'Todos' ? [...groupOptions] : [filterGroup];
    const activeGenders: Gender[] =
      filterGender === 'Todos' ? ['Feminino', 'Masculino'] : [filterGender];
    const rarityOrder: string[] =
      filterGame === 'genshin'
        ? filterRarity === 'Todas'
          ? [...GENSHIN_RARITIES]
          : [filterRarity]
        : filterGame === 'endfield'
          ? filterRarity === 'Todas'
            ? [...ENDFIELD_RARITIES]
            : [filterRarity]
          : [''];

    return activeGroups
      .map((group) => {
        const inGroup = ranking.filter((item) => item.group === group);
        if (inGroup.length === 0) return null;

        const categories = activeGenders.map((gender) => {
          const inGender = inGroup.filter((item) => item.gender === gender);
          const buckets = rarityOrder.map((rarity) => {
            const items = inGender
              .filter((item) => (rarity ? item.rarity === rarity : true))
              .slice(0, 3);
            return { rarity, items };
          });
          const hasVotes = buckets.some((b) => b.items.length > 0);
          return { gender, buckets, hasVotes };
        });

        return {
          group,
          theme: getGroupTheme(group),
          categories,
        };
      })
      .filter((section): section is NonNullable<typeof section> => section !== null);
  }, [ranking, filterGroup, groupOptions, filterGender, filterGame, filterRarity, getGroupTheme]);

  // Pre-cache portrait trigger when live sync completes
  const activePortraitVersion = `${lolVersion}-${genshinTick}`;

  const chartData = useMemo(
    () =>
      ranking.slice(0, 12).map((item) => ({
        name: item.name,
        points: item.points,
        top1: item.top1,
        top2: item.top2,
        top3: item.top3,
        group: item.group,
      })),
    [ranking]
  );

  const filteredParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    return records.filter((r) => {
      if (onlyNamed && (!r.usuario_nome || !r.usuario_nome.trim())) return false;
      if (!q) return true;
      return (r.usuario_nome ?? 'Anônimo').toLowerCase().includes(q);
    });
  }, [records, onlyNamed, participantSearch]);

  const handleExportJson = () => {
    const payload = {
      exportado_em: new Date().toISOString(),
      total_participantes: records.length,
      votos: records,
    };
    downloadFile(
      `votos-comunidade-2026-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8;'
    );
  };

  const handleExportCsv = () => {
    const header = [
      'id',
      'data_envio',
      'usuario_nome',
      'jogo',
      'genero',
      'raridade',
      'elemento_ou_regiao',
      'posicao',
      'pontos',
      'personagem',
    ];
    const rows: string[] = [header.join(',')];

    const escapeCsv = (val: string) => {
      const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    for (const r of records) {
      const flat = flattenEscolhas(r.escolhas);
      for (const cat of flat) {
        cat.picks.forEach((charName, idx) => {
          const pos = idx + 1;
          const pts = pos === 1 ? 3 : pos === 2 ? 2 : 1;
          rows.push(
            [
              escapeCsv(String(r.id ?? '')),
              escapeCsv(r.created_at ?? ''),
              escapeCsv(r.usuario_nome ?? 'Anônimo'),
              escapeCsv(cat.gameLabel),
              escapeCsv(cat.gender),
              escapeCsv(cat.rarity ?? ''),
              escapeCsv(cat.group),
              String(pos),
              String(pts),
              escapeCsv(charName),
            ].join(',')
          );
        });
      }
    }

    downloadFile(
      `votos-comunidade-2026-${new Date().toISOString().slice(0, 10)}.csv`,
      '\uFEFF' + rows.join('\n'),
      'text/csv;charset=utf-8;'
    );
  };

  // Gate: Password or Google Admin Sign-In
  if (!isAuthenticated) {
    return (
      <section className="mx-auto flex min-h-[75vh] w-full max-w-md items-center justify-center px-4 py-12">
        <div className="w-full rounded-2xl border border-[#222A3D] bg-[#131722] p-7">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
            <Lock className="h-5 w-5" />
          </div>

          <h1 className="font-display text-2xl font-bold text-white">
            Área Administrativa
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Entre com sua conta Google de administrador para acessar os votos no
            Firebase, ou use a senha para visualizar as ferramentas.
          </p>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-[#090B10] transition-colors hover:bg-amber-300 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {signingIn ? 'Abrindo login Google...' : 'Entrar com Google (Admin)'}
          </button>

          <div className="my-5 flex items-center gap-3 text-[11px] text-slate-500">
            <span className="h-px flex-1 bg-[#222A3D]" />
            <span>ou digite a senha</span>
            <span className="h-px flex-1 bg-[#222A3D]" />
          </div>

          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Senha do administrador
              </label>
              <input
                id="admin-password"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Digite a senha"
                className="w-full rounded-lg border border-[#2C364E] bg-[#0C0F16] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-rose-400">{authError}</p>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-[#2C364E] bg-[#0C0F16] px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:text-white"
              >
                Voltar
              </button>
              <button
                type="submit"
                disabled={verifying || !passwordInput}
                className="flex-1 rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-2.5 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-400/20 disabled:opacity-50"
              >
                {verifying ? 'Verificando...' : 'Entrar'}
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#222A3D] pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Painel Analítico · Firebase Firestore</span>
            {hasAdminGoogleSession && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-300">{firebaseUser?.email}</span>
              </>
            )}
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Resultados &amp; Participantes
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasAdminGoogleSession && (
            <button
              type="button"
              onClick={loadVotes}
              disabled={loading}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2C364E] bg-[#131722] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-[#415072] hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar dados
            </button>
          )}

          <button
            type="button"
            onClick={onPreviewClosedScreen}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-400/35 bg-indigo-500/10 px-3.5 py-2 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-500/20"
          >
            <CalendarOff className="h-3.5 w-3.5" />
            Testar Tela Pós-26/12
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2C364E] bg-[#131722] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-200 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-[#090B10] transition-colors hover:bg-amber-300 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar JSON
          </button>

          {hasAdminGoogleSession && (
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              title="Encerrar sessão Google"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2C364E] bg-[#0C0F16] px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2C364E] bg-[#0C0F16] px-3.5 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </div>

      {/* Prompt Google Sign-In when unlocked via password alone */}
      {!hasAdminGoogleSession && (
        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-amber-400/35 bg-amber-400/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Confirme sua conta Google para ler os votos privados
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Por segurança, as regras do Firebase bloqueiam leitura pública dos
              votos e @ dos participantes. Clique ao lado e entre com{' '}
              <span className="font-mono text-amber-200">{ADMIN_EMAIL}</span>.
            </p>
            {authError && (
              <p className="mt-2 text-xs font-medium text-rose-300">{authError}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-[#090B10] transition-colors hover:bg-amber-300 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {signingIn ? 'Conectando...' : 'Conectar Google Admin'}
          </button>
        </div>
      )}

      {fetchError && (
        <div className="mt-6 rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-100">
          {fetchError}
        </div>
      )}

      {/* 1. KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-5">
          <div className="text-xs text-slate-400">Total de participantes</div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">
            {metrics.totalParticipants}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            <span className="tabular-nums">{metrics.namedCount}</span> com @ / canal para menção
          </div>
        </div>

        <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-5">
          <div className="text-xs text-slate-400">Votos · Genshin Impact</div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-amber-300">
            {metrics.genshinVotes}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Soma de seleções Top 3
          </div>
        </div>

        <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-5">
          <div className="text-xs text-slate-400">Votos · Endfield</div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-sky-300">
            {metrics.endfieldVotes}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Soma de seleções Top 3
          </div>
        </div>

        <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-5">
          <div className="text-xs text-slate-400">Votos · League of Legends</div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-indigo-300">
            {metrics.lolVotes}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Soma de seleções Top 3
          </div>
        </div>
      </div>

      {/* Admin View Tabs */}
      <div className="mt-8 flex items-center gap-1 border-b border-[#222A3D]">
        <button
          type="button"
          onClick={() => setActiveTab('ranking')}
          className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'ranking'
              ? 'border-amber-400 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Ranking Analítico Detalhado
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('participants')}
          className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'participants'
              ? 'border-amber-400 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="h-4 w-4" />
          Participantes &amp; Menções
          <span className="font-mono text-xs tabular-nums text-slate-400">
            ({records.length})
          </span>
        </button>
      </div>

      {/* 2. Detailed Ranking View */}
      {activeTab === 'ranking' && (
        <div className="mt-6 space-y-6" data-portrait-sync={activePortraitVersion}>
          {/* Quick Game Switcher Tabs */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(['genshin', 'endfield', 'lol'] as GameId[]).map((gameId) => {
              const isSelected = filterGame === gameId;
              const votesCount =
                gameId === 'genshin'
                  ? metrics.genshinVotes
                  : gameId === 'endfield'
                    ? metrics.endfieldVotes
                    : metrics.lolVotes;
              return (
                <button
                  key={gameId}
                  type="button"
                  onClick={() => {
                    setFilterGame(gameId);
                    setFilterRarity('Todas');
                    setFilterGroup('Todos');
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left transition-colors ${
                    isSelected
                      ? 'border-amber-400/70 bg-[#191F2E] text-white'
                      : 'border-[#222A3D] bg-[#131722] text-slate-400 hover:border-[#37435F] hover:text-slate-200'
                  }`}
                >
                  <span className="truncate font-display text-sm font-bold">
                    {GAME_META[gameId].name}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                      isSelected ? 'text-amber-300' : 'text-slate-500'
                    }`}
                  >
                    {votesCount}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#222A3D] bg-[#131722] p-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                Categoria (Gênero)
              </label>
              <select
                value={filterGender}
                onChange={(e) => setFilterGender(e.target.value as Gender | 'Todos')}
                className="w-full rounded-lg border border-[#2C364E] bg-[#0C0F16] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="Todos">Ambas (Feminino e Masculino)</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                Raridade
              </label>
              <select
                value={filterGame === 'lol' ? 'Todas' : filterRarity}
                disabled={filterGame === 'lol'}
                onChange={(e) => setFilterRarity(e.target.value)}
                className="w-full rounded-lg border border-[#2C364E] bg-[#0C0F16] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none disabled:opacity-40"
              >
                <option value="Todas">
                  {filterGame === 'lol' ? 'Não aplicável ao LoL' : 'Todas'}
                </option>
                {filterGame === 'genshin' &&
                  GENSHIN_RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                {filterGame === 'endfield' &&
                  ENDFIELD_RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                {filterGame === 'lol' ? 'Região de Runeterra' : 'Elemento'}
              </label>
              <select
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                className="w-full rounded-lg border border-[#2C364E] bg-[#0C0F16] px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="Todos">
                  {filterGame === 'lol' ? 'Todas as regiões' : 'Todos os elementos'}
                </option>
                {groupOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-400">
              Exibindo apenas o <span className="font-semibold text-white">Top 3</span> ·{' '}
              <span className="font-mono text-amber-300">1º = 3 pts</span> ·{' '}
              <span className="font-mono text-slate-200">2º = 2 pts</span> ·{' '}
              <span className="font-mono text-orange-300">3º = 1 pt</span>
            </p>

            <div className="inline-flex self-start rounded-lg border border-[#222A3D] bg-[#0C0F16] p-1">
              <button
                type="button"
                onClick={() => setRankingView('podium')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  rankingView === 'podium'
                    ? 'bg-[#252E44] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {filterGame === 'lol' ? 'Regiões (Top 3)' : 'Elementos (Top 3)'}
              </button>
              <button
                type="button"
                onClick={() => setRankingView('chart')}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  rankingView === 'chart'
                    ? 'bg-[#252E44] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Gráfico
              </button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 rounded-xl border border-[#222A3D] bg-[#131722] p-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-10 animate-pulse rounded-lg bg-[#1E2638]"
                />
              ))}
            </div>
          ) : ranking.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#222A3D] bg-[#11151F] px-6 py-14 text-center">
              <p className="font-display text-base font-semibold text-slate-200">
                Nenhum voto encontrado para este filtro
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {hasAdminGoogleSession
                  ? 'Assim que a comunidade começar a enviar votos, o Top 3 por categoria aparecerá aqui automaticamente.'
                  : 'Conecte sua conta Google de administrador acima para consultar os votos salvos.'}
              </p>
            </div>
          ) : rankingView === 'podium' ? (
            <div className="space-y-5">
              {elementSections.map((section) => (
                <div
                  key={section.group}
                  className="overflow-hidden rounded-2xl border border-[#222A3D] bg-[#131722]"
                >
                  {/* Element / Region Header */}
                  <div className="flex items-center justify-between gap-3 border-b border-[#222A3D] bg-[#0C0F16]/60 px-5 py-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-3 w-3 shrink-0 rounded-sm"
                        style={{ backgroundColor: section.theme.color }}
                        aria-hidden="true"
                      />
                      <h3 className="truncate font-display text-base font-bold text-white">
                        {section.group}
                      </h3>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-slate-400">
                      Top 3 por categoria
                    </span>
                  </div>

                  {/* Two Separated Categories: Feminino | Masculino */}
                  <div
                    className={`grid grid-cols-1 divide-y divide-[#222A3D] ${
                      section.categories.length > 1
                        ? 'md:grid-cols-2 md:divide-x md:divide-y-0'
                        : ''
                    }`}
                  >
                    {section.categories.map((cat) => (
                      <div key={cat.gender} className="p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between border-b border-[#1D2536] pb-2">
                          <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-200">
                            {cat.gender}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {GAME_META[filterGame].shortName}
                          </span>
                        </div>

                        {!cat.hasVotes ? (
                          <p className="py-5 text-center text-xs text-slate-500">
                            Nenhum voto registrado nesta categoria ainda.
                          </p>
                        ) : (
                          <div className="space-y-4">
                            {cat.buckets.map((bucket) => {
                              if (bucket.items.length === 0) return null;
                              const shortRarity =
                                bucket.rarity === '5 Estrelas'
                                  ? '5★'
                                  : bucket.rarity === '4 Estrelas'
                                    ? '4★'
                                    : bucket.rarity === '6 Estrelas'
                                      ? '6★'
                                      : bucket.rarity;

                              return (
                                <div key={bucket.rarity || 'all'}>
                                  {shortRarity && (
                                    <div className="mb-2 text-[11px] font-semibold text-slate-400">
                                      {shortRarity}
                                    </div>
                                  )}
                                  <ol className="space-y-2">
                                    {bucket.items.map((item, idx) => {
                                      const badgeClass =
                                        idx === 0
                                          ? 'bg-amber-400 text-[#090B10]'
                                          : idx === 1
                                            ? 'bg-slate-200 text-[#090B10]'
                                            : 'bg-orange-500 text-[#090B10]';

                                      const portraitUrls = getPortraitUrlsForGame(
                                        filterGame,
                                        item.name,
                                        lolVersion
                                      );

                                      return (
                                        <li
                                          key={`${item.name}-${idx}`}
                                          className="flex items-center justify-between gap-2.5 rounded-xl border border-[#1E2638] bg-[#0C0F16]/80 px-3 py-2"
                                        >
                                          <div className="flex min-w-0 items-center gap-2.5">
                                            <span
                                              className={`inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold tabular-nums ${badgeClass}`}
                                            >
                                              {idx + 1}º
                                            </span>
                                            <CharacterAvatar
                                              name={item.name}
                                              imageUrls={portraitUrls}
                                              color={section.theme.color}
                                              bgFrom={section.theme.bgFrom}
                                              bgTo={section.theme.bgTo}
                                              sizeClassName="h-10 w-10"
                                              textClassName="text-xs"
                                              roundedClassName="rounded-md"
                                            />
                                            <div className="min-w-0">
                                              <div className="truncate text-sm font-semibold text-white">
                                                {item.name}
                                              </div>
                                              <div className="font-mono text-[10px] tabular-nums text-slate-400">
                                                <span className="text-amber-300">1º: {item.top1}</span>
                                                {' · '}
                                                <span className="text-slate-300">2º: {item.top2}</span>
                                                {' · '}
                                                <span className="text-orange-300">3º: {item.top3}</span>
                                              </div>
                                            </div>
                                          </div>
                                          <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-white">
                                            {item.points}{' '}
                                            <span className="text-[10px] font-normal text-slate-400">
                                              pts
                                            </span>
                                          </span>
                                        </li>
                                      );
                                    })}
                                  </ol>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-5">
              <h3 className="font-display text-base font-semibold text-white">
                Destaques por Pontuação
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {GAME_META[filterGame].name} · {filterGroup === 'Todos' ? (filterGame === 'lol' ? 'Todas as regiões' : 'Todos os elementos') : filterGroup}
              </p>

              <div className="mt-4 h-[360px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="#222A3D"
                    />
                    <XAxis
                      type="number"
                      stroke="#64748B"
                      fontSize={11}
                      allowDecimals={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={112}
                      stroke="#CBD5E1"
                      fontSize={11}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      contentStyle={{
                        backgroundColor: '#0C0F16',
                        borderColor: '#2C364E',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                      formatter={(value: unknown) => [`${value} pts`, 'Pontuação']}
                    />
                    <Bar dataKey="points" radius={[0, 6, 6, 0]} maxBarSize={22}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            index === 0
                              ? '#FBBF24'
                              : getGroupColor(entry.group)
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Participants & Mentions View */}
      {activeTab === 'participants' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
                placeholder="Buscar @, canal ou nickname..."
                className="w-full rounded-lg border border-[#2C364E] bg-[#0C0F16] py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={onlyNamed}
                onChange={(e) => setOnlyNamed(e.target.checked)}
                className="h-4 w-4 rounded border-[#2C364E] bg-[#0C0F16] accent-amber-400"
              />
              Mostrar apenas quem deixou @ / Canal para menção
            </label>
          </div>

          {filteredParticipants.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#222A3D] bg-[#11151F] px-6 py-14 text-center">
              <p className="text-sm text-slate-300">
                Nenhum participante encontrado com esses critérios.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Participant Cards */}
              <div className="space-y-2.5 md:hidden">
                {filteredParticipants.map((r, idx) => {
                  const gCount = countVotesInGame(r.escolhas, 'genshin');
                  const eCount = countVotesInGame(r.escolhas, 'endfield');
                  const lCount = countVotesInGame(r.escolhas, 'lol');
                  const total = countTotalVotes(r.escolhas);
                  const isNamed = Boolean(r.usuario_nome && r.usuario_nome.trim());

                  return (
                    <div
                      key={`mp-${r.id ?? idx}`}
                      className="rounded-xl border border-[#222A3D] bg-[#131722] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <User
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isNamed ? 'text-amber-400' : 'text-slate-600'
                              }`}
                            />
                            <span
                              className={`truncate font-medium ${
                                isNamed ? 'text-white' : 'italic text-slate-500'
                              }`}
                            >
                              {isNamed ? r.usuario_nome : 'Anônimo'}
                            </span>
                          </div>
                          <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-400">
                            {formatDatePtBr(r.created_at)}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedParticipant(r)}
                          className="shrink-0 rounded-md border border-[#2C364E] bg-[#0C0F16] px-3 py-1.5 text-xs font-medium text-amber-300"
                        >
                          Ver votos
                        </button>
                      </div>
                      <div className="mt-3 flex items-center gap-3 border-t border-[#222A3D] pt-2.5 font-mono text-[11px] tabular-nums text-slate-300">
                        <span>Genshin: {gCount}</span>
                        <span>Endfield: {eCount}</span>
                        <span>LoL: {lCount}</span>
                        <span className="ml-auto font-bold text-white">Total: {total}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-hidden rounded-xl border border-[#222A3D] bg-[#131722] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#222A3D] bg-[#0C0F16]/60 text-[11px] font-medium text-slate-400">
                        <th className="px-4 py-3">Participante / Menção</th>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-3 py-3 text-right">Genshin</th>
                        <th className="px-3 py-3 text-right">Endfield</th>
                        <th className="px-3 py-3 text-right">LoL</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1D2536]">
                      {filteredParticipants.map((r, idx) => {
                        const gCount = countVotesInGame(r.escolhas, 'genshin');
                        const eCount = countVotesInGame(r.escolhas, 'endfield');
                        const lCount = countVotesInGame(r.escolhas, 'lol');
                        const total = countTotalVotes(r.escolhas);
                        const isNamed = Boolean(r.usuario_nome && r.usuario_nome.trim());

                        return (
                          <tr
                            key={r.id ?? idx}
                            className="transition-colors hover:bg-[#191F2E]"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <User
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    isNamed ? 'text-amber-400' : 'text-slate-600'
                                  }`}
                                />
                                <span
                                  className={`font-medium ${
                                    isNamed ? 'text-white' : 'italic text-slate-500'
                                  }`}
                                >
                                  {isNamed ? r.usuario_nome : 'Anônimo'}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-400">
                              {formatDatePtBr(r.created_at)}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-300">
                              {gCount}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-300">
                              {eCount}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-300">
                              {lCount}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-sm font-semibold tabular-nums text-white">
                              {total}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedParticipant(r)}
                                className="rounded-md border border-[#2C364E] bg-[#0C0F16] px-2.5 py-1 text-xs font-medium text-amber-300 transition-colors hover:border-amber-400/50 hover:bg-amber-400/10"
                              >
                                Ver votos
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Participant Detail Modal */}
      {selectedParticipant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Detalhes dos votos do participante"
        >
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#2C364E] bg-[#131722]">
            <div className="flex items-start justify-between gap-4 border-b border-[#222A3D] px-6 py-4">
              <div>
                <p className="text-xs text-amber-300">Detalhamento de votos</p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                  {selectedParticipant.usuario_nome?.trim() || 'Participação Anônima'}
                </h2>
                <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-400">
                  Enviado em {formatDatePtBr(selectedParticipant.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedParticipant.id && hasAdminGoogleSession && (
                  <button
                    type="button"
                    disabled={deletingId === String(selectedParticipant.id)}
                    onClick={() => void handleDeleteParticipant(selectedParticipant)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingId === String(selectedParticipant.id)
                      ? 'Excluindo...'
                      : 'Excluir voto'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedParticipant(null)}
                  aria-label="Fechar modal"
                  className="rounded-lg border border-[#2C364E] p-1.5 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-6">
              {flattenEscolhas(selectedParticipant.escolhas).length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Este registro não possui votos preenchidos.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {flattenEscolhas(selectedParticipant.escolhas).map((cat, idx) => (
                    <div
                      key={`${cat.game}-${cat.gender}-${cat.rarity ?? ''}-${cat.group}-${idx}`}
                      className="rounded-xl border border-[#222A3D] bg-[#0C0F16] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-white">
                          {cat.gameLabel} · {cat.group}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {cat.gender}
                        {cat.rarity ? ` · ${cat.rarity}` : ''}
                      </div>
                      <ol className="mt-2.5 space-y-1">
                        {cat.picks.map((p, i) => (
                          <li key={i} className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-bold tabular-nums text-amber-300">
                              {i + 1}º
                            </span>
                            <span className="text-slate-200">{p}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
