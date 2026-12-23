import type {
  EndfieldCharacter,
  EndfieldElement,
  Gender,
} from '../types/voting';

type SeedEntry = [
  name: string,
  gender: Gender,
  exactStars: 4 | 5 | 6,
  element: EndfieldElement,
  roleHint?: string,
];

const SEED: SeedEntry[] = [
  // ================= 6 ESTRELAS =================
  // Physical
  ['Endministrator (M)', 'Masculino', 6, 'Physical', 'Guard · Protagonista'],
  ['Endministrator (F)', 'Feminino', 6, 'Physical', 'Guard · Protagonista'],
  ['Pogranichnik', 'Masculino', 6, 'Physical', 'Vanguard'],
  ['Lifeng', 'Masculino', 6, 'Physical', 'Guard'],
  ['Rossi', 'Feminino', 6, 'Physical', 'Striker'],
  ['Mi Fu', 'Feminino', 6, 'Physical', 'Guard'],
  // Heat
  ['Laevatain', 'Feminino', 6, 'Heat', 'Striker'],
  ['Ember', 'Feminino', 6, 'Heat', 'Defender'],
  ['Camille', 'Masculino', 6, 'Heat', 'Striker'],
  // Electric
  ['Zhuang Fangyi', 'Feminino', 6, 'Electric', 'Caster'],
  ['Argent Flow', 'Masculino', 6, 'Electric', 'Guard'],
  ['Liino', 'Feminino', 6, 'Electric', 'Supporter'],
  // Cryo
  ['Last Rite', 'Feminino', 6, 'Cryo', 'Striker'],
  ['Yvonne', 'Feminino', 6, 'Cryo', 'Caster'],
  ['Tangtang', 'Feminino', 6, 'Cryo', 'Caster'],
  ['Si', 'Feminino', 6, 'Cryo', 'Supporter'],
  // Nature
  ['Ardelia', 'Feminino', 6, 'Nature', 'Supporter'],
  ['Gilberta', 'Feminino', 6, 'Nature', 'Supporter'],
  ['Arcane', 'Feminino', 6, 'Nature', 'Caster'],
  ['Kay', 'Feminino', 6, 'Nature', 'Supporter'],
  ['Typhoeus', 'Feminino', 6, 'Nature', 'Caster'],

  // ================= 5 ESTRELAS (Agrupados em 4 & 5★) =================
  // Physical
  ['Chen Qianyu', 'Feminino', 5, 'Physical', 'Guard'],
  ['Da Pan', 'Masculino', 5, 'Physical', 'Striker'],
  ['Mimino', 'Feminino', 5, 'Physical', 'Vanguard'],
  ['Purrchena', 'Feminino', 5, 'Physical', 'Striker'],
  // Heat
  ['Wulfgard', 'Masculino', 5, 'Heat', 'Caster'],
  // Electric
  ['Perlica', 'Feminino', 5, 'Electric', 'Caster'],
  ['Arclight', 'Feminino', 5, 'Electric', 'Vanguard'],
  ['Avywenna', 'Feminino', 5, 'Electric', 'Striker'],
  // Cryo
  ['Alesh', 'Masculino', 5, 'Cryo', 'Vanguard'],
  ['Snowshine', 'Feminino', 5, 'Cryo', 'Defender'],
  ['Xaihi', 'Feminino', 5, 'Cryo', 'Supporter'],

  // ================= 4 ESTRELAS (Agrupados em 4 & 5★) =================
  ['Catcher', 'Masculino', 4, 'Physical', 'Defender'],
  ['Akekuri', 'Feminino', 4, 'Heat', 'Vanguard'],
  ['Antal', 'Masculino', 4, 'Electric', 'Supporter'],
  ['Estella', 'Feminino', 4, 'Cryo', 'Guard'],
  ['Fluorite', 'Feminino', 4, 'Nature', 'Caster'],
];

export const ENDFIELD_CHARACTERS: EndfieldCharacter[] = SEED.map(
  ([name, gender, exactStars, element, roleHint]) => ({
    id: `endfield-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    gender,
    exactStars,
    rarity: exactStars === 6 ? '6 Estrelas' : '4 & 5 Estrelas',
    element,
    roleHint,
  })
);
