import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Lock,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  GAME_META,
  countCompletedCategories,
  countVotesInGame,
  getEndfieldDisplayCharacters,
  getGenshinDisplayCharacters,
  getLoLDisplayCharacters,
} from '../data';
import { useLivePortraitData } from '../lib/portraits';
import {
  ENDFIELD_ELEMENTS,
  ENDFIELD_ELEMENT_THEME,
  ENDFIELD_RARITIES,
  GENSHIN_ELEMENTS,
  GENSHIN_ELEMENT_THEME,
  GENSHIN_RARITIES,
  LOL_REGIONS,
  LOL_REGION_THEME,
  type DisplayCharacter,
  type EndfieldElement,
  type EndfieldRarity,
  type GameId,
  type Gender,
  type GenshinElement,
  type GenshinRarity,
  type LoLRegion,
  type VotoEscolhas,
} from '../types/voting';
import { CharacterCard } from './CharacterCard';

interface VotingSectionProps {
  escolhas: VotoEscolhas;
  onUpdatePicks: (
    updater: (prev: VotoEscolhas) => VotoEscolhas
  ) => void;
  totalVotesAllGames: number;
  onOpenSubmitArea: () => void;
}

interface VotingStep {
  game: GameId;
  group: string;
  gender: Gender;
  rarity?: string;
  availableCount: number;
  maxSelectable: number;
  color: string;
  shortLabel: string;
}

interface TransitionState {
  title: string;
  subtitle: string;
  accentColor: string;
  targetStepIndex: number | 'done';
}

const GAME_ORDER: GameId[] = ['genshin', 'endfield', 'lol'];
const STEP_GENDERS: Gender[] = ['Masculino', 'Feminino'];
const TRANSITION_DELAY_MS = 1150;

function getShortRarityLabel(rarity?: string): string {
  if (rarity === '5 Estrelas') return '5★';
  if (rarity === '4 Estrelas') return '4★';
  if (rarity === '6 Estrelas') return '6★';
  if (rarity === '4 & 5 Estrelas') return '4/5★';
  return '';
}

function buildStepsForGame(game: GameId): VotingStep[] {
  const steps: VotingStep[] = [];

  if (game === 'genshin') {
    for (const el of GENSHIN_ELEMENTS) {
      const color = GENSHIN_ELEMENT_THEME[el].color;
      for (const gender of STEP_GENDERS) {
        for (const rarity of GENSHIN_RARITIES) {
          const count = getGenshinDisplayCharacters(gender, rarity, el).length;
          if (count === 0) continue;
          const shortR = getShortRarityLabel(rarity);
          steps.push({
            game,
            group: el,
            gender,
            rarity,
            availableCount: count,
            maxSelectable: Math.min(3, count),
            color,
            shortLabel: `${shortR} ${gender === 'Masculino' ? 'Masc' : 'Fem'}`,
          });
        }
      }
    }
    return steps;
  }

  if (game === 'endfield') {
    for (const el of ENDFIELD_ELEMENTS) {
      const color = ENDFIELD_ELEMENT_THEME[el].color;
      for (const gender of STEP_GENDERS) {
        for (const rarity of ENDFIELD_RARITIES) {
          const count = getEndfieldDisplayCharacters(gender, rarity, el).length;
          if (count === 0) continue;
          const shortR = getShortRarityLabel(rarity);
          steps.push({
            game,
            group: el,
            gender,
            rarity,
            availableCount: count,
            maxSelectable: Math.min(3, count),
            color,
            shortLabel: `${shortR} ${gender === 'Masculino' ? 'Masc' : 'Fem'}`,
          });
        }
      }
    }
    return steps;
  }

  for (const region of LOL_REGIONS) {
    const color = LOL_REGION_THEME[region].color;
    for (const gender of STEP_GENDERS) {
      const count = getLoLDisplayCharacters(gender, region).length;
      if (count === 0) continue;
      steps.push({
        game,
        group: region,
        gender,
        availableCount: count,
        maxSelectable: Math.min(3, count),
        color,
        shortLabel: gender === 'Masculino' ? 'Masculino' : 'Feminino',
      });
    }
  }
  return steps;
}

function getPicksForStep(escolhas: VotoEscolhas, step: VotingStep): string[] {
  if (step.game === 'genshin') {
    return (
      escolhas.genshin[step.gender]?.[step.rarity as GenshinRarity]?.[
        step.group as GenshinElement
      ] ?? []
    );
  }
  if (step.game === 'endfield') {
    return (
      escolhas.endfield[step.gender]?.[step.rarity as EndfieldRarity]?.[
        step.group as EndfieldElement
      ] ?? []
    );
  }
  return escolhas.lol[step.gender]?.[step.group as LoLRegion] ?? [];
}

function getTransitionMessage(
  game: GameId,
  prevStep: VotingStep,
  nextStep: VotingStep | null
): { title: string; subtitle: string; accentColor: string } {
  if (!nextStep) {
    return {
      title: `${GAME_META[game].shortName} concluído!`,
      subtitle: 'Você passou por todas as categorias deste jogo.',
      accentColor: '#34D399',
    };
  }

  if (nextStep.group !== prevStep.group) {
    return {
      title:
        game === 'lol'
          ? `Próxima região: ${nextStep.group}!`
          : `Próximo elemento: ${nextStep.group}!`,
      subtitle: `Começando com ${nextStep.gender}${
        nextStep.rarity ? ` · ${nextStep.rarity}` : ''
      }`,
      accentColor: nextStep.color,
    };
  }

  if (nextStep.gender !== prevStep.gender) {
    return {
      title: `Agora é a vez de ${nextStep.gender}!`,
      subtitle: nextStep.rarity
        ? `${nextStep.group} · ${nextStep.rarity}`
        : `${nextStep.group}`,
      accentColor: nextStep.color,
    };
  }

  // Same group & same gender -> moving to next rarity (e.g. 5★ -> 4★ or 6★ -> 4 & 5★)
  if (nextStep.rarity === '4 Estrelas') {
    return {
      title:
        nextStep.gender === 'Feminino'
          ? 'Agora vêm as 4 Estrelas!'
          : 'Agora vêm os 4 Estrelas!',
      subtitle: `${nextStep.group} · ${nextStep.gender}`,
      accentColor: nextStep.color,
    };
  }

  if (nextStep.rarity === '4 & 5 Estrelas') {
    return {
      title:
        nextStep.gender === 'Feminino'
          ? 'Agora vêm as 4 & 5 Estrelas!'
          : 'Agora vêm os 4 & 5 Estrelas!',
      subtitle: `${nextStep.group} · ${nextStep.gender}`,
      accentColor: nextStep.color,
    };
  }

  return {
    title: `Agora: ${nextStep.rarity ?? nextStep.gender}!`,
    subtitle: `${nextStep.group} · ${nextStep.gender}`,
    accentColor: nextStep.color,
  };
}

function getAllGroupsForGame(game: GameId): readonly string[] {
  if (game === 'genshin') return GENSHIN_ELEMENTS;
  if (game === 'endfield') return ENDFIELD_ELEMENTS;
  return LOL_REGIONS;
}

function getGroupAccentColor(game: GameId, group: string): string {
  if (game === 'genshin') {
    return (
      GENSHIN_ELEMENT_THEME[group as GenshinElement]?.color ?? '#F59E0B'
    );
  }
  if (game === 'endfield') {
    return (
      ENDFIELD_ELEMENT_THEME[group as EndfieldElement]?.color ?? '#38BDF8'
    );
  }
  return LOL_REGION_THEME[group as LoLRegion]?.color ?? '#818CF8';
}

export const VotingSection: React.FC<VotingSectionProps> = ({
  escolhas,
  onUpdatePicks,
  totalVotesAllGames,
  onOpenSubmitArea,
}) => {
  const [activeGame, setActiveGame] = useState<GameId>('genshin');
  const [searchQuery, setSearchQuery] = useState('');
  const [transition, setTransition] = useState<TransitionState | null>(null);
  const timerRef = useRef<number | null>(null);
  const { lolVersion, genshinTick } = useLivePortraitData();

  const stepsByGame = useMemo<Record<GameId, VotingStep[]>>(
    () => ({
      genshin: buildStepsForGame('genshin'),
      endfield: buildStepsForGame('endfield'),
      lol: buildStepsForGame('lol'),
    }),
    []
  );

  // Compute initial unlocked position if a draft already exists in localStorage
  const computeInitialUnlocked = useCallback(
    (game: GameId): number => {
      const steps = stepsByGame[game];
      let highest = 0;
      for (let i = 0; i < steps.length; i++) {
        if (getPicksForStep(escolhas, steps[i]).length > 0) {
          highest = Math.min(steps.length - 1, i + 1);
        }
      }
      return highest;
    },
    [stepsByGame, escolhas]
  );

  const [stepIndexByGame, setStepIndexByGame] = useState<Record<GameId, number>>(
    () => ({
      genshin: 0,
      endfield: 0,
      lol: 0,
    })
  );

  const [maxUnlockedByGame, setMaxUnlockedByGame] = useState<
    Record<GameId, number>
  >(() => ({
    genshin: computeInitialUnlocked('genshin'),
    endfield: computeInitialUnlocked('endfield'),
    lol: computeInitialUnlocked('lol'),
  }));

  const [completedGame, setCompletedGame] = useState<Record<GameId, boolean>>({
    genshin: false,
    endfield: false,
    lol: false,
  });

  const clearPendingTransition = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTransition(null);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const gameSteps = stepsByGame[activeGame];
  const currentStepIndex = Math.min(
    stepIndexByGame[activeGame],
    Math.max(0, gameSteps.length - 1)
  );
  const maxUnlockedIndex = Math.min(
    maxUnlockedByGame[activeGame],
    Math.max(0, gameSteps.length - 1)
  );
  const currentStep = gameSteps[currentStepIndex];
  const isGameDone = completedGame[activeGame];

  const sectionRef = useRef<HTMLElement | null>(null);

  const advanceToTarget = useCallback(
    (game: GameId, target: number | 'done') => {
      clearPendingTransition();
      setSearchQuery('');
      if (target === 'done') {
        setCompletedGame((prev) => ({ ...prev, [game]: true }));
        sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      setCompletedGame((prev) => ({ ...prev, [game]: false }));
      setStepIndexByGame((prev) => ({ ...prev, [game]: target }));
      setMaxUnlockedByGame((prev) => ({
        ...prev,
        [game]: Math.max(prev[game], target),
      }));
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [clearPendingTransition]
  );

  const scheduleAdvanceFrom = useCallback(
    (stepIdx: number) => {
      clearPendingTransition();
      const steps = stepsByGame[activeGame];
      const prevStep = steps[stepIdx];
      if (!prevStep) return;

      const isLast = stepIdx >= steps.length - 1;
      const nextStep = isLast ? null : steps[stepIdx + 1];
      const target: number | 'done' = isLast ? 'done' : stepIdx + 1;
      const info = getTransitionMessage(activeGame, prevStep, nextStep);

      setTransition({
        title: info.title,
        subtitle: info.subtitle,
        accentColor: info.accentColor,
        targetStepIndex: target,
      });

      timerRef.current = window.setTimeout(() => {
        advanceToTarget(activeGame, target);
      }, TRANSITION_DELAY_MS);
    },
    [activeGame, advanceToTarget, clearPendingTransition, stepsByGame]
  );

  const currentCharacters = useMemo<DisplayCharacter[]>(() => {
    if (!currentStep) return [];
    if (currentStep.game === 'genshin') {
      return getGenshinDisplayCharacters(
        currentStep.gender,
        currentStep.rarity as GenshinRarity,
        currentStep.group as GenshinElement
      );
    }
    if (currentStep.game === 'endfield') {
      return getEndfieldDisplayCharacters(
        currentStep.gender,
        currentStep.rarity as EndfieldRarity,
        currentStep.group as EndfieldElement
      );
    }
    return getLoLDisplayCharacters(
      currentStep.gender,
      currentStep.group as LoLRegion,
      lolVersion
    );
  }, [currentStep, lolVersion, genshinTick]);

  const filteredCharacters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentCharacters;
    return currentCharacters.filter((c) => c.name.toLowerCase().includes(q));
  }, [currentCharacters, searchQuery]);

  const selectedPicks: string[] = useMemo(() => {
    if (!currentStep) return [];
    return getPicksForStep(escolhas, currentStep);
  }, [escolhas, currentStep]);

  const setCurrentPicks = (nextPicks: string[]) => {
    if (!currentStep) return;
    onUpdatePicks((prev) => {
      if (currentStep.game === 'genshin') {
        const g = currentStep.gender;
        const r = currentStep.rarity as GenshinRarity;
        const el = currentStep.group as GenshinElement;
        return {
          ...prev,
          genshin: {
            ...prev.genshin,
            [g]: {
              ...prev.genshin[g],
              [r]: {
                ...prev.genshin[g][r],
                [el]: nextPicks,
              },
            },
          },
        };
      }
      if (currentStep.game === 'endfield') {
        const g = currentStep.gender;
        const r = currentStep.rarity as EndfieldRarity;
        const el = currentStep.group as EndfieldElement;
        return {
          ...prev,
          endfield: {
            ...prev.endfield,
            [g]: {
              ...prev.endfield[g],
              [r]: {
                ...prev.endfield[g][r],
                [el]: nextPicks,
              },
            },
          },
        };
      }
      const g = currentStep.gender;
      const region = currentStep.group as LoLRegion;
      return {
        ...prev,
        lol: {
          ...prev.lol,
          [g]: {
            ...prev.lol[g],
            [region]: nextPicks,
          },
        },
      };
    });
  };

  const maxSelectable = currentStep?.maxSelectable ?? 3;
  const isAtMax = selectedPicks.length >= maxSelectable;

  const handleToggleCharacter = (name: string) => {
    if (!currentStep) return;
    const existingIndex = selectedPicks.indexOf(name);
    if (existingIndex !== -1) {
      // Cancel pending auto-advance if the user unselects a pick
      clearPendingTransition();
      const updated = selectedPicks.filter((item) => item !== name);
      setCurrentPicks(updated);
      return;
    }
    if (selectedPicks.length >= maxSelectable) return;

    const updated = [...selectedPicks, name];
    setCurrentPicks(updated);

    if (updated.length >= maxSelectable) {
      scheduleAdvanceFrom(currentStepIndex);
    }
  };

  const handleClearCurrent = () => {
    clearPendingTransition();
    setCurrentPicks([]);
  };

  const handleSkipStep = () => {
    const isLast = currentStepIndex >= gameSteps.length - 1;
    advanceToTarget(activeGame, isLast ? 'done' : currentStepIndex + 1);
  };

  const handlePrevStep = () => {
    clearPendingTransition();
    if (isGameDone) {
      setCompletedGame((prev) => ({ ...prev, [activeGame]: false }));
      setStepIndexByGame((prev) => ({
        ...prev,
        [activeGame]: Math.max(0, gameSteps.length - 1),
      }));
      return;
    }
    if (currentStepIndex > 0) {
      setSearchQuery('');
      setStepIndexByGame((prev) => ({
        ...prev,
        [activeGame]: currentStepIndex - 1,
      }));
    }
  };

  const handleSelectGame = (gameId: GameId) => {
    clearPendingTransition();
    setActiveGame(gameId);
    setSearchQuery('');
  };

  // Element / Region locking metadata
  const allGroups = getAllGroupsForGame(activeGame);
  const groupStepRanges = useMemo(() => {
    const map = new Map<string, { first: number; last: number }>();
    gameSteps.forEach((step, idx) => {
      const existing = map.get(step.group);
      if (!existing) {
        map.set(step.group, { first: idx, last: idx });
      } else {
        existing.last = idx;
      }
    });
    return map;
  }, [gameSteps]);

  const currentGroupSteps = useMemo(() => {
    if (!currentStep) return [];
    return gameSteps
      .map((step, index) => ({ step, index }))
      .filter((entry) => entry.step.group === currentStep.group);
  }, [gameSteps, currentStep]);

  const currentGroupIdx = currentStep ? allGroups.indexOf(currentStep.group) : 0;
  const currentMeta = GAME_META[activeGame];
  const progressPercent = isGameDone
    ? 100
    : gameSteps.length > 0
      ? Math.round((currentStepIndex / gameSteps.length) * 100)
      : 0;

  // Next unfinished game suggestion after completing one
  const nextGameId = useMemo<GameId | null>(() => {
    const currentIdx = GAME_ORDER.indexOf(activeGame);
    for (let offset = 1; offset < GAME_ORDER.length; offset++) {
      const candidate = GAME_ORDER[(currentIdx + offset) % GAME_ORDER.length];
      if (!completedGame[candidate]) return candidate;
    }
    return null;
  }, [activeGame, completedGame]);

  return (
    <section ref={sectionRef} id="votacao" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* 1. Game Tabs — Visual Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {GAME_ORDER.map((gameId) => {
          const meta = GAME_META[gameId];
          const isActive = activeGame === gameId;
          const votesCount = countVotesInGame(escolhas, gameId);
          const completedCats = countCompletedCategories(escolhas, gameId);
          const done = completedGame[gameId];

          return (
            <button
              key={gameId}
              type="button"
              onClick={() => handleSelectGame(gameId)}
              aria-selected={isActive}
              className={[
                'group relative flex min-h-[118px] flex-col justify-end overflow-hidden rounded-xl border p-5 text-left transition-all duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                isActive
                  ? 'border-amber-400/75 bg-[#191F2E] shadow-[0_8px_32px_-12px_rgba(245,158,11,0.35)]'
                  : 'border-[#222A3D] bg-[#131722] hover:border-[#37435F]',
              ].join(' ')}
            >
              <img
                src={meta.banner}
                alt={meta.name}
                referrerPolicy="no-referrer"
                className={[
                  'pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105',
                  isActive ? 'opacity-45' : 'opacity-20 group-hover:opacity-30',
                ].join(' ')}
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/70 to-[#090B10]/30"
                aria-hidden="true"
              />
              <div className="relative z-10 flex w-full items-end justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-display text-xl font-bold tracking-tight text-white">
                      {meta.name}
                    </span>
                    {done && (
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#090B10]">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-300/90">
                    <span className="truncate">
                      {done ? 'Todas as etapas concluídas' : meta.subtitle}
                    </span>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div
                    className={`font-mono text-sm font-bold tabular-nums ${
                      votesCount > 0 ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {votesCount} {votesCount === 1 ? 'voto' : 'votos'}
                  </div>
                  <div className="mt-0.5 text-[11px] tabular-nums text-slate-400">
                    {completedCats} cat. preenchidas
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. Locked Guided Sequence Bar */}
      <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              <span>
                Fluxo guiado ·{' '}
                {isGameDone
                  ? `${currentMeta.name} finalizado`
                  : `${activeGame === 'lol' ? 'Região' : 'Elemento'} ${
                      currentGroupIdx + 1
                    } de ${allGroups.length}`}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0C0F16] sm:w-64">
              <div
                className="h-full rounded-full transition-all duration-300 ease-out"
                style={{
                  width: `${progressPercent}%`,
                  backgroundColor: currentStep?.color ?? '#34D399',
                }}
              />
            </div>
          </div>

          <span className="text-[11px] tabular-nums text-slate-400">
            {isGameDone
              ? `${gameSteps.length}/${gameSteps.length} etapas concluídas`
              : `Etapa geral ${currentStepIndex + 1} de ${gameSteps.length}`}
          </span>
        </div>

        {/* Elements / Regions strip (locked ahead, clickable only when unlocked) */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#222A3D] pt-4">
          {allGroups.map((group) => {
            const range = groupStepRanges.get(group);
            if (!range) return null;
            const color = getGroupAccentColor(activeGame, group);
            const isCurrent = !isGameDone && currentStep?.group === group;
            const isUnlocked = isGameDone || range.first <= maxUnlockedIndex;
            const isCompleted = isGameDone || range.last < maxUnlockedIndex;

            return (
              <button
                key={group}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  clearPendingTransition();
                  setCompletedGame((prev) => ({ ...prev, [activeGame]: false }));
                  setSearchQuery('');
                  setStepIndexByGame((prev) => ({
                    ...prev,
                    [activeGame]: range.first,
                  }));
                }}
                className={[
                  'inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-all duration-150',
                  isCurrent
                    ? 'bg-[#1F273B] text-white'
                    : isUnlocked
                      ? 'border-[#2C364E] bg-[#0C0F16] text-slate-200 hover:border-[#475678] hover:text-white'
                      : 'cursor-not-allowed border-[#1B2232] bg-[#0C0F16]/60 text-slate-500 opacity-55',
                ].join(' ')}
                style={isCurrent ? { borderColor: `${color}B3` } : undefined}
              >
                {isCompleted && !isCurrent ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : !isUnlocked ? (
                  <Lock className="h-3 w-3 text-slate-500" />
                ) : (
                  <span
                    className="h-2 w-2 rounded-sm"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                )}
                <span>{group}</span>
              </button>
            );
          })}
        </div>

        {/* Sub-steps inside the active Element / Region */}
        {!isGameDone && currentGroupSteps.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#1D2536] pt-3.5">
            {currentGroupSteps.map(({ step, index }, localIdx) => {
              const isCurrent = index === currentStepIndex;
              const isUnlocked = index <= maxUnlockedIndex;
              const picks = getPicksForStep(escolhas, step);
              const isFilled = picks.length > 0 && index < maxUnlockedIndex;

              return (
                <React.Fragment key={`${step.group}-${step.gender}-${step.rarity ?? 'all'}`}>
                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => {
                      clearPendingTransition();
                      setSearchQuery('');
                      setStepIndexByGame((prev) => ({
                        ...prev,
                        [activeGame]: index,
                      }));
                    }}
                    className={[
                      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors',
                      isCurrent
                        ? 'border-amber-400/70 bg-amber-400/15 text-amber-200'
                        : isFilled
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400/60'
                          : isUnlocked
                            ? 'border-[#2C364E] bg-[#0C0F16] text-slate-300 hover:text-white'
                            : 'cursor-not-allowed border-[#1B2232] bg-[#0C0F16]/40 text-slate-500 opacity-50',
                    ].join(' ')}
                  >
                    {isFilled && !isCurrent ? (
                      <Check className="h-3 w-3 text-emerald-300" />
                    ) : !isUnlocked ? (
                      <Lock className="h-2.5 w-2.5 text-slate-500" />
                    ) : null}
                    <span>{step.shortLabel}</span>
                    <span className="font-mono text-[10px] tabular-nums opacity-80">
                      {picks.length}/{step.maxSelectable}
                    </span>
                  </button>
                  {localIdx < currentGroupSteps.length - 1 && (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Completed Game Card OR Active Guided Step */}
      {isGameDone ? (
        <div className="mt-6 rounded-2xl border border-emerald-400/35 bg-[#131722] px-6 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
            <Trophy className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-white">
            {currentMeta.name} concluído!
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Você completou toda a sequência de{' '}
            <span className="font-semibold text-slate-200">{currentMeta.name}</span>{' '}
            com{' '}
            <span className="font-mono font-bold tabular-nums text-amber-300">
              {countVotesInGame(escolhas, activeGame)}
            </span>{' '}
            escolhas registradas.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {nextGameId && (
              <button
                type="button"
                onClick={() => handleSelectGame(nextGameId)}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-[#090B10] transition-colors hover:bg-amber-300"
              >
                Ir para {GAME_META[nextGameId].name}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSubmitArea}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                nextGameId
                  ? 'border border-[#2C364E] bg-[#0C0F16] text-slate-100 hover:border-amber-400/50'
                  : 'bg-amber-400 text-[#090B10] hover:bg-amber-300'
              }`}
            >
              <Send className="h-4 w-4" />
              Revisar e Enviar
            </button>
            <button
              type="button"
              onClick={() => {
                setCompletedGame((prev) => ({ ...prev, [activeGame]: false }));
                setStepIndexByGame((prev) => ({ ...prev, [activeGame]: 0 }));
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2C364E] bg-transparent px-4 py-2.5 text-xs font-medium text-slate-400 transition-colors hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Revisar escolhas
            </button>
          </div>
        </div>
      ) : currentStep ? (
        <>
          {/* Transition Announcement Banner (always visible on mobile & desktop) */}
          {transition && (
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-x-4 bottom-5 z-40 mx-auto flex max-w-xl flex-col gap-3 rounded-2xl border bg-[#141A28]/95 p-4 shadow-[0_20px_60px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-5"
              style={{ borderColor: `${transition.accentColor}99` }}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${transition.accentColor}26`,
                    color: transition.accentColor,
                  }}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-base font-bold text-white sm:text-lg">
                    {transition.title}
                  </div>
                  <div className="text-xs text-slate-300">
                    {transition.subtitle} · Avançando automaticamente...
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={clearPendingTransition}
                  className="rounded-lg border border-[#2C364E] bg-[#0C0F16] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:text-white"
                >
                  Ficar aqui
                </button>
                <button
                  type="button"
                  onClick={() => advanceToTarget(activeGame, transition.targetStepIndex)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-[#090B10] transition-colors hover:bg-amber-300"
                >
                  Ir agora
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 4. Active Subcategory Header + Top 3 Mini Podium */}
          <div className="mt-6 flex flex-col gap-4 border-b border-[#222A3D] pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>{currentMeta.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-200">
                  {currentStep.gender}
                </span>
                {currentStep.rarity && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-amber-300">
                      {currentStep.rarity}
                    </span>
                  </>
                )}
              </div>
              <h2 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-bold text-white">
                <span
                  className="inline-block h-3 w-3 rounded-sm"
                  style={{ backgroundColor: currentStep.color }}
                  aria-hidden="true"
                />
                Top {maxSelectable} {currentStep.group}
                {currentStep.rarity ? ` · ${getShortRarityLabel(currentStep.rarity)}` : ''}
                {` (${currentStep.gender})`}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {currentStep.availableCount < 3
                  ? `Esta etapa possui ${currentStep.availableCount} ${
                      currentStep.availableCount === 1
                        ? 'personagem disponível'
                        : 'personagens disponíveis'
                    }. Ao selecionar ${
                      currentStep.availableCount === 1 ? 'ele' : `os ${currentStep.availableCount}`
                    }, você avança automaticamente.`
                  : 'Escolha 3 personagens na ordem (1º, 2º e 3º) para avançar automaticamente.'}
              </p>
            </div>

            {/* Selected Top 3 Mini Podium + Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
              <div className="flex flex-wrap items-center gap-2">
                {[0, 1, 2].map((slotIdx) => {
                  if (slotIdx >= maxSelectable) return null;
                  const pickName = selectedPicks[slotIdx];
                  const rankLabel = `${slotIdx + 1}º`;
                  const rankColor =
                    slotIdx === 0
                      ? 'text-amber-300 border-amber-400/40 bg-amber-400/10'
                      : slotIdx === 1
                        ? 'text-slate-200 border-slate-300/35 bg-slate-200/10'
                        : 'text-orange-300 border-orange-500/40 bg-orange-500/10';

                  return (
                    <div
                      key={slotIdx}
                      className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${
                        pickName
                          ? rankColor
                          : 'border-dashed border-[#2C364E] bg-[#0C0F16] text-slate-500'
                      }`}
                    >
                      <span className="font-mono font-bold tabular-nums">
                        {rankLabel}
                      </span>
                      <span className="max-w-[120px] truncate font-medium">
                        {pickName ?? 'Vazio'}
                      </span>
                      {pickName && (
                        <button
                          type="button"
                          onClick={() => handleToggleCharacter(pickName)}
                          aria-label={`Remover ${pickName}`}
                          className="ml-0.5 rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}

                {selectedPicks.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCurrent}
                    title="Limpar escolhas desta etapa"
                    className="inline-flex h-[38px] items-center gap-1.5 rounded-lg border border-[#222A3D] bg-[#131722] px-3 text-xs text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Limpar</span>
                  </button>
                )}
              </div>

              {currentCharacters.length > 6 && (
                <div className="relative w-full sm:w-52">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filtrar nome..."
                    className="h-[38px] w-full rounded-lg border border-[#222A3D] bg-[#0C0F16] pl-8 pr-7 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpar busca"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 5. Character Grid */}
          {filteredCharacters.length === 0 ? (
            <div className="my-8 rounded-xl border border-[#222A3D] bg-[#11151F] px-6 py-10 text-center">
              <p className="text-sm text-slate-300">
                Nenhum personagem encontrado para{' '}
                <span className="font-semibold text-white">"{searchQuery}"</span>.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 text-xs font-medium text-amber-300 hover:text-amber-200"
              >
                Limpar busca
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredCharacters.map((character) => {
                const idx = selectedPicks.indexOf(character.name);
                const rank = idx !== -1 ? ((idx + 1) as 1 | 2 | 3) : null;
                return (
                  <CharacterCard
                    key={character.id}
                    character={character}
                    rank={rank}
                    disabled={isAtMax}
                    onToggle={handleToggleCharacter}
                  />
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {/* 6. Bottom Step Controls & Submit Callout */}
      <div className="mt-8 flex flex-col items-stretch justify-between gap-4 border-t border-[#222A3D] pt-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <Trophy className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Total acumulado nos 3 jogos:{' '}
            <strong className="font-mono font-semibold tabular-nums text-white">
              {totalVotesAllGames}
            </strong>{' '}
            {totalVotesAllGames === 1 ? 'escolha selecionada' : 'escolhas selecionadas'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(currentStepIndex > 0 || isGameDone) && (
            <button
              type="button"
              onClick={handlePrevStep}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2C364E] bg-[#131722] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#415072] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>
          )}

          {!isGameDone && (
            <button
              type="button"
              onClick={handleSkipStep}
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2C364E] bg-[#131722] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#415072] hover:text-white sm:flex-none"
            >
              Pular etapa
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSubmitArea}
            className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-[#090B10] transition-colors hover:bg-amber-300 sm:flex-none"
          >
            <Send className="h-4 w-4" />
            Revisar e Enviar
          </button>
        </div>
      </div>
    </section>
  );
};
