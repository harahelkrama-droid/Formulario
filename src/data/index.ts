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
  type DisplayCharacter,
  type EndfieldElement,
  type EndfieldRarity,
  type GameId,
  type Gender,
  type GenshinElement,
  type GenshinRarity,
  type LoLRegion,
  type VotoEscolhas,
  type VotoRecord,
} from '../types/voting';
import { ENDFIELD_CHARACTERS } from './endfield';
import { GENSHIN_CHARACTERS } from './genshin';
import { LOL_CHAMPIONS } from './lol';
import {
  getEndfieldPortraitUrls,
  getGenshinPortraitUrls,
  getLoLPortraitUrls,
} from '../lib/portraits';

import heroBannerImg from '../assets/images/hero_arena_banner_1798062456390.jpg';
import genshinBannerImg from '../assets/images/game_genshin_banner_1798062457472.jpg';
import endfieldBannerImg from '../assets/images/game_endfield_banner_1798062457810.jpg';
import lolBannerImg from '../assets/images/game_lol_banner_1798062458284.jpg';

export const GAME_META: Record<
  GameId,
  {
    id: GameId;
    name: string;
    shortName: string;
    subtitle: string;
    banner: string;
    accentColor: string;
    categoryCountLabel: string;
  }
> = {
  genshin: {
    id: 'genshin',
    name: 'Genshin Impact',
    shortName: 'Genshin',
    subtitle: '7 Elementos · 4★ e 5★ · Masculino e Feminino',
    banner: genshinBannerImg,
    accentColor: '#F59E0B',
    categoryCountLabel: '28 categorias',
  },
  endfield: {
    id: 'endfield',
    name: 'Arknights: Endfield',
    shortName: 'Endfield',
    subtitle: '5 Elementos · 6★ e 4/5★ · Masculino e Feminino',
    banner: endfieldBannerImg,
    accentColor: '#38BDF8',
    categoryCountLabel: '20 categorias',
  },
  lol: {
    id: 'lol',
    name: 'League of Legends',
    shortName: 'LoL',
    subtitle: '14 Regiões de Runeterra · Masculino e Feminino',
    banner: lolBannerImg,
    accentColor: '#818CF8',
    categoryCountLabel: '28 categorias',
  },
};

export const HERO_BANNER = heroBannerImg;

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/\([^)]*\)/g, '')
    .replace(/['’]/g, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getGenshinDisplayCharacters(
  gender: Gender,
  rarity: GenshinRarity,
  element: GenshinElement
): DisplayCharacter[] {
  const theme = GENSHIN_ELEMENT_THEME[element];
  return GENSHIN_CHARACTERS.filter(
    (c) => c.gender === gender && c.rarity === rarity && c.element === element
  ).map((c) => ({
    id: c.id,
    name: c.name,
    gender: c.gender,
    categoryLabel: element,
    rarityLabel: rarity === '5 Estrelas' ? '5★' : '4★',
    color: theme.color,
    bgFrom: theme.bgFrom,
    bgTo: theme.bgTo,
    imageUrls: getGenshinPortraitUrls(c.name),
  }));
}

export function getEndfieldDisplayCharacters(
  gender: Gender,
  rarity: EndfieldRarity,
  element: EndfieldElement
): DisplayCharacter[] {
  const theme = ENDFIELD_ELEMENT_THEME[element];
  return ENDFIELD_CHARACTERS.filter(
    (c) => c.gender === gender && c.rarity === rarity && c.element === element
  ).map((c) => ({
    id: c.id,
    name: c.name,
    gender: c.gender,
    categoryLabel: element,
    rarityLabel: `${c.exactStars}★`,
    color: theme.color,
    bgFrom: theme.bgFrom,
    bgTo: theme.bgTo,
    roleHint: c.roleHint,
    imageUrls: getEndfieldPortraitUrls(c.name),
  }));
}

export function getLoLDisplayCharacters(
  gender: Gender,
  region: LoLRegion,
  lolVersion?: string
): DisplayCharacter[] {
  const theme = LOL_REGION_THEME[region];
  return LOL_CHAMPIONS.filter(
    (c) => c.gender === gender && c.region === region
  ).map((c) => ({
    id: c.id,
    name: c.name,
    gender: c.gender,
    categoryLabel: region,
    color: theme.color,
    bgFrom: theme.bgFrom,
    bgTo: theme.bgTo,
    imageUrls: getLoLPortraitUrls(c.name, lolVersion),
  }));
}

export function countVotesInGame(escolhas: VotoEscolhas | undefined, game: GameId): number {
  if (!escolhas) return 0;
  let total = 0;

  if (game === 'genshin' && escolhas.genshin) {
    for (const gender of GENDERS) {
      for (const rarity of GENSHIN_RARITIES) {
        for (const el of GENSHIN_ELEMENTS) {
          total += escolhas.genshin[gender]?.[rarity]?.[el]?.length ?? 0;
        }
      }
    }
  } else if (game === 'endfield' && escolhas.endfield) {
    for (const gender of GENDERS) {
      for (const rarity of ENDFIELD_RARITIES) {
        for (const el of ENDFIELD_ELEMENTS) {
          total += escolhas.endfield[gender]?.[rarity]?.[el]?.length ?? 0;
        }
      }
    }
  } else if (game === 'lol' && escolhas.lol) {
    for (const gender of GENDERS) {
      for (const region of LOL_REGIONS) {
        total += escolhas.lol[gender]?.[region]?.length ?? 0;
      }
    }
  }

  return total;
}

export function countCompletedCategories(escolhas: VotoEscolhas, game: GameId): number {
  let completed = 0;

  if (game === 'genshin') {
    for (const gender of GENDERS) {
      for (const rarity of GENSHIN_RARITIES) {
        for (const el of GENSHIN_ELEMENTS) {
          if ((escolhas.genshin[gender]?.[rarity]?.[el]?.length ?? 0) > 0) completed++;
        }
      }
    }
  } else if (game === 'endfield') {
    for (const gender of GENDERS) {
      for (const rarity of ENDFIELD_RARITIES) {
        for (const el of ENDFIELD_ELEMENTS) {
          if ((escolhas.endfield[gender]?.[rarity]?.[el]?.length ?? 0) > 0) completed++;
        }
      }
    }
  } else {
    for (const gender of GENDERS) {
      for (const region of LOL_REGIONS) {
        if ((escolhas.lol[gender]?.[region]?.length ?? 0) > 0) completed++;
      }
    }
  }

  return completed;
}

export function countTotalVotes(escolhas: VotoEscolhas | undefined): number {
  return (
    countVotesInGame(escolhas, 'genshin') +
    countVotesInGame(escolhas, 'endfield') +
    countVotesInGame(escolhas, 'lol')
  );
}

export interface FlattenedPick {
  game: GameId;
  gameLabel: string;
  gender: Gender;
  rarity?: string;
  group: string;
  picks: string[];
  color: string;
}

export function flattenEscolhas(escolhas: VotoEscolhas | undefined): FlattenedPick[] {
  if (!escolhas) return [];
  const items: FlattenedPick[] = [];

  if (escolhas.genshin) {
    for (const gender of GENDERS) {
      for (const rarity of GENSHIN_RARITIES) {
        for (const el of GENSHIN_ELEMENTS) {
          const picks = escolhas.genshin[gender]?.[rarity]?.[el] ?? [];
          if (picks.length > 0) {
            items.push({
              game: 'genshin',
              gameLabel: 'Genshin Impact',
              gender,
              rarity,
              group: el,
              picks,
              color: GENSHIN_ELEMENT_THEME[el].color,
            });
          }
        }
      }
    }
  }

  if (escolhas.endfield) {
    for (const gender of GENDERS) {
      for (const rarity of ENDFIELD_RARITIES) {
        for (const el of ENDFIELD_ELEMENTS) {
          const picks = escolhas.endfield[gender]?.[rarity]?.[el] ?? [];
          if (picks.length > 0) {
            items.push({
              game: 'endfield',
              gameLabel: 'Arknights: Endfield',
              gender,
              rarity,
              group: el,
              picks,
              color: ENDFIELD_ELEMENT_THEME[el].color,
            });
          }
        }
      }
    }
  }

  if (escolhas.lol) {
    for (const gender of GENDERS) {
      for (const region of LOL_REGIONS) {
        const picks = escolhas.lol[gender]?.[region] ?? [];
        if (picks.length > 0) {
          items.push({
            game: 'lol',
            gameLabel: 'League of Legends',
            gender,
            group: region,
            picks,
            color: LOL_REGION_THEME[region].color,
          });
        }
      }
    }
  }

  return items;
}

export interface RankedCharacter {
  name: string;
  points: number;
  top1: number;
  top2: number;
  top3: number;
  totalMentions: number;
  group: string;
  gender: Gender;
  rarity?: string;
}

export function computeRanking(
  records: VotoRecord[],
  filters: {
    game: GameId;
    gender: Gender | 'Todos';
    rarity: string | 'Todas';
    group: string | 'Todos';
  }
): RankedCharacter[] {
  const map = new Map<string, RankedCharacter>();

  const addPick = (
    name: string,
    rankIndex: number,
    gender: Gender,
    group: string,
    rarity?: string
  ) => {
    const pts = rankIndex === 0 ? 3 : rankIndex === 1 ? 2 : 1;
    const key = `${name}::${gender}::${rarity ?? ''}::${group}`;
    const existing = map.get(key) ?? {
      name,
      points: 0,
      top1: 0,
      top2: 0,
      top3: 0,
      totalMentions: 0,
      group,
      gender,
      rarity,
    };
    existing.points += pts;
    existing.totalMentions += 1;
    if (rankIndex === 0) existing.top1 += 1;
    else if (rankIndex === 1) existing.top2 += 1;
    else if (rankIndex === 2) existing.top3 += 1;
    map.set(key, existing);
  };

  for (const record of records) {
    const escolhas = record.escolhas;
    if (!escolhas) continue;

    if (filters.game === 'genshin' && escolhas.genshin) {
      const genders = filters.gender === 'Todos' ? GENDERS : [filters.gender];
      const rarities =
        filters.rarity === 'Todas'
          ? GENSHIN_RARITIES
          : [filters.rarity as GenshinRarity];
      const elements =
        filters.group === 'Todos'
          ? GENSHIN_ELEMENTS
          : [filters.group as GenshinElement];

      for (const g of genders) {
        for (const r of rarities) {
          for (const el of elements) {
            const picks = escolhas.genshin[g]?.[r]?.[el] ?? [];
            picks.slice(0, 3).forEach((name, idx) => addPick(name, idx, g, el, r));
          }
        }
      }
    } else if (filters.game === 'endfield' && escolhas.endfield) {
      const genders = filters.gender === 'Todos' ? GENDERS : [filters.gender];
      const rarities =
        filters.rarity === 'Todas'
          ? ENDFIELD_RARITIES
          : [filters.rarity as EndfieldRarity];
      const elements =
        filters.group === 'Todos'
          ? ENDFIELD_ELEMENTS
          : [filters.group as EndfieldElement];

      for (const g of genders) {
        for (const r of rarities) {
          for (const el of elements) {
            const picks = escolhas.endfield[g]?.[r]?.[el] ?? [];
            picks.slice(0, 3).forEach((name, idx) => addPick(name, idx, g, el, r));
          }
        }
      }
    } else if (filters.game === 'lol' && escolhas.lol) {
      const genders = filters.gender === 'Todos' ? GENDERS : [filters.gender];
      const regions =
        filters.group === 'Todos'
          ? LOL_REGIONS
          : [filters.group as LoLRegion];

      for (const g of genders) {
        for (const reg of regions) {
          const picks = escolhas.lol[g]?.[reg] ?? [];
          picks.slice(0, 3).forEach((name, idx) => addPick(name, idx, g, reg));
        }
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.top1 !== a.top1) return b.top1 - a.top1;
    if (b.top2 !== a.top2) return b.top2 - a.top2;
    return a.name.localeCompare(b.name, 'pt-BR');
  });
}

export { GENSHIN_CHARACTERS, ENDFIELD_CHARACTERS, LOL_CHAMPIONS };
