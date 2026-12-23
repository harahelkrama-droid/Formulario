import { useEffect, useState } from 'react';

// Base fallback patch for League of Legends Data Dragon (auto-refreshed live on mount)
let cachedLoLVersion = '16.24.1';
const lolListeners = new Set<(version: string) => void>();
let lolFetchStarted = false;

// Live icon map fetched from yatta.moe so brand-new 6.x / 7.x Genshin icons match exact internal IDs
const genshinLiveIconMap = new Map<string, string>();
const genshinListeners = new Set<() => void>();
let genshinFetchStarted = false;

// Verified internal Enka/HoYoverse avatar icon names for classic/special Genshin characters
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
  'skirk': 'Skirk',
  'dahlia': 'Dahlia',
  'ineffa': 'Ineffa',
  'mika': 'Mika',
  'aloy': 'Aloy',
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
  if (LOL_KEY_OVERRIDES[lower]) return LOL_KEY_OVERRIDES[lower];
  return name.replace(/[^a-zA-Z0-9]/g, '');
}

export function getLoLPortraitUrls(name: string, version: string = cachedLoLVersion): string[] {
  const key = getLoLChampionKey(name);
  return [
    `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${key}.png`,
    `https://cdn.communitydragon.org/latest/champion/${encodeURIComponent(key)}/square`,
  ];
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
  const slug = name
    .toLowerCase()
    .replace(/\(m\)/g, 'male')
    .replace(/\(f\)/g, 'female')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const dashSlug = slug.replace(/_/g, '-');
  return [
    `https://endfieldtools.dev/assets/images/characters/${slug}.webp`,
    `https://endfieldtools.dev/assets/images/characters/${dashSlug}.webp`,
    `https://endfieldtools.dev/assets/images/characters/icon/${slug}.webp`,
  ];
}

function startLoLVersionSync() {
  if (lolFetchStarted) return;
  lolFetchStarted = true;
  fetch('https://ddragon.leagueoflegends.com/api/versions.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((versions: unknown) => {
      if (Array.isArray(versions) && typeof versions[0] === 'string' && versions[0]) {
        cachedLoLVersion = versions[0];
        lolListeners.forEach((fn) => fn(cachedLoLVersion));
      }
    })
    .catch(() => {
      // Keep default version silently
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
