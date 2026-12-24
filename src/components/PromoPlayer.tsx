import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Loader2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  renderPromoVideo,
  type ExportProgress,
  type ExportResult,
} from '../lib/promoVideoRenderer';
import { GAME_META, HERO_BANNER } from '../data';
import {
  getEndfieldPortraitUrls,
  getGenshinPortraitUrls,
  getLoLPortraitUrls,
  useLivePortraitData,
} from '../lib/portraits';
import { CharacterAvatar } from './CharacterAvatar';

interface PromoPlayerProps {
  onExit: () => void;
}

const TOTAL_DURATION = 28; // seconds

const VOICEOVER_SCRIPT = `0-3s (Gancho):
"A comunidade finalmente decidiu os melhores personagens de cada elemento... mas o resultado tá gerando uma guerra!"

3-20s (Demonstração + Provocação):
"Olha como tá ficando o ranking de Genshin, Arknights: Endfield e LoL! Sério mesmo que vocês vão deixar o seu main perder desse jeito e ficar de fora do pódio?"

20-28s (CTA + Urgência):
"Eu vou fechar essa votação em breve para postar o resultado final! Se não concorda com esse ranking, clica no link agora, vota no seu Top 3 e comenta qual personagem merece o primeiro lugar!"`;

type CaptionPart = { text: string; color?: string };

interface CaptionCue {
  from: number;
  to: number;
  parts: CaptionPart[];
}

const CAPTIONS: CaptionCue[] = [
  {
    from: 0,
    to: 3.2,
    parts: [
      { text: 'A comunidade decidiu... mas tá gerando uma ' },
      { text: 'GUERRA!', color: '#FBBF24' },
    ],
  },
  {
    from: 3.2,
    to: 6.2,
    parts: [
      { text: 'Olha o ranking de ' },
      { text: 'GENSHIN IMPACT', color: '#FBBF24' },
      { text: '!' },
    ],
  },
  {
    from: 6.2,
    to: 8.6,
    parts: [
      { text: 'ARLECCHINO E MAVUIKA ' },
      { text: 'DE FORA?!', color: '#FB7185' },
    ],
  },
  {
    from: 8.6,
    to: 11.2,
    parts: [
      { text: 'Cada ' },
      { text: 'ELEMENTO', color: '#38BDF8' },
      { text: ' e ' },
      { text: 'GÊNERO', color: '#FBBF24' },
      { text: ' travado na ordem!' },
    ],
  },
  {
    from: 11.2,
    to: 15.0,
    parts: [
      { text: 'Em ' },
      { text: 'ENDFIELD', color: '#38BDF8' },
      { text: ' até a ' },
      { text: 'YVONNE', color: '#FB7185' },
      { text: ' rodou!' },
    ],
  },
  {
    from: 15.0,
    to: 19.6,
    parts: [
      { text: 'Vai deixar o seu ' },
      { text: 'MAIN', color: '#FBBF24' },
      { text: ' ficar ' },
      { text: 'DE FORA?', color: '#FB7185' },
    ],
  },
  {
    from: 19.6,
    to: 23.6,
    parts: [
      { text: 'Só o ' },
      { text: 'TOP 3', color: '#FBBF24' },
      { text: ' sobrevive em cada categoria!' },
    ],
  },
  {
    from: 23.6,
    to: 28.01,
    parts: [
      { text: 'CLICA NO LINK ' },
      { text: 'AGORA', color: '#FBBF24' },
      { text: ' e vota no ' },
      { text: '1º LUGAR!', color: '#34D399' },
    ],
  },
];

// Lightweight Web Audio SFX synthesizer (zero external files)
function createAudioEngine() {
  let ctx: AudioContext | null = null;
  const ensure = () => {
    if (!ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playImpact = () => {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.34);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  };

  const playClick = (pitch = 680) => {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.45, now + 0.05);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  };

  const playWhoosh = () => {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const bufferSize = Math.floor(c.sampleRate * 0.22);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.16);
    filter.Q.value = 1.6;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(filter).connect(gain).connect(c.destination);
    noise.start(now);
  };

  const playRiser = () => {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.45);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(filter).connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  };

  return { playImpact, playClick, playWhoosh, playRiser };
}

interface DemoCardItem {
  name: string;
  sub: string;
  rank?: 1 | 2 | 3;
  excluded?: boolean;
  urls: string[];
  color: string;
  bgFrom: string;
  bgTo: string;
}

const RANK_BADGE: Record<1 | 2 | 3, { label: string; cls: string }> = {
  1: { label: '1º', cls: 'bg-amber-400 text-[#090B10]' },
  2: { label: '2º', cls: 'bg-slate-200 text-[#090B10]' },
  3: { label: '3º', cls: 'bg-orange-500 text-[#090B10]' },
};

export const PromoPlayer: React.FC<PromoPlayerProps> = ({ onExit }) => {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [recordMode, setRecordMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<ExportResult | null>(null);

  const exportAbortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<ReturnType<typeof createAudioEngine> | null>(null);
  const firedCuesRef = useRef<Set<string>>(new Set());
  const lastFrameRef = useRef<number | null>(null);
  const { lolVersion } = useLivePortraitData();

  useEffect(() => {
    return () => {
      exportAbortRef.current?.abort();
    };
  }, []);

  if (!audioRef.current) {
    audioRef.current = createAudioEngine();
  }

  // Smooth playback loop
  useEffect(() => {
    if (!playing) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;

      setTime((prev) => {
        const next = prev + delta;
        if (next >= TOTAL_DURATION) {
          setPlaying(false);
          setRecordMode(false);
          return TOTAL_DURATION;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  // Trigger synthesized SFX at exact timestamps
  useEffect(() => {
    if (!playing || muted || !audioRef.current) return;
    const sfxCues: Array<{ id: string; at: number; fn: () => void }> = [
      { id: 'hook', at: 0.05, fn: () => audioRef.current?.playImpact() },
      { id: 's1', at: 3.2, fn: () => audioRef.current?.playWhoosh() },
      { id: 'g1', at: 4.0, fn: () => audioRef.current?.playClick(640) },
      { id: 'g2', at: 5.0, fn: () => audioRef.current?.playClick(760) },
      { id: 'g3', at: 6.0, fn: () => audioRef.current?.playClick(920) },
      { id: 'gout', at: 6.8, fn: () => audioRef.current?.playImpact() },
      { id: 's2', at: 8.6, fn: () => audioRef.current?.playWhoosh() },
      { id: 's3', at: 11.2, fn: () => audioRef.current?.playWhoosh() },
      { id: 'e1', at: 12.0, fn: () => audioRef.current?.playClick(680) },
      { id: 'e2', at: 13.0, fn: () => audioRef.current?.playClick(820) },
      { id: 'e3', at: 13.9, fn: () => audioRef.current?.playClick(980) },
      { id: 's4', at: 15.0, fn: () => audioRef.current?.playWhoosh() },
      { id: 'l1', at: 15.8, fn: () => audioRef.current?.playClick(660) },
      { id: 'l2', at: 16.8, fn: () => audioRef.current?.playClick(800) },
      { id: 'l3', at: 17.8, fn: () => audioRef.current?.playClick(960) },
      { id: 'lout', at: 18.4, fn: () => audioRef.current?.playImpact() },
      { id: 's5', at: 19.6, fn: () => audioRef.current?.playWhoosh() },
      { id: 's6', at: 23.6, fn: () => audioRef.current?.playRiser() },
      { id: 'cta', at: 26.2, fn: () => audioRef.current?.playClick(1080) },
    ];
    for (const cue of sfxCues) {
      if (time >= cue.at && !firedCuesRef.current.has(cue.id)) {
        firedCuesRef.current.add(cue.id);
        cue.fn();
      }
    }
  }, [time, playing, muted]);

  const handleRestart = useCallback(() => {
    firedCuesRef.current.clear();
    lastFrameRef.current = null;
    setTime(0);
    setPlaying(true);
  }, []);

  const handleStartRecordMode = () => {
    firedCuesRef.current.clear();
    lastFrameRef.current = null;
    setTime(0);
    setRecordMode(true);
    setPlaying(true);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(VOICEOVER_SCRIPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked silently
    }
  };

  const triggerDownload = (result: ExportResult) => {
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleDownloadVideo = async () => {
    if (exporting) return;
    setExportError(null);
    setPlaying(false);
    setExporting(true);
    setExportProgress({
      phase: 'loading',
      percent: 2,
      message: 'Preparando renderização 9:16...',
    });

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const result = await renderPromoVideo(
        lolVersion,
        (p) => setExportProgress(p),
        controller.signal
      );
      setLastExport(result);
      triggerDownload(result);
    } catch (err) {
      if (!controller.signal.aborted) {
        setExportError(
          err instanceof Error
            ? err.message
            : 'Não foi possível exportar o vídeo neste navegador.'
        );
      }
      setExportProgress(null);
    } finally {
      setExporting(false);
      exportAbortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
    setExporting(false);
    setExportProgress(null);
  };

  // Current scene & dynamic caption
  const sceneIndex =
    time < 3.2
      ? 0
      : time < 8.6
        ? 1
        : time < 11.2
          ? 2
          : time < 15.0
            ? 3
            : time < 19.6
              ? 4
              : time < 23.6
                ? 5
                : 6;

  const activeCaption = useMemo(
    () =>
      CAPTIONS.find((c) => time >= c.from && time < c.to) ??
      CAPTIONS[CAPTIONS.length - 1],
    [time]
  );

  // Character rosters with 100% live verified portraits
  const genshinCards = useMemo<DemoCardItem[]>(() => {
    const base = { color: '#F97316', bgFrom: '#7C2D12', bgTo: '#1C1917' };
    return [
      { name: 'Dehya', sub: 'Pyro · 5★', rank: time >= 4.0 ? 1 : undefined, urls: getGenshinPortraitUrls('Dehya'), ...base },
      { name: 'Klee', sub: 'Pyro · 5★', rank: time >= 5.0 ? 2 : undefined, urls: getGenshinPortraitUrls('Klee'), ...base },
      { name: 'Yoimiya', sub: 'Pyro · 5★', rank: time >= 6.0 ? 3 : undefined, urls: getGenshinPortraitUrls('Yoimiya'), ...base },
      { name: 'Arlecchino', sub: 'Pyro · 5★', excluded: time >= 6.6, urls: getGenshinPortraitUrls('Arlecchino'), ...base },
      { name: 'Hu Tao', sub: 'Pyro · 5★', excluded: time >= 6.6, urls: getGenshinPortraitUrls('Hu Tao'), ...base },
      { name: 'Mavuika', sub: 'Pyro · 5★', excluded: time >= 6.6, urls: getGenshinPortraitUrls('Mavuika'), ...base },
    ];
  }, [time]);

  const endfieldCards = useMemo<DemoCardItem[]>(() => {
    const base = { color: '#67E8F9', bgFrom: '#164E63', bgTo: '#0F172A' };
    return [
      { name: 'Si', sub: 'Cryo · 6★', rank: time >= 12.0 ? 1 : undefined, urls: getEndfieldPortraitUrls('Si'), ...base },
      { name: 'Tangtang', sub: 'Cryo · 6★', rank: time >= 13.0 ? 2 : undefined, urls: getEndfieldPortraitUrls('Tangtang'), ...base },
      { name: 'Last Rite', sub: 'Cryo · 6★', rank: time >= 13.9 ? 3 : undefined, urls: getEndfieldPortraitUrls('Last Rite'), ...base },
      { name: 'Yvonne', sub: 'Cryo · 6★', excluded: time >= 14.0, urls: getEndfieldPortraitUrls('Yvonne'), ...base },
    ];
  }, [time]);

  const lolCards = useMemo<DemoCardItem[]>(() => {
    const base = { color: '#F472B6', bgFrom: '#831843', bgTo: '#0F172A' };
    return [
      { name: 'Karma', sub: 'Ionia', rank: time >= 15.8 ? 1 : undefined, urls: getLoLPortraitUrls('Karma', lolVersion), ...base },
      { name: 'Lillia', sub: 'Ionia', rank: time >= 16.8 ? 2 : undefined, urls: getLoLPortraitUrls('Lillia', lolVersion), ...base },
      { name: 'Syndra', sub: 'Ionia', rank: time >= 17.8 ? 3 : undefined, urls: getLoLPortraitUrls('Syndra', lolVersion), ...base },
      { name: 'Ahri', sub: 'Ionia', excluded: time >= 18.2, urls: getLoLPortraitUrls('Ahri', lolVersion), ...base },
      { name: 'Akali', sub: 'Ionia', excluded: time >= 18.2, urls: getLoLPortraitUrls('Akali', lolVersion), ...base },
      { name: 'Irelia', sub: 'Ionia', excluded: time >= 18.2, urls: getLoLPortraitUrls('Irelia', lolVersion), ...base },
    ];
  }, [time, lolVersion]);

  const progressPct = Math.min(100, (time / TOTAL_DURATION) * 100);

  const renderCardGrid = (items: DemoCardItem[]) => (
    <div className="grid grid-cols-1 gap-2">
      {items.map((item) => {
        const badge = item.rank ? RANK_BADGE[item.rank] : null;
        return (
          <div
            key={item.name}
            className={[
              'flex items-center justify-between gap-2.5 rounded-xl border p-2 transition-all duration-200',
              item.rank === 1
                ? 'scale-[1.02] border-amber-400 bg-[#1B2233] shadow-[0_0_24px_-6px_rgba(251,191,36,0.5)]'
                : item.rank === 2
                  ? 'border-slate-300/80 bg-[#191F2E]'
                  : item.rank === 3
                    ? 'border-orange-500/80 bg-[#191F2E]'
                    : item.excluded
                      ? 'border-rose-500/35 bg-[#11141E]/60 opacity-65'
                      : 'border-[#222A3D] bg-[#131722]',
            ].join(' ')}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <CharacterAvatar
                name={item.name}
                imageUrls={item.urls}
                color={item.color}
                bgFrom={item.bgFrom}
                bgTo={item.bgTo}
                sizeClassName="h-10 w-10"
                textClassName="text-xs"
                roundedClassName="rounded-lg"
              />
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-bold text-white">
                  {item.name}
                </div>
                <div className="text-[10px] text-slate-400">{item.sub}</div>
              </div>
            </div>

            {badge ? (
              <span
                className={`inline-flex h-7 min-w-[2.2rem] shrink-0 items-center justify-center rounded-lg px-1.5 font-mono text-xs font-extrabold tabular-nums ${badge.cls}`}
              >
                {badge.label}
              </span>
            ) : item.excluded ? (
              <span className="shrink-0 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-300">
                Fora
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040508] p-0 sm:p-4">
      {/* 9:16 Vertical Stage */}
      <div
        className="relative flex h-full w-full flex-col overflow-hidden bg-[#090B10] shadow-[0_0_80px_rgba(0,0,0,0.9)] sm:h-[min(86vh,780px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] sm:border sm:border-[#222A3D]"
        onClick={() => {
          if (recordMode) setRecordMode(false);
        }}
      >
        {/* Top thin timeline progress bar */}
        <div className="absolute inset-x-0 top-0 z-40 h-1 bg-white/10">
          <div
            className="h-full bg-amber-400"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Scene 0: Shock Hook (0 - 3.2s) */}
        {sceneIndex === 0 && (
          <div className="relative flex h-full w-full flex-col items-center justify-between px-5 pb-36 pt-12">
            <img
              src={HERO_BANNER}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-50 transition-transform duration-1000"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090B10]/85 via-[#090B10]/55 to-[#090B10]" />

            <div className="relative z-10 text-center">
              <div className="inline-block rounded-md border border-amber-400/50 bg-amber-400/20 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
                Votação da Comunidade 2026
              </div>
              <h1 className="mt-4 font-display text-[32px] font-extrabold leading-[1.02] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
                O <span className="text-amber-400">TOP 3 DEFINITIVO</span> JÁ FOI DECIDIDO!
              </h1>
            </div>

            <div className="relative z-10 w-full space-y-2.5">
              {(['genshin', 'endfield', 'lol'] as const).map((gid) => (
                <div
                  key={gid}
                  className="relative flex items-center justify-between overflow-hidden rounded-xl border border-amber-400/35 bg-[#131722]/90 px-4 py-3"
                >
                  <img
                    src={GAME_META[gid].banner}
                    alt=""
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
                  />
                  <span className="relative z-10 font-display text-base font-bold text-white">
                    {GAME_META[gid].name}
                  </span>
                  <span className="relative z-10 font-mono text-[11px] font-bold text-amber-300">
                    {GAME_META[gid].categoryCountLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scene 1: Genshin Polemic Picks (3.2 - 8.6s) */}
        {sceneIndex === 1 && (
          <div className="relative flex h-full w-full flex-col justify-between bg-[#090B10] px-4 pb-36 pt-8">
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Lock className="h-3 w-3" /> Elemento 1 de 7
                </span>
                <span>Genshin Impact</span>
              </div>
              <div className="flex items-center gap-2 border-b border-[#222A3D] pb-2.5">
                <span className="h-3 w-3 rounded-sm bg-[#F97316]" />
                <h2 className="font-display text-xl font-extrabold text-white">
                  Top 3 Pyro · 5★ Fem
                </h2>
              </div>
            </div>

            <div className="my-auto py-3">{renderCardGrid(genshinCards)}</div>
          </div>
        )}

        {/* Scene 2: Guided Flow + Real Transition Banner (8.6 - 11.2s) */}
        {sceneIndex === 2 && (
          <div className="relative flex h-full w-full flex-col justify-center gap-5 bg-[#090B10] px-5 pb-32 pt-10">
            <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                <span>Fluxo guiado travado por elemento</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo'].map(
                  (el, i) => (
                    <span
                      key={el}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                        i === 0
                          ? 'border-amber-400 bg-amber-400/15 text-white'
                          : 'border-[#1E2638] bg-[#0C0F16] text-slate-500 opacity-60'
                      }`}
                    >
                      {i > 0 && <Lock className="h-2.5 w-2.5" />}
                      {el}
                    </span>
                  )
                )}
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-amber-400/80 bg-[#161D2C] p-5 shadow-[0_0_40px_-10px_rgba(251,191,36,0.45)]">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-xl font-extrabold text-white">
                  {time < 9.9
                    ? 'Agora vêm os 4 Estrelas!'
                    : 'Agora é a vez de Feminino!'}
                </div>
                <div className="mt-0.5 text-xs text-slate-300">
                  Avançando automaticamente...
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Scene 3: Arknights: Endfield (11.2 - 15.0s) */}
        {sceneIndex === 3 && (
          <div className="relative flex h-full w-full flex-col justify-between bg-[#090B10] px-4 pb-36 pt-8">
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <Lock className="h-3 w-3" /> Elemento 4 de 5
                </span>
                <span>Arknights: Endfield</span>
              </div>
              <div className="flex items-center gap-2 border-b border-[#222A3D] pb-2.5">
                <span className="h-3 w-3 rounded-sm bg-[#67E8F9]" />
                <h2 className="font-display text-xl font-extrabold text-white">
                  Top 3 Cryo · 6★ Fem
                </h2>
              </div>
            </div>

            <div className="my-auto py-3">{renderCardGrid(endfieldCards)}</div>
          </div>
        )}

        {/* Scene 4: League of Legends Polemic (15.0 - 19.6s) */}
        {sceneIndex === 4 && (
          <div className="relative flex h-full w-full flex-col justify-between bg-[#090B10] px-4 pb-36 pt-8">
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-indigo-300">
                  <Lock className="h-3 w-3" /> Região: Ionia
                </span>
                <span>League of Legends</span>
              </div>
              <div className="flex items-center gap-2 border-b border-[#222A3D] pb-2.5">
                <span className="h-3 w-3 rounded-sm bg-[#F472B6]" />
                <h2 className="font-display text-xl font-extrabold text-white">
                  Top 3 Ionia · Feminino
                </h2>
              </div>
            </div>

            <div className="my-auto py-3">{renderCardGrid(lolCards)}</div>
          </div>
        )}

        {/* Scene 5: Split Top 3 Podium Preview (19.6 - 23.6s) */}
        {sceneIndex === 5 && (
          <div className="relative flex h-full w-full flex-col justify-center gap-3 bg-[#090B10] px-4 pb-36 pt-8">
            <div className="text-center">
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                Ranking Parcial · Pyro 5★
              </div>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
                2 Categorias Separadas
              </h2>
            </div>

            {[
              {
                label: 'Feminino',
                rows: [
                  { name: 'Dehya', pts: 18 },
                  { name: 'Klee', pts: 13 },
                  { name: 'Yoimiya', pts: 9 },
                ],
              },
              {
                label: 'Masculino',
                rows: [
                  { name: 'Diluc', pts: 15 },
                  { name: 'Lyney', pts: 11 },
                  { name: 'Durin', pts: 8 },
                ],
              },
            ].map((group) => (
              <div
                key={group.label}
                className="rounded-xl border border-[#222A3D] bg-[#131722] p-3"
              >
                <div className="mb-2 border-b border-[#1E2638] pb-1.5 font-display text-xs font-bold uppercase tracking-wider text-slate-200">
                  {group.label} · Top 3
                </div>
                <div className="space-y-1.5">
                  {group.rows.map((r, idx) => (
                    <div
                      key={r.name}
                      className="flex items-center justify-between rounded-lg bg-[#0C0F16] px-2.5 py-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-5 w-6 items-center justify-center rounded font-mono text-[10px] font-bold ${
                            RANK_BADGE[(idx + 1) as 1 | 2 | 3].cls
                          }`}
                        >
                          {idx + 1}º
                        </span>
                        <CharacterAvatar
                          name={r.name}
                          imageUrls={getGenshinPortraitUrls(r.name)}
                          color="#F97316"
                          bgFrom="#7C2D12"
                          bgTo="#1C1917"
                          sizeClassName="h-8 w-8"
                          textClassName="text-[10px]"
                        />
                        <span className="font-display text-xs font-bold text-white">
                          {r.name}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
                        {r.pts} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Scene 6: CTA & Urgency (23.6 - 28.0s) */}
        {sceneIndex === 6 && (
          <div className="relative flex h-full w-full flex-col items-center justify-center px-5 pb-36 pt-10 text-center">
            <img
              src={HERO_BANNER}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090B10]/85 via-[#090B10]/80 to-[#090B10]" />

            <div className="relative z-10 flex w-full flex-col items-center">
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-rose-400">
                Encerra em 02/01 às 23:59
              </div>
              <h2 className="mt-3 font-display text-[30px] font-extrabold leading-[1.05] text-white">
                SALVE O SEU <span className="text-amber-400">FAVORITO</span> AGORA!
              </h2>
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                (Link na Bio / Comentários)
              </p>

              <div
                className={`mt-7 inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-7 py-4 font-display text-lg font-extrabold text-[#090B10] shadow-[0_0_40px_rgba(251,191,36,0.5)] transition-transform duration-150 ${
                  time >= 26.2 && time < 26.5 ? 'scale-95' : 'scale-105'
                }`}
              >
                <Send className="h-5 w-5" />
                Revisar e Enviar
              </div>

              <div className="mt-6 text-xs font-medium text-slate-300">
                Comenta qual personagem merece o{' '}
                <span className="font-bold text-amber-300">1º lugar</span>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic TikTok / Reels Style Centered Captions */}
        <div className="pointer-events-none absolute inset-x-4 bottom-8 z-30 flex justify-center">
          <div className="max-w-[95%] rounded-2xl bg-black/75 px-4 py-3 text-center backdrop-blur-sm">
            <p className="font-display text-[20px] font-extrabold leading-tight tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              {activeCaption.parts.map((part, i) => (
                <span
                  key={i}
                  style={part.color ? { color: part.color } : undefined}
                >
                  {part.text}
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>

      {/* External Controls (hidden during Record Mode) */}
      {!recordMode && (
        <div className="mt-3 flex w-full max-w-[460px] flex-col gap-2 px-3 pb-3 sm:px-0 sm:pb-0">
          {exporting && exportProgress && (
            <div className="rounded-xl border border-amber-400/40 bg-[#131722] p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-amber-200">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {exportProgress.message}
                </span>
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="inline-flex items-center gap-1 rounded-md border border-[#2C364E] px-2 py-0.5 text-[11px] text-slate-300 hover:text-white"
                >
                  <X className="h-3 w-3" /> Cancelar
                </button>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0C0F16]">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${exportProgress.percent}%` }}
                />
              </div>
            </div>
          )}

          {exportError && (
            <p className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-center text-xs text-rose-200">
              {exportError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleDownloadVideo()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-extrabold text-[#090B10] transition-colors hover:bg-amber-300 disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {exporting ? 'Gerando...' : 'Baixar vídeo'}
            </button>

            <button
              type="button"
              disabled={exporting}
              onClick={() => {
                if (time >= TOTAL_DURATION) handleRestart();
                else setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C364E] bg-[#131722] px-3 py-2 text-xs font-semibold text-white hover:border-[#475678] disabled:opacity-50"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Pausar' : time >= TOTAL_DURATION ? 'Rever' : 'Play'}
            </button>

            <button
              type="button"
              disabled={exporting}
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C364E] bg-[#131722] px-2.5 py-2 text-xs font-medium text-slate-200 hover:text-white disabled:opacity-50"
              aria-label="Reiniciar"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C364E] bg-[#131722] px-2.5 py-2 text-xs font-medium text-slate-200 hover:text-white"
              aria-label={muted ? 'Ativar som' : 'Desativar som'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
            </button>

            <button
              type="button"
              disabled={exporting}
              onClick={handleStartRecordMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-400/20 disabled:opacity-50"
            >
              <Video className="h-3.5 w-3.5" />
              Tela limpa
            </button>

            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C364E] bg-[#131722] px-3 py-2 text-xs font-medium text-slate-200 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copiado!' : 'Narração'}
            </button>

            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2C364E] bg-[#0C0F16] px-2.5 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>

          {lastExport && !exporting && (
            <button
              type="button"
              onClick={() => triggerDownload(lastExport)}
              className="mx-auto inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:text-emerald-200"
            >
              <Check className="h-3.5 w-3.5" />
              Pronto ({lastExport.filename}) — baixar novamente
            </button>
          )}

          <p className="text-center font-mono text-[10px] tabular-nums text-slate-500">
            {time.toFixed(1)}s / {TOTAL_DURATION}s · Exportação 720×1280 (9:16) com efeitos sonoros
          </p>
        </div>
      )}
    </div>
  );
};
