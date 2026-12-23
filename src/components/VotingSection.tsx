import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  RotateCcw,
  Search,
  Send,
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
  GENDERS,
  GENSHIN_ELEMENTS,
  GENSHIN_ELEMENT_THEME,
  GENSHIN_RARITIES,
  LOL_REGIONS,
  LOL_REGION_THEME,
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

const GAME_ORDER: GameId[] = ['genshin', 'endfield', 'lol'];

export const VotingSection: React.FC<VotingSectionProps> = ({
  escolhas,
  onUpdatePicks,
  totalVotesAllGames,
  onOpenSubmitArea,
}) => {
  const [activeGame, setActiveGame] = useState<GameId>('genshin');
  const [gender, setGender] = useState<Gender>('Feminino');

  // Genshin internal filters
  const [genshinRarity, setGenshinRarity] = useState<GenshinRarity>('5 Estrelas');
  const [genshinElement, setGenshinElement] = useState<GenshinElement>('Pyro');

  // Endfield internal filters
  const [endfieldRarity, setEndfieldRarity] = useState<EndfieldRarity>('6 Estrelas');
  const [endfieldElement, setEndfieldElement] = useState<EndfieldElement>('Physical');

  // LoL internal filters
  const [lolRegion, setLolRegion] = useState<LoLRegion>('Ionia');

  const [searchQuery, setSearchQuery] = useState('');
  const { lolVersion, genshinTick } = useLivePortraitData();

  // Resolve current subcategory picks & characters
  const currentCharacters = useMemo(() => {
    if (activeGame === 'genshin') {
      return getGenshinDisplayCharacters(gender, genshinRarity, genshinElement);
    }
    if (activeGame === 'endfield') {
      return getEndfieldDisplayCharacters(gender, endfieldRarity, endfieldElement);
    }
    return getLoLDisplayCharacters(gender, lolRegion, lolVersion);
  }, [
    activeGame,
    gender,
    genshinRarity,
    genshinElement,
    endfieldRarity,
    endfieldElement,
    lolRegion,
    lolVersion,
    genshinTick,
  ]);

  const filteredCharacters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return currentCharacters;
    return currentCharacters.filter((c) => c.name.toLowerCase().includes(q));
  }, [currentCharacters, searchQuery]);

  const maxSelectable = Math.min(3, currentCharacters.length);

  const selectedPicks: string[] = useMemo(() => {
    if (activeGame === 'genshin') {
      return escolhas.genshin[gender]?.[genshinRarity]?.[genshinElement] ?? [];
    }
    if (activeGame === 'endfield') {
      return escolhas.endfield[gender]?.[endfieldRarity]?.[endfieldElement] ?? [];
    }
    return escolhas.lol[gender]?.[lolRegion] ?? [];
  }, [
    activeGame,
    escolhas,
    gender,
    genshinRarity,
    genshinElement,
    endfieldRarity,
    endfieldElement,
    lolRegion,
  ]);

  const activeAccentColor = useMemo(() => {
    if (activeGame === 'genshin') return GENSHIN_ELEMENT_THEME[genshinElement].color;
    if (activeGame === 'endfield') return ENDFIELD_ELEMENT_THEME[endfieldElement].color;
    return LOL_REGION_THEME[lolRegion].color;
  }, [activeGame, genshinElement, endfieldElement, lolRegion]);

  const setCurrentPicks = (nextPicks: string[]) => {
    onUpdatePicks((prev) => {
      if (activeGame === 'genshin') {
        return {
          ...prev,
          genshin: {
            ...prev.genshin,
            [gender]: {
              ...prev.genshin[gender],
              [genshinRarity]: {
                ...prev.genshin[gender][genshinRarity],
                [genshinElement]: nextPicks,
              },
            },
          },
        };
      }
      if (activeGame === 'endfield') {
        return {
          ...prev,
          endfield: {
            ...prev.endfield,
            [gender]: {
              ...prev.endfield[gender],
              [endfieldRarity]: {
                ...prev.endfield[gender][endfieldRarity],
                [endfieldElement]: nextPicks,
              },
            },
          },
        };
      }
      return {
        ...prev,
        lol: {
          ...prev.lol,
          [gender]: {
            ...prev.lol[gender],
            [lolRegion]: nextPicks,
          },
        },
      };
    });
  };

  const handleToggleCharacter = (name: string) => {
    const existingIndex = selectedPicks.indexOf(name);
    if (existingIndex !== -1) {
      const updated = selectedPicks.filter((item) => item !== name);
      setCurrentPicks(updated);
      return;
    }
    if (selectedPicks.length >= maxSelectable) return;
    setCurrentPicks([...selectedPicks, name]);
  };

  const handleClearCurrent = () => {
    setCurrentPicks([]);
  };

  const handleNextCategory = () => {
    setSearchQuery('');
    if (activeGame === 'genshin') {
      const idx = GENSHIN_ELEMENTS.indexOf(genshinElement);
      if (idx < GENSHIN_ELEMENTS.length - 1) {
        setGenshinElement(GENSHIN_ELEMENTS[idx + 1]);
      } else {
        setGenshinElement(GENSHIN_ELEMENTS[0]);
      }
    } else if (activeGame === 'endfield') {
      const idx = ENDFIELD_ELEMENTS.indexOf(endfieldElement);
      if (idx < ENDFIELD_ELEMENTS.length - 1) {
        setEndfieldElement(ENDFIELD_ELEMENTS[idx + 1]);
      } else {
        setEndfieldElement(ENDFIELD_ELEMENTS[0]);
      }
    } else {
      const idx = LOL_REGIONS.indexOf(lolRegion);
      if (idx < LOL_REGIONS.length - 1) {
        setLolRegion(LOL_REGIONS[idx + 1]);
      } else {
        setLolRegion(LOL_REGIONS[0]);
      }
    }
  };

  const currentMeta = GAME_META[activeGame];
  const isAtMax = selectedPicks.length >= maxSelectable;

  return (
    <section id="votacao" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* 1. Game Tabs — Visual Cards with generated atmospheric art */}
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {GAME_ORDER.map((gameId) => {
          const meta = GAME_META[gameId];
          const isActive = activeGame === gameId;
          const votesCount = countVotesInGame(escolhas, gameId);
          const completedCats = countCompletedCategories(escolhas, gameId);

          return (
            <button
              key={gameId}
              type="button"
              onClick={() => {
                setActiveGame(gameId);
                setSearchQuery('');
              }}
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
                  <div className="truncate font-display text-xl font-bold tracking-tight text-white">
                    {meta.name}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-300/90">
                    <span className="truncate">{meta.subtitle}</span>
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

      {/* 2. Filter Control Bar (Gender + Rarity + Search) */}
      <div className="rounded-xl border border-[#222A3D] bg-[#131722] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            {/* Gender Filter */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Gênero
              </span>
              <div className="inline-flex rounded-lg border border-[#222A3D] bg-[#0C0F16] p-1">
                {GENDERS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGender(g);
                      setSearchQuery('');
                    }}
                    className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      gender === g
                        ? 'bg-[#252E44] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Rarity Filter — Genshin */}
            {activeGame === 'genshin' && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">
                  Raridade
                </span>
                <div className="inline-flex rounded-lg border border-[#222A3D] bg-[#0C0F16] p-1">
                  {GENSHIN_RARITIES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setGenshinRarity(r);
                        setSearchQuery('');
                      }}
                      className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        genshinRarity === r
                          ? 'bg-amber-500/20 text-amber-200'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Rarity Filter — Endfield */}
            {activeGame === 'endfield' && (
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">
                  Raridade
                </span>
                <div className="inline-flex rounded-lg border border-[#222A3D] bg-[#0C0F16] p-1">
                  {ENDFIELD_RARITIES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setEndfieldRarity(r);
                        setSearchQuery('');
                      }}
                      className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        endfieldRarity === r
                          ? 'bg-sky-500/20 text-sky-200'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Inline Search */}
          <div className="relative w-full lg:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Buscar em ${currentMeta.shortName}...`}
              className="w-full rounded-lg border border-[#222A3D] bg-[#0C0F16] py-2 pl-9 pr-8 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none focus:ring-1 focus:ring-amber-400/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 3. Subcategory Selector (Elements or Runeterra Regions) */}
        <div className="mt-5 border-t border-[#222A3D] pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-400">
              {activeGame === 'lol' ? 'Região de Runeterra' : 'Elemento'} · Clique para alternar
            </span>
            <span className="text-[11px] text-slate-500">
              Você pode pular categorias que não conhece
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeGame === 'genshin' &&
              GENSHIN_ELEMENTS.map((el) => {
                const isSelected = genshinElement === el;
                const theme = GENSHIN_ELEMENT_THEME[el];
                const picksCount =
                  escolhas.genshin[gender]?.[genshinRarity]?.[el]?.length ?? 0;
                const available = getGenshinDisplayCharacters(
                  gender,
                  genshinRarity,
                  el
                ).length;

                return (
                  <button
                    key={el}
                    type="button"
                    onClick={() => {
                      setGenshinElement(el);
                      setSearchQuery('');
                    }}
                    className={[
                      'inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-all duration-150',
                      isSelected
                        ? 'border-white/30 bg-[#1F273B] text-white'
                        : 'border-[#222A3D] bg-[#0C0F16] text-slate-300 hover:border-[#37435F] hover:text-white',
                    ].join(' ')}
                    style={
                      isSelected
                        ? { borderColor: `${theme.color}99` }
                        : undefined
                    }
                  >
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: theme.color }}
                      aria-hidden="true"
                    />
                    <span>{el}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        picksCount > 0 ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {picksCount}/{Math.min(3, available)}
                    </span>
                  </button>
                );
              })}

            {activeGame === 'endfield' &&
              ENDFIELD_ELEMENTS.map((el) => {
                const isSelected = endfieldElement === el;
                const theme = ENDFIELD_ELEMENT_THEME[el];
                const picksCount =
                  escolhas.endfield[gender]?.[endfieldRarity]?.[el]?.length ?? 0;
                const available = getEndfieldDisplayCharacters(
                  gender,
                  endfieldRarity,
                  el
                ).length;

                return (
                  <button
                    key={el}
                    type="button"
                    onClick={() => {
                      setEndfieldElement(el);
                      setSearchQuery('');
                    }}
                    className={[
                      'inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-all duration-150',
                      isSelected
                        ? 'border-white/30 bg-[#1F273B] text-white'
                        : 'border-[#222A3D] bg-[#0C0F16] text-slate-300 hover:border-[#37435F] hover:text-white',
                    ].join(' ')}
                    style={
                      isSelected
                        ? { borderColor: `${theme.color}99` }
                        : undefined
                    }
                  >
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: theme.color }}
                      aria-hidden="true"
                    />
                    <span>{el}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        picksCount > 0 ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {picksCount}/{Math.min(3, available)}
                    </span>
                  </button>
                );
              })}

            {activeGame === 'lol' &&
              LOL_REGIONS.map((region) => {
                const isSelected = lolRegion === region;
                const theme = LOL_REGION_THEME[region];
                const picksCount = escolhas.lol[gender]?.[region]?.length ?? 0;
                const available = getLoLDisplayCharacters(gender, region).length;

                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => {
                      setLolRegion(region);
                      setSearchQuery('');
                    }}
                    className={[
                      'inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition-all duration-150',
                      isSelected
                        ? 'border-white/30 bg-[#1F273B] text-white'
                        : 'border-[#222A3D] bg-[#0C0F16] text-slate-300 hover:border-[#37435F] hover:text-white',
                    ].join(' ')}
                    style={
                      isSelected
                        ? { borderColor: `${theme.color}99` }
                        : undefined
                    }
                  >
                    <span
                      className="h-2 w-2 rounded-sm"
                      style={{ backgroundColor: theme.color }}
                      aria-hidden="true"
                    />
                    <span>{region}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        picksCount > 0 ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {picksCount}/{Math.min(3, available)}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* 4. Active Subcategory Top 3 Strip */}
      <div className="mt-6 flex flex-col gap-4 border-b border-[#222A3D] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{currentMeta.name}</span>
            <span aria-hidden="true">·</span>
            <span>{gender}</span>
            {activeGame === 'genshin' && (
              <>
                <span aria-hidden="true">·</span>
                <span>{genshinRarity}</span>
              </>
            )}
            {activeGame === 'endfield' && (
              <>
                <span aria-hidden="true">·</span>
                <span>{endfieldRarity}</span>
              </>
            )}
          </div>
          <h2 className="mt-1 flex items-center gap-2.5 font-display text-2xl font-bold text-white">
            <span
              className="inline-block h-3 w-3 rounded-sm"
              style={{ backgroundColor: activeAccentColor }}
              aria-hidden="true"
            />
            {activeGame === 'genshin'
              ? `Top ${maxSelectable || 3} ${genshinElement}`
              : activeGame === 'endfield'
                ? `Top ${maxSelectable || 3} ${endfieldElement}`
                : `Top ${maxSelectable || 3} ${lolRegion}`}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {currentCharacters.length === 0
              ? 'Nenhum personagem cadastrado nesta combinação.'
              : currentCharacters.length < 3
                ? `Esta combinação possui apenas ${currentCharacters.length} ${currentCharacters.length === 1 ? 'personagem disponível' : 'personagens disponíveis'}. Selecione até ${currentCharacters.length}.`
                : 'Clique nos cards na ordem da sua preferência para definir 1º, 2º e 3º lugar.'}
          </p>
        </div>

        {/* Selected Top 3 Mini Podium */}
        <div className="flex flex-wrap items-center gap-2">
          {[0, 1, 2].map((slotIdx) => {
            if (slotIdx >= Math.max(1, maxSelectable)) return null;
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
                <span className="font-mono font-bold tabular-nums">{rankLabel}</span>
                <span className="max-w-[130px] truncate font-medium">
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
              title="Limpar escolhas desta categoria"
              className="inline-flex h-[38px] items-center gap-1.5 rounded-lg border border-[#222A3D] bg-[#131722] px-3 text-xs text-slate-400 transition-colors hover:border-slate-500 hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Limpar</span>
            </button>
          )}
        </div>
      </div>

      {/* 5. Character Grid */}
      {currentCharacters.length === 0 ? (
        <div className="my-8 rounded-xl border border-dashed border-[#222A3D] bg-[#11151F] px-6 py-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-200">
            Nenhum personagem disponível nesta combinação
          </p>
          <p className="mt-1.5 text-sm text-slate-400">
            Até o momento não há personagens desse gênero, raridade e elemento
            no elenco. Pule para a próxima categoria ao lado.
          </p>
          <button
            type="button"
            onClick={handleNextCategory}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-[#2D3852] bg-[#191F2E] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-white"
          >
            Próxima categoria
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : filteredCharacters.length === 0 ? (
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

      {/* 6. Bottom Category Navigation & Submit Callout */}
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
          <button
            type="button"
            onClick={handleNextCategory}
            className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2C364E] bg-[#131722] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#415072] hover:text-white sm:flex-none"
          >
            Pular / Próxima categoria
            <ChevronRight className="h-4 w-4" />
          </button>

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
