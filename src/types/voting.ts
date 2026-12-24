export type GameId = 'genshin' | 'endfield' | 'lol';

export type Gender = 'Masculino' | 'Feminino';

export type GenshinRarity = '4 Estrelas' | '5 Estrelas';
export type GenshinElement =
  | 'Pyro'
  | 'Hydro'
  | 'Anemo'
  | 'Electro'
  | 'Dendro'
  | 'Cryo'
  | 'Geo';

export type EndfieldRarity = '4 & 5 Estrelas' | '6 Estrelas';
export type EndfieldElement =
  | 'Physical'
  | 'Heat'
  | 'Electric'
  | 'Cryo'
  | 'Nature';

export type LoLRegion =
  | 'Bandópolis'
  | 'Águas de Sentina'
  | 'Demacia'
  | 'Freljord'
  | 'Ionia'
  | 'Ixtal'
  | 'Noxus'
  | 'Piltover'
  | 'Ilhas das Sombras'
  | 'Shurima'
  | 'Targon'
  | 'O Vazio'
  | 'Zaun'
  | 'Runeterra (Sem região)';

export interface GenshinCharacter {
  id: string;
  name: string;
  gender: Gender;
  rarity: GenshinRarity;
  element: GenshinElement;
  roleHint?: string;
}

export interface EndfieldCharacter {
  id: string;
  name: string;
  gender: Gender;
  rarity: EndfieldRarity;
  exactStars: 4 | 5 | 6;
  element: EndfieldElement;
  roleHint?: string;
}

export interface LoLChampion {
  id: string;
  name: string;
  gender: Gender;
  region: LoLRegion;
  roleHint?: string;
}

export interface DisplayCharacter {
  id: string;
  name: string;
  gender: Gender;
  categoryLabel: string;
  rarityLabel?: string;
  color: string;
  bgFrom: string;
  bgTo: string;
  roleHint?: string;
  imageUrls?: string[];
}

export interface VotoEscolhas {
  genshin: Record<Gender, Record<GenshinRarity, Record<GenshinElement, string[]>>>;
  endfield: Record<Gender, Record<EndfieldRarity, Record<EndfieldElement, string[]>>>;
  lol: Record<Gender, Record<LoLRegion, string[]>>;
}

export interface VotoRecord {
  id?: string | number;
  created_at?: string;
  usuario_nome: string | null;
  escolhas: VotoEscolhas;
}

export const DEADLINE_ISO = '2027-01-02T23:59:59-03:00';
export const DEADLINE_TIMESTAMP = new Date(DEADLINE_ISO).getTime();

export const GENDERS: Gender[] = ['Masculino', 'Feminino'];
export const GENSHIN_RARITIES: GenshinRarity[] = ['5 Estrelas', '4 Estrelas'];
export const GENSHIN_ELEMENTS: GenshinElement[] = [
  'Pyro',
  'Hydro',
  'Anemo',
  'Electro',
  'Dendro',
  'Cryo',
  'Geo',
];

export const ENDFIELD_RARITIES: EndfieldRarity[] = ['6 Estrelas', '4 & 5 Estrelas'];
export const ENDFIELD_ELEMENTS: EndfieldElement[] = [
  'Physical',
  'Heat',
  'Electric',
  'Cryo',
  'Nature',
];

export const LOL_REGIONS: LoLRegion[] = [
  'Bandópolis',
  'Águas de Sentina',
  'Demacia',
  'Freljord',
  'Ionia',
  'Ixtal',
  'Noxus',
  'Piltover',
  'Ilhas das Sombras',
  'Shurima',
  'Targon',
  'O Vazio',
  'Zaun',
  'Runeterra (Sem região)',
];

export const GENSHIN_ELEMENT_THEME: Record<
  GenshinElement,
  { color: string; bgFrom: string; bgTo: string; label: string }
> = {
  Pyro: { color: '#F97316', bgFrom: '#431407', bgTo: '#1C0D0A', label: 'Pyro' },
  Hydro: { color: '#38BDF8', bgFrom: '#082F49', bgTo: '#0A1624', label: 'Hydro' },
  Anemo: { color: '#2DD4BF', bgFrom: '#042F2E', bgTo: '#091A1C', label: 'Anemo' },
  Electro: { color: '#A78BFA', bgFrom: '#2E1065', bgTo: '#150D26', label: 'Electro' },
  Dendro: { color: '#84CC16', bgFrom: '#1A2E05', bgTo: '#0E170A', label: 'Dendro' },
  Cryo: { color: '#67E8F9', bgFrom: '#083344', bgTo: '#0A1822', label: 'Cryo' },
  Geo: { color: '#FBBF24', bgFrom: '#451A03', bgTo: '#1B1208', label: 'Geo' },
};

export const ENDFIELD_ELEMENT_THEME: Record<
  EndfieldElement,
  { color: string; bgFrom: string; bgTo: string; label: string }
> = {
  Physical: { color: '#CBD5E1', bgFrom: '#1E293B', bgTo: '#0F1522', label: 'Physical' },
  Heat: { color: '#FB7185', bgFrom: '#4C0519', bgTo: '#1C0B12', label: 'Heat' },
  Electric: { color: '#FACC15', bgFrom: '#422006', bgTo: '#19120A', label: 'Electric' },
  Cryo: { color: '#38BDF8', bgFrom: '#0C4A6E', bgTo: '#0A1624', label: 'Cryo' },
  Nature: { color: '#34D399', bgFrom: '#064E3B', bgTo: '#091B17', label: 'Nature' },
};

export const LOL_REGION_THEME: Record<
  LoLRegion,
  { color: string; bgFrom: string; bgTo: string }
> = {
  'Bandópolis': { color: '#F472B6', bgFrom: '#4A1030', bgTo: '#1A0C16' },
  'Águas de Sentina': { color: '#FB923C', bgFrom: '#431908', bgTo: '#190E09' },
  'Demacia': { color: '#EAB308', bgFrom: '#3B2F06', bgTo: '#16140B' },
  'Freljord': { color: '#7DD3FC', bgFrom: '#0C3550', bgTo: '#0A1520' },
  'Ionia': { color: '#C084FC', bgFrom: '#321450', bgTo: '#140C1F' },
  'Ixtal': { color: '#4ADE80', bgFrom: '#0A3B1E', bgTo: '#0A1811' },
  'Noxus': { color: '#F87171', bgFrom: '#450A0A', bgTo: '#1B0B0D' },
  'Piltover': { color: '#F59E0B', bgFrom: '#3F2305', bgTo: '#181109' },
  'Ilhas das Sombras': { color: '#2DD4BF', bgFrom: '#08332E', bgTo: '#091716' },
  'Shurima': { color: '#FCD34D', bgFrom: '#402804', bgTo: '#191309' },
  'Targon': { color: '#818CF8', bgFrom: '#1E1B4B', bgTo: '#0E0F21' },
  'O Vazio': { color: '#E879F9', bgFrom: '#4A044E', bgTo: '#1A091E' },
  'Zaun': { color: '#A3E635', bgFrom: '#233606', bgTo: '#101809' },
  'Runeterra (Sem região)': { color: '#94A3B8', bgFrom: '#1E293B', bgTo: '#0F1522' },
};

export function createEmptyEscolhas(): VotoEscolhas {
  const genshin = {} as VotoEscolhas['genshin'];
  for (const gender of GENDERS) {
    genshin[gender] = {} as Record<GenshinRarity, Record<GenshinElement, string[]>>;
    for (const rarity of GENSHIN_RARITIES) {
      genshin[gender][rarity] = {} as Record<GenshinElement, string[]>;
      for (const el of GENSHIN_ELEMENTS) {
        genshin[gender][rarity][el] = [];
      }
    }
  }

  const endfield = {} as VotoEscolhas['endfield'];
  for (const gender of GENDERS) {
    endfield[gender] = {} as Record<EndfieldRarity, Record<EndfieldElement, string[]>>;
    for (const rarity of ENDFIELD_RARITIES) {
      endfield[gender][rarity] = {} as Record<EndfieldElement, string[]>;
      for (const el of ENDFIELD_ELEMENTS) {
        endfield[gender][rarity][el] = [];
      }
    }
  }

  const lol = {} as VotoEscolhas['lol'];
  for (const gender of GENDERS) {
    lol[gender] = {} as Record<LoLRegion, string[]>;
    for (const region of LOL_REGIONS) {
      lol[gender][region] = [];
    }
  }

  return { genshin, endfield, lol };
}
