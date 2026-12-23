import type { GenshinCharacter, GenshinElement, GenshinRarity, Gender } from '../types/voting';

type SeedEntry = [name: string, gender: Gender, rarity: GenshinRarity, element: GenshinElement];

// Elenco completo até a versão 7.3 (Mondstadt → Liyue → Inazuma → Sumeru → Fontaine → Natlan → Nod-Krai → Snezhnaya 7.0–7.3)
const SEED: SeedEntry[] = [
  // ================= PYRO =================
  // 5★ Masculino
  ['Diluc', 'Masculino', '5 Estrelas', 'Pyro'],
  ['Lyney', 'Masculino', '5 Estrelas', 'Pyro'],
  ['Durin', 'Masculino', '5 Estrelas', 'Pyro'],
  // 5★ Feminino
  ['Klee', 'Feminino', '5 Estrelas', 'Pyro'],
  ['Hu Tao', 'Feminino', '5 Estrelas', 'Pyro'],
  ['Yoimiya', 'Feminino', '5 Estrelas', 'Pyro'],
  ['Dehya', 'Feminino', '5 Estrelas', 'Pyro'],
  ['Arlecchino', 'Feminino', '5 Estrelas', 'Pyro'],
  ['Mavuika', 'Feminino', '5 Estrelas', 'Pyro'],
  ['Nicole Reeyn', 'Feminino', '5 Estrelas', 'Pyro'],
  // 4★ Masculino
  ['Bennett', 'Masculino', '4 Estrelas', 'Pyro'],
  ['Thoma', 'Masculino', '4 Estrelas', 'Pyro'],
  ['Gaming', 'Masculino', '4 Estrelas', 'Pyro'],
  // 4★ Feminino
  ['Amber', 'Feminino', '4 Estrelas', 'Pyro'],
  ['Xiangling', 'Feminino', '4 Estrelas', 'Pyro'],
  ['Xinyan', 'Feminino', '4 Estrelas', 'Pyro'],
  ['Yanfei', 'Feminino', '4 Estrelas', 'Pyro'],
  ['Chevreuse', 'Feminino', '4 Estrelas', 'Pyro'],

  // ================= HYDRO =================
  // 5★ Masculino
  ['Tartaglia (Childe)', 'Masculino', '5 Estrelas', 'Hydro'],
  ['Kamisato Ayato', 'Masculino', '5 Estrelas', 'Hydro'],
  ['Neuvillette', 'Masculino', '5 Estrelas', 'Hydro'],
  // 5★ Feminino
  ['Mona', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Sangonomiya Kokomi', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Yelan', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Nilou', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Furina', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Sigewinne', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Mualani', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Columbina', 'Feminino', '5 Estrelas', 'Hydro'],
  ['Vodyanitsa', 'Feminino', '5 Estrelas', 'Hydro'], // v7.1
  // 4★ Masculino
  ['Xingqiu', 'Masculino', '4 Estrelas', 'Hydro'],
  ['Dahlia', 'Masculino', '4 Estrelas', 'Hydro'],
  // 4★ Feminino
  ['Barbara', 'Feminino', '4 Estrelas', 'Hydro'],
  ['Candace', 'Feminino', '4 Estrelas', 'Hydro'],
  ['Aino', 'Feminino', '4 Estrelas', 'Hydro'],

  // ================= ANEMO =================
  // 5★ Masculino
  ['Aether', 'Masculino', '5 Estrelas', 'Anemo'],
  ['Venti', 'Masculino', '5 Estrelas', 'Anemo'],
  ['Xiao', 'Masculino', '5 Estrelas', 'Anemo'],
  ['Kaedehara Kazuha', 'Masculino', '5 Estrelas', 'Anemo'],
  ['Wanderer', 'Masculino', '5 Estrelas', 'Anemo'],
  ['Varka', 'Masculino', '5 Estrelas', 'Anemo'],
  // 5★ Feminino
  ['Lumine', 'Feminino', '5 Estrelas', 'Anemo'],
  ['Jean', 'Feminino', '5 Estrelas', 'Anemo'],
  ['Xianyun', 'Feminino', '5 Estrelas', 'Anemo'],
  ['Chasca', 'Feminino', '5 Estrelas', 'Anemo'],
  ['Yumemizuki Mizuki', 'Feminino', '5 Estrelas', 'Anemo'],
  ['Vesna', 'Feminino', '5 Estrelas', 'Anemo'], // v7.1
  // 4★ Masculino
  ['Shikanoin Heizou', 'Masculino', '4 Estrelas', 'Anemo'],
  ['Ifa', 'Masculino', '4 Estrelas', 'Anemo'],
  // 4★ Feminino
  ['Sucrose', 'Feminino', '4 Estrelas', 'Anemo'],
  ['Sayu', 'Feminino', '4 Estrelas', 'Anemo'],
  ['Faruzan', 'Feminino', '4 Estrelas', 'Anemo'],
  ['Lynette', 'Feminino', '4 Estrelas', 'Anemo'],
  ['Lan Yan', 'Feminino', '4 Estrelas', 'Anemo'],
  ['Jahoda', 'Feminino', '4 Estrelas', 'Anemo'],

  // ================= ELECTRO =================
  // 5★ Masculino
  ['Cyno', 'Masculino', '5 Estrelas', 'Electro'],
  ['Flins', 'Masculino', '5 Estrelas', 'Electro'],
  ['Mitya', 'Masculino', '5 Estrelas', 'Electro'], // v7.2
  // 5★ Feminino
  ['Keqing', 'Feminino', '5 Estrelas', 'Electro'],
  ['Raiden Shogun', 'Feminino', '5 Estrelas', 'Electro'],
  ['Yae Miko', 'Feminino', '5 Estrelas', 'Electro'],
  ['Clorinde', 'Feminino', '5 Estrelas', 'Electro'],
  ['Varesa', 'Feminino', '5 Estrelas', 'Electro'],
  ['Ineffa', 'Feminino', '5 Estrelas', 'Electro'],
  ['Danica', 'Feminino', '5 Estrelas', 'Electro'], // v7.3
  // 4★ Masculino
  ['Razor', 'Masculino', '4 Estrelas', 'Electro'],
  ['Sethos', 'Masculino', '4 Estrelas', 'Electro'],
  ['Ororon', 'Masculino', '4 Estrelas', 'Electro'],
  ['Alyosha', 'Masculino', '4 Estrelas', 'Electro'], // v7.0
  ['Valeriy', 'Masculino', '4 Estrelas', 'Electro'], // v7.2
  // 4★ Feminino
  ['Lisa', 'Feminino', '4 Estrelas', 'Electro'],
  ['Fischl', 'Feminino', '4 Estrelas', 'Electro'],
  ['Beidou', 'Feminino', '4 Estrelas', 'Electro'],
  ['Kujou Sara', 'Feminino', '4 Estrelas', 'Electro'],
  ['Kuki Shinobu', 'Feminino', '4 Estrelas', 'Electro'],
  ['Dori', 'Feminino', '4 Estrelas', 'Electro'],
  ['Iansan', 'Feminino', '4 Estrelas', 'Electro'],

  // ================= DENDRO =================
  // 5★ Masculino
  ['Tighnari', 'Masculino', '5 Estrelas', 'Dendro'],
  ['Alhaitham', 'Masculino', '5 Estrelas', 'Dendro'],
  ['Baizhu', 'Masculino', '5 Estrelas', 'Dendro'],
  ['Kinich', 'Masculino', '5 Estrelas', 'Dendro'],
  // 5★ Feminino
  ['Nahida', 'Feminino', '5 Estrelas', 'Dendro'],
  ['Emilie', 'Feminino', '5 Estrelas', 'Dendro'],
  ['Lauma', 'Feminino', '5 Estrelas', 'Dendro'],
  ['Nefer', 'Feminino', '5 Estrelas', 'Dendro'],
  // 4★ Masculino
  ['Kaveh', 'Masculino', '4 Estrelas', 'Dendro'],
  // 4★ Feminino
  ['Collei', 'Feminino', '4 Estrelas', 'Dendro'],
  ['Yaoyao', 'Feminino', '4 Estrelas', 'Dendro'],
  ['Kirara', 'Feminino', '4 Estrelas', 'Dendro'],

  // ================= CRYO =================
  // 5★ Masculino
  ['Wriothesley', 'Masculino', '5 Estrelas', 'Cryo'],
  ['Lohen', 'Masculino', '5 Estrelas', 'Cryo'],
  // 5★ Feminino
  ['Qiqi', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Ganyu', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Eula', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Kamisato Ayaka', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Aloy', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Shenhe', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Citlali', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Escoffier', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Skirk', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Sandrone', 'Feminino', '5 Estrelas', 'Cryo'],
  ['Odette', 'Feminino', '5 Estrelas', 'Cryo'], // v7.0
  ['Anastasya (Tsaritsa)', 'Feminino', '5 Estrelas', 'Cryo'], // v7.3
  // 4★ Masculino
  ['Kaeya', 'Masculino', '4 Estrelas', 'Cryo'],
  ['Chongyun', 'Masculino', '4 Estrelas', 'Cryo'],
  ['Mika', 'Masculino', '4 Estrelas', 'Cryo'],
  ['Freminet', 'Masculino', '4 Estrelas', 'Cryo'],
  // 4★ Feminino
  ['Diona', 'Feminino', '4 Estrelas', 'Cryo'],
  ['Rosaria', 'Feminino', '4 Estrelas', 'Cryo'],
  ['Layla', 'Feminino', '4 Estrelas', 'Cryo'],
  ['Charlotte', 'Feminino', '4 Estrelas', 'Cryo'],

  // ================= GEO =================
  // 5★ Masculino
  ['Zhongli', 'Masculino', '5 Estrelas', 'Geo'],
  ['Albedo', 'Masculino', '5 Estrelas', 'Geo'],
  ['Arataki Itto', 'Masculino', '5 Estrelas', 'Geo'],
  // 5★ Feminino
  ['Navia', 'Feminino', '5 Estrelas', 'Geo'],
  ['Chiori', 'Feminino', '5 Estrelas', 'Geo'],
  ['Xilonen', 'Feminino', '5 Estrelas', 'Geo'],
  ['Zibai', 'Feminino', '5 Estrelas', 'Geo'],
  ['Linnea', 'Feminino', '5 Estrelas', 'Geo'],
  // 4★ Masculino
  ['Gorou', 'Masculino', '4 Estrelas', 'Geo'],
  ['Illuga', 'Masculino', '4 Estrelas', 'Geo'],
  // 4★ Feminino
  ['Noelle', 'Feminino', '4 Estrelas', 'Geo'],
  ['Ningguang', 'Feminino', '4 Estrelas', 'Geo'],
  ['Yun Jin', 'Feminino', '4 Estrelas', 'Geo'],
  ['Kachina', 'Feminino', '4 Estrelas', 'Geo'],
];

export const GENSHIN_CHARACTERS: GenshinCharacter[] = SEED.map(
  ([name, gender, rarity, element]) => ({
    id: `genshin-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    gender,
    rarity,
    element,
  })
);
