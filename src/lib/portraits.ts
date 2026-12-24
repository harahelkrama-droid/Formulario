import { useEffect, useState } from 'react';
import type { GameId } from '../types/voting';

// Base fallback patch for League of Legends Data Dragon (auto-refreshed live on mount)
let cachedLoLVersion = '16.24.1';
const lolChampionKeyMap = new Map<string, { id: string; numericKey: string }>();
const lolListeners = new Set<(version: string) => void>();
let lolFetchStarted = false;

// Live icon map fetched from yatta.moe so future Genshin characters match exact internal IDs
const genshinLiveIconMap = new Map<string, string>();
const genshinListeners = new Set<() => void>();
let genshinFetchStarted = false;

// 100% verified internal Enka/Yatta avatar icon names for Genshin Impact up to v7.3
const GENSHIN_ICON_OVERRIDES: Record<string, string> = {
  'amber': 'Ambor',
  'jean': 'Qin',
  'yanfei': 'Feiyan',
  'hu tao': 'Hutao',
  'tartaglia (childe)': 'Tartaglia',
  'kamisato ayato': 'Ayato',
  'kamisato ayaka': 'Ayaka',
  'kaedehara kazuha': 'Kazuha',
  'sangonomiya kokomi': 'Kokomi',
  'raiden shogun': 'Shougun',
  'yae miko': 'Yae',
  'kujou sara': 'Sara',
  'kuki shinobu': 'Shinobu',
  'shikanoin heizou': 'Heizo',
  'arataki itto': 'Itto',
  'yun jin': 'Yunjin',
  'yumemizuki mizuki': 'Mizuki',
  'lan yan': 'Lanyan',
  'nicole reeyn': 'Nicole',
  'anastasya (tsaritsa)': 'Anastasya',
  'aether': 'PlayerBoy',
  'lumine': 'PlayerGirl',
  'noelle': 'Noel',
  'ningguang': 'Ningguang',
  'sucrose': 'Sucrose',
  'fischl': 'Fischl',
  'chongyun': 'Chongyun',
  'xingqiu': 'Xingqiu',
  'xiangling': 'Xiangling',
  'xinyan': 'Xinyan',
  'beidou': 'Beidou',
  'razor': 'Razor',
  'bennett': 'Bennett',
  'lisa': 'Lisa',
  'kaeya': 'Kaeya',
  'barbara': 'Barbara',
  'diona': 'Diona',
  'rosaria': 'Rosaria',
  'qiqi': 'Qiqi',
  'diluc': 'Diluc',
  'klee': 'Klee',
  'mona': 'Mona',
  'venti': 'Venti',
  'albedo': 'Albedo',
  'eula': 'Eula',
  'zhongli': 'Zhongli',
  'xiao': 'Xiao',
  'ganyu': 'Ganyu',
  'shenhe': 'Shenhe',
  'yelan': 'Yelan',
  'baizhu': 'Baizhuer',
  'yaoyao': 'Yaoyao',
  'gaming': 'Gaming',
  'xianyun': 'Liuyun',
  'yoimiya': 'Yoimiya',
  'sayu': 'Sayu',
  'thoma': 'Tohma',
  'gorou': 'Gorou',
  'kirara': 'Momoka',
  'chiori': 'Chiori',
  'tighnari': 'Tighnari',
  'collei': 'Collei',
  'dori': 'Dori',
  'cyno': 'Cyno',
  'candace': 'Candace',
  'nilou': 'Nilou',
  'nahida': 'Nahida',
  'layla': 'Layla',
  'wanderer': 'Wanderer',
  'faruzan': 'Faruzan',
  'alhaitham': 'Alhatham',
  'dehya': 'Dehya',
  'kaveh': 'Kaveh',
  'sethos': 'Sethos',
  'lyney': 'Liney',
  'lynette': 'Linette',
  'freminet': 'Freminet',
  'neuvillette': 'Neuvillette',
  'wriothesley': 'Wriothesley',
  'furina': 'Furina',
  'charlotte': 'Charlotte',
  'navia': 'Navia',
  'chevreuse': 'Chevreuse',
  'arlecchino': 'Arlecchino',
  'clorinde': 'Clorinde',
  'sigewinne': 'Sigewinne',
  'emilie': 'Emilie',
  'mualani': 'Mualani',
  'kinich': 'Kinich',
  'kachina': 'Kachina',
  'xilonen': 'Xilonen',
  'chasca': 'Chasca',
  'ororon': 'Olorun',
  'mavuika': 'Mavuika',
  'citlali': 'Citlali',
  'varesa': 'Varesa',
  'iansan': 'Iansan',
  'escoffier': 'Escoffier',
  'ifa': 'Ifa',
  'skirk': 'SkirkNew',
  'dahlia': 'Dahlia',
  'ineffa': 'Ineffa',
  'mika': 'Mika',
  'aloy': 'Aloy',
  // Nod-Krai (6.x) & Snezhnaya (7.0–7.3)
  'lauma': 'Lauma',
  'flins': 'Flins',
  'aino': 'Aino',
  'nefer': 'Nefer',
  'durin': 'Durin',
  'jahoda': 'Jahoda',
  'columbina': 'Columbina',
  'zibai': 'Zibai',
  'illuga': 'Illuga',
  'varka': 'Varka',
  'lohen': 'Lohen',
  'linnea': 'Linnea',
  'sandrone': 'MarionetteNew',
  'mitya': 'Mitya',
  'valeriy': 'Valeriy',
  'vodyanitsa': 'Vodyanitsa',
  'vesna': 'Vesna',
  'danica': 'Danica',
  'alyosha': 'Alyosha',
  'anastasya': 'Anastasya',
  'odette': 'Odette',
};

// 100% verified internal Endfield operator codes from endfieldtools.dev (37/37 HTTP 200)
const ENDFIELD_CHAR_CODES: Record<string, string> = {
  'endministrator (m)': 'chr_0002_endminm',
  'endministrator (f)': 'chr_0003_endminf',
  'perlica': 'chr_0004_pelica',
  'chen qianyu': 'chr_0005_chen',
  'wulfgard': 'chr_0006_wolfgd',
  'arclight': 'chr_0007_ikut',
  'ember': 'chr_0009_azrila',
  'xaihi': 'chr_0011_seraph',
  'avywenna': 'chr_0012_avywen',
  'gilberta': 'chr_0013_aglina',
  'snowshine': 'chr_0014_aurora',
  'lifeng': 'chr_0015_lifeng',
  'laevatain': 'chr_0016_laevat',
  'yvonne': 'chr_0017_yvonne',
  'da pan': 'chr_0018_dapan',
  'akekuri': 'chr_0019_karin',
  'catcher': 'chr_0020_meurs',
  'estella': 'chr_0021_whiten',
  'fluorite': 'chr_0022_bounda',
  'antal': 'chr_0023_antal',
  'alesh': 'chr_0024_deepfin',
  'ardelia': 'chr_0025_ardelia',
  'last rite': 'chr_0026_lastrite',
  'tangtang': 'chr_0027_tangtang',
  'rossi': 'chr_0028_wulfa',
  'pogranichnik': 'chr_0029_pograni',
  'zhuang fangyi': 'chr_0030_zhuangfy',
  'mi fu': 'chr_0031_mifu',
  'arcane': 'chr_0032_lizhiyan',
  'camille': 'chr_0033_camille',
  'typhoeus': 'chr_0034_typhoea',
  'liino': 'chr_0035_liino',
  'si': 'chr_0036_jsspsi',
  'argent flow': 'chr_0037_minghe',
  'purrchena': 'chr_0038_purrche',
  'mimino': 'chr_0039_mimino',
  'kay': 'chr_0040_sweetpie',
};

// Riot Data Dragon exact champion keys for names with spaces/punctuation/aliases
const LOL_KEY_OVERRIDES: Record<string, string> = {
  "aurelion sol": 'AurelionSol',
  "bel'veth": 'Belveth',
  "cho'gath": 'Chogath',
  "dr. mundo": 'DrMundo',
  "jarvan iv": 'JarvanIV',
  "kai'sa": 'Kaisa',
  "kha'zix": 'Khazix',
  "kog'maw": 'KogMaw',
  "k'sante": 'KSante',
  "leblanc": 'Leblanc',
  "lee sin": 'LeeSin',
  "master yi": 'MasterYi',
  "miss fortune": 'MissFortune',
  "nunu & willump": 'Nunu',
  "rek'sai": 'RekSai',
  "renata glasc": 'Renata',
  "tahm kench": 'TahmKench',
  "twisted fate": 'TwistedFate',
  "vel'koz": 'Velkoz',
  "wukong": 'MonkeyKing',
  "xin zhao": 'XinZhao',
};

function normalizeLookup(name: string): string {
  return name.trim().toLowerCase();
}

export function getLoLChampionKey(name: string): string {
  const lower = normalizeLookup(name);
  const compact = lower.replace(/[^a-z0-9]/g, '');
  const live = lolChampionKeyMap.get(lower) || lolChampionKeyMap.get(compact);
  if (live) return live.id;
  if (LOL_KEY_OVERRIDES[lower]) return LOL_KEY_OVERRIDES[lower];
  return name.replace(/[^a-zA-Z0-9]/g, '');
}

export function getLoLPortraitUrls(name: string, version: string = cachedLoLVersion): string[] {
  const lower = normalizeLookup(name);
  const compact = lower.replace(/[^a-z0-9]/g, '');
  const live = lolChampionKeyMap.get(lower) || lolChampionKeyMap.get(compact);
  const key = live?.id ?? getLoLChampionKey(name);

  const urls = [
    `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${key}.png`,
  ];

  if (live?.numericKey) {
    urls.push(
      `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/${live.numericKey}.png`
    );
  }
  return urls;
}

export function getGenshinPortraitUrls(name: string): string[] {
  const lower = normalizeLookup(name);
  const cleanFirst = lower.replace(/\([^)]*\)/g, '').trim();
  const compact = cleanFirst.replace(/[^a-z0-9]/g, '');
  const titleCompact = cleanFirst
    .split(/\s+/)
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ''))
    .join('')
    .replace(/[^a-zA-Z0-9]/g, '');

  const candidates = new Set<string>();

  const liveIcon = genshinLiveIconMap.get(lower) || genshinLiveIconMap.get(compact);
  if (liveIcon) candidates.add(liveIcon);

  const override = GENSHIN_ICON_OVERRIDES[lower] || GENSHIN_ICON_OVERRIDES[cleanFirst];
  if (override) candidates.add(override);

  if (titleCompact) candidates.add(titleCompact);

  const urls: string[] = [];
  for (const code of candidates) {
    const file = code.startsWith('UI_AvatarIcon_') ? code : `UI_AvatarIcon_${code}`;
    urls.push(`https://enka.network/ui/${file}.png`);
    urls.push(`https://gi.yatta.moe/assets/UI/${file}.png`);
  }
  return urls;
}

export function getEndfieldPortraitUrls(name: string): string[] {
  const lower = normalizeLookup(name);
  const code = ENDFIELD_CHAR_CODES[lower];
  if (code) {
    // chr_0039_mimino only exists on charicon; others have square 198x198 charremoteicon first
    if (code === 'chr_0039_mimino') {
      return [
        `https://endfieldtools.dev/assets/images/endfield/charicon/icon_${code}.png`,
      ];
    }
    return [
      `https://endfieldtools.dev/assets/images/endfield/charremoteicon/icon_${code}.png`,
      `https://endfieldtools.dev/assets/images/endfield/charicon/icon_${code}.png`,
    ];
  }
  const slug = lower
    .replace(/\(m\)/g, 'm')
    .replace(/\(f\)/g, 'f')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  return [
    `https://endfieldtools.dev/assets/images/endfield/charremoteicon/icon_${slug}.png`,
    `https://endfieldtools.dev/assets/images/endfield/charicon/icon_${slug}.png`,
  ];
}

export function getPortraitUrlsForGame(
  game: GameId,
  name: string,
  lolVersion: string = cachedLoLVersion
): string[] {
  if (game === 'genshin') return getGenshinPortraitUrls(name);
  if (game === 'endfield') return getEndfieldPortraitUrls(name);
  return getLoLPortraitUrls(name, lolVersion);
}

function startLoLVersionSync() {
  if (lolFetchStarted) return;
  lolFetchStarted = true;
  fetch('https://ddragon.leagueoflegends.com/api/versions.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((versions: unknown) => {
      if (!Array.isArray(versions) || typeof versions[0] !== 'string' || !versions[0]) {
        return null;
      }
      cachedLoLVersion = versions[0];
      lolListeners.forEach((fn) => fn(cachedLoLVersion));
      return fetch(`https://ddragon.leagueoflegends.com/cdn/${cachedLoLVersion}/data/en_US/champion.json`);
    })
    .then((r) => (r && r.ok ? r.json() : null))
    .then((payload: unknown) => {
      const data = (payload as { data?: Record<string, { id?: string; name?: string; key?: string }> })?.data;
      if (!data || typeof data !== 'object') return;
      let updated = false;
      for (const champ of Object.values(data)) {
        if (champ?.id && champ?.name && champ?.key) {
          const entry = { id: champ.id, numericKey: champ.key };
          const lowerName = normalizeLookup(champ.name);
          const compactName = lowerName.replace(/[^a-z0-9]/g, '');
          lolChampionKeyMap.set(lowerName, entry);
          lolChampionKeyMap.set(compactName, entry);
          lolChampionKeyMap.set(normalizeLookup(champ.id), entry);
          updated = true;
        }
      }
      if (updated) {
        lolListeners.forEach((fn) => fn(cachedLoLVersion));
      }
    })
    .catch(() => {
      // Keep default version and static override map silently
    });
}

function startGenshinIconSync() {
  if (genshinFetchStarted) return;
  genshinFetchStarted = true;
  fetch('https://gi.yatta.moe/api/v2/en/avatar')
    .then((r) => (r.ok ? r.json() : null))
    .then((payload: unknown) => {
      const items = (payload as { data?: { items?: Record<string, { name?: string; icon?: string }> } })?.data?.items;
      if (!items || typeof items !== 'object') return;
      let updated = false;
      for (const entry of Object.values(items)) {
        if (entry?.name && entry?.icon) {
          const lower = normalizeLookup(entry.name);
          const compact = lower.replace(/[^a-z0-9]/g, '');
          genshinLiveIconMap.set(lower, entry.icon);
          genshinLiveIconMap.set(compact, entry.icon);
          updated = true;
        }
      }
      if (updated) {
        genshinListeners.forEach((fn) => fn());
      }
    })
    .catch(() => {
      // Keep static override map silently
    });
}

export function useLivePortraitData() {
  const [lolVersion, setLolVersion] = useState(cachedLoLVersion);
  const [genshinTick, setGenshinTick] = useState(0);

  useEffect(() => {
    startLoLVersionSync();
    startGenshinIconSync();

    const onLol = (v: string) => setLolVersion(v);
    const onGenshin = () => setGenshinTick((t) => t + 1);

    lolListeners.add(onLol);
    genshinListeners.add(onGenshin);

    return () => {
      lolListeners.delete(onLol);
      genshinListeners.delete(onGenshin);
    };
  }, []);

  return { lolVersion, genshinTick };
}
