import { GAME_META, HERO_BANNER, getInitials } from '../data';
import {
  getEndfieldPortraitUrls,
  getGenshinPortraitUrls,
  getLoLPortraitUrls,
} from './portraits';

export interface ExportProgress {
  phase: 'loading' | 'recording' | 'done';
  percent: number;
  message: string;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 30;
const TOTAL_SECONDS = 28;

type CaptionPart = { text: string; color?: string };
const CAPTIONS: Array<{ from: number; to: number; parts: CaptionPart[] }> = [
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
    to: 28.05,
    parts: [
      { text: 'CLICA NO LINK ' },
      { text: 'AGORA', color: '#FBBF24' },
      { text: ' e vota no ' },
      { text: '1º LUGAR!', color: '#34D399' },
    ],
  },
];

function pickSupportedMimeType(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function loadImageWithCors(urls: string[]): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    let index = 0;
    const tryNext = () => {
      if (index >= urls.length) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      const timer = window.setTimeout(() => {
        index++;
        tryNext();
      }, 6500);
      img.onload = () => {
        window.clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        index++;
        tryNext();
      };
      img.src = urls[index];
    };
    tryNext();
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  alignTop = false
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = alignTop ? 0 : (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  name: string,
  x: number,
  y: number,
  size: number,
  bgFrom: string,
  bgTo: string,
  radius = 16
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.clip();

  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, bgFrom);
  grad.addColorStop(1, bgTo);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, size, size);

  if (img) {
    drawImageCover(ctx, img, x, y, size, size, true);
  } else {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 ${Math.round(size * 0.34)}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(name), x + size / 2, y + size / 2 + 1);
  }
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, radius);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function wrapRichText(
  ctx: CanvasRenderingContext2D,
  parts: CaptionPart[],
  maxWidth: number
): Array<Array<{ text: string; color: string; width: number }>> {
  const words: Array<{ text: string; color: string }> = [];
  for (const part of parts) {
    const color = part.color ?? '#FFFFFF';
    const tokens = part.text.split(/(\s+)/);
    for (const token of tokens) {
      if (token.length === 0) continue;
      words.push({ text: token, color });
    }
  }

  const lines: Array<Array<{ text: string; color: string; width: number }>> = [];
  let currentLine: Array<{ text: string; color: string; width: number }> = [];
  let currentWidth = 0;

  for (const w of words) {
    const width = ctx.measureText(w.text).width;
    const isSpace = /^\s+$/.test(w.text);
    if (isSpace && currentLine.length === 0) continue;

    if (!isSpace && currentWidth + width > maxWidth && currentLine.length > 0) {
      // Trim trailing space
      while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [];
      currentWidth = 0;
    }

    currentLine.push({ text: w.text, color: w.color, width });
    currentWidth += width;
  }

  if (currentLine.length > 0) {
    while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
      currentLine.pop();
    }
    if (currentLine.length > 0) lines.push(currentLine);
  }
  return lines;
}

function drawCaption(ctx: CanvasRenderingContext2D, time: number) {
  const cue = CAPTIONS.find((c) => time >= c.from && time < c.to) ?? CAPTIONS[CAPTIONS.length - 1];
  ctx.save();
  ctx.font = '800 38px "Outfit", system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const maxTextWidth = WIDTH - 120;
  const lines = wrapRichText(ctx, cue.parts, maxTextWidth);
  const lineHeight = 50;
  const padX = 30;
  const padY = 22;
  const boxH = lines.length * lineHeight + padY * 2;
  const maxLineW = Math.max(
    ...lines.map((line) => line.reduce((sum, seg) => sum + seg.width, 0)),
    220
  );
  const boxW = Math.min(WIDTH - 64, maxLineW + padX * 2);
  const boxX = (WIDTH - boxW) / 2;
  const boxY = HEIGHT - 72 - boxH;

  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  lines.forEach((line, li) => {
    const lineW = line.reduce((sum, seg) => sum + seg.width, 0);
    let drawX = (WIDTH - lineW) / 2;
    const drawY = boxY + padY + li * lineHeight + lineHeight / 2;
    for (const seg of line) {
      ctx.fillStyle = seg.color;
      ctx.fillText(seg.text, drawX, drawY);
      drawX += seg.width;
    }
  });
  ctx.restore();
}

function drawCardList(
  ctx: CanvasRenderingContext2D,
  items: Array<{
    name: string;
    sub: string;
    img: HTMLImageElement | null;
    bgFrom: string;
    bgTo: string;
    rank?: 1 | 2 | 3;
    excluded?: boolean;
  }>,
  startY: number
) {
  const cardX = 48;
  const cardW = WIDTH - 96;
  const cardH = 104;
  const gap = 16;

  items.forEach((item, idx) => {
    const y = startY + idx * (cardH + gap);
    ctx.save();

    if (item.excluded) {
      ctx.globalAlpha = 0.65;
    }

    drawRoundedRect(ctx, cardX, y, cardW, cardH, 22);
    ctx.fillStyle =
      item.rank === 1 ? '#1B2233' : item.rank ? '#191F2E' : '#131722';
    ctx.fill();

    ctx.strokeStyle =
      item.rank === 1
        ? '#FBBF24'
        : item.rank === 2
          ? '#CBD5E1'
          : item.rank === 3
            ? '#F97316'
            : item.excluded
              ? 'rgba(244,63,94,0.45)'
              : '#222A3D';
    ctx.lineWidth = item.rank === 1 ? 4 : 2.5;
    ctx.stroke();

    drawAvatar(ctx, item.img, item.name, cardX + 18, y + 16, 72, item.bgFrom, item.bgTo, 14);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.name, cardX + 110, y + 40);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(item.sub, cardX + 110, y + 71);

    if (item.rank) {
      const badgeW = 76;
      const badgeH = 52;
      const bx = cardX + cardW - badgeW - 22;
      const by = y + (cardH - badgeH) / 2;
      drawRoundedRect(ctx, bx, by, badgeW, badgeH, 14);
      ctx.fillStyle =
        item.rank === 1 ? '#FBBF24' : item.rank === 2 ? '#E2E8F0' : '#F97316';
      ctx.fill();

      ctx.fillStyle = '#090B10';
      ctx.font = '800 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${item.rank}º`, bx + badgeW / 2, by + badgeH / 2 + 1);
    } else if (item.excluded) {
      const badgeW = 92;
      const badgeH = 38;
      const bx = cardX + cardW - badgeW - 22;
      const by = y + (cardH - badgeH) / 2;
      drawRoundedRect(ctx, bx, by, badgeW, badgeH, 10);
      ctx.fillStyle = 'rgba(244,63,94,0.18)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244,63,94,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FDA4AF';
      ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FORA', bx + badgeW / 2, by + badgeH / 2 + 1);
    }

    ctx.restore();
  });
}

function scheduleSfxOnDestination(
  ctx: AudioContext,
  dest: MediaStreamAudioDestinationNode
) {
  const start = ctx.currentTime + 0.05;

  const impact = (offset: number) => {
    const t = start + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.34);
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(gain).connect(dest);
    osc.start(t);
    osc.stop(t + 0.4);
  };

  const click = (offset: number, pitch: number) => {
    const t = start + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.45, t + 0.05);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain).connect(dest);
    osc.start(t);
    osc.stop(t + 0.09);
  };

  const whoosh = (offset: number) => {
    const t = start + offset;
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(2200, t + 0.16);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    noise.connect(filter).connect(gain).connect(dest);
    noise.start(t);
  };

  const riser = (offset: number) => {
    const t = start + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.45);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.09, t + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(filter).connect(gain).connect(dest);
    osc.start(t);
    osc.stop(t + 0.5);
  };

  impact(0.05);
  whoosh(3.2);
  click(4.0, 640);
  click(5.0, 760);
  click(6.0, 920);
  impact(6.8);
  whoosh(8.6);
  whoosh(11.2);
  click(12.0, 680);
  click(13.0, 820);
  click(13.9, 980);
  whoosh(15.0);
  click(15.8, 660);
  click(16.8, 800);
  click(17.8, 960);
  impact(18.4);
  whoosh(19.6);
  riser(23.6);
  click(26.2, 1080);
}

export async function renderPromoVideo(
  lolVersion: string,
  onProgress: (p: ExportProgress) => void,
  signal?: AbortSignal
): Promise<ExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Seu navegador não suporta exportação direta de vídeo.');
  }

  onProgress({
    phase: 'loading',
    percent: 4,
    message: 'Carregando fotos dos personagens...',
  });

  const portraitEntries: Array<[string, string[]]> = [
    ['hero', [HERO_BANNER]],
    ['b-genshin', [GAME_META.genshin.banner]],
    ['b-endfield', [GAME_META.endfield.banner]],
    ['b-lol', [GAME_META.lol.banner]],
    ['Dehya', getGenshinPortraitUrls('Dehya')],
    ['Klee', getGenshinPortraitUrls('Klee')],
    ['Yoimiya', getGenshinPortraitUrls('Yoimiya')],
    ['Arlecchino', getGenshinPortraitUrls('Arlecchino')],
    ['Hu Tao', getGenshinPortraitUrls('Hu Tao')],
    ['Mavuika', getGenshinPortraitUrls('Mavuika')],
    ['Diluc', getGenshinPortraitUrls('Diluc')],
    ['Lyney', getGenshinPortraitUrls('Lyney')],
    ['Durin', getGenshinPortraitUrls('Durin')],
    ['Si', getEndfieldPortraitUrls('Si')],
    ['Tangtang', getEndfieldPortraitUrls('Tangtang')],
    ['Last Rite', getEndfieldPortraitUrls('Last Rite')],
    ['Yvonne', getEndfieldPortraitUrls('Yvonne')],
    ['Karma', getLoLPortraitUrls('Karma', lolVersion)],
    ['Lillia', getLoLPortraitUrls('Lillia', lolVersion)],
    ['Syndra', getLoLPortraitUrls('Syndra', lolVersion)],
    ['Ahri', getLoLPortraitUrls('Ahri', lolVersion)],
    ['Akali', getLoLPortraitUrls('Akali', lolVersion)],
    ['Irelia', getLoLPortraitUrls('Irelia', lolVersion)],
  ];

  const imgMap = new Map<string, HTMLImageElement | null>();
  let loadedCount = 0;
  await Promise.all(
    portraitEntries.map(async ([key, urls]) => {
      const img = await loadImageWithCors(urls);
      imgMap.set(key, img);
      loadedCount++;
      onProgress({
        phase: 'loading',
        percent: Math.round(4 + (loadedCount / portraitEntries.length) * 14),
        message: 'Carregando fotos dos personagens...',
      });
    })
  );

  if (signal?.aborted) throw new Error('Exportação cancelada.');

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível inicializar o canvas de vídeo.');

  // Combine video stream + synthesized Web Audio SFX track
  const videoStream = canvas.captureStream(FPS);
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  let audioCtx: AudioContext | null = null;
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  if (AC) {
    try {
      audioCtx = new AC();
      if (audioCtx.state === 'suspended') await audioCtx.resume().catch(() => {});
      const dest = audioCtx.createMediaStreamDestination();
      scheduleSfxOnDestination(audioCtx, dest);
      tracks.push(...dest.stream.getAudioTracks());
    } catch {
      // Proceed video-only if AudioContext is restricted
    }
  }

  const combinedStream = new MediaStream(tracks);
  const { mimeType, ext } = pickSupportedMimeType();
  const recorder = new MediaRecorder(
    combinedStream,
    mimeType
      ? { mimeType, videoBitsPerSecond: 4_500_000 }
      : { videoBitsPerSecond: 4_500_000 }
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const drawFrame = (t: number) => {
    ctx.fillStyle = '#090B10';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Scene 0: Shock Hook (0 - 3.2s)
    if (t < 3.2) {
      const hero = imgMap.get('hero');
      if (hero) {
        const zoom = 1 + (t / 3.2) * 0.08;
        ctx.save();
        ctx.translate(WIDTH / 2, HEIGHT / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-WIDTH / 2, -HEIGHT / 2);
        ctx.globalAlpha = 0.5;
        drawImageCover(ctx, hero, 0, 0, WIDTH, HEIGHT);
        ctx.restore();
      }
      const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      grad.addColorStop(0, 'rgba(9,11,16,0.88)');
      grad.addColorStop(0.5, 'rgba(9,11,16,0.52)');
      grad.addColorStop(1, '#090B10');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      drawRoundedRect(ctx, 180, 118, 360, 44, 10);
      ctx.fillStyle = 'rgba(251,191,36,0.2)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(251,191,36,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FCD34D';
      ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VOTAÇÃO DA COMUNIDADE 2026', WIDTH / 2, 140);

      ctx.font = '800 62px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('O TOP 3', WIDTH / 2, 240);
      ctx.fillStyle = '#FBBF24';
      ctx.fillText('DEFINITIVO', WIDTH / 2, 308);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('JÁ FOI DECIDIDO!', WIDTH / 2, 376);

      const banners: Array<[string, string, string]> = [
        ['b-genshin', 'Genshin Impact', '28 categorias'],
        ['b-endfield', 'Arknights: Endfield', '20 categorias'],
        ['b-lol', 'League of Legends', '28 categorias'],
      ];
      banners.forEach(([key, name, sub], i) => {
        const y = 690 + i * 112;
        ctx.save();
        drawRoundedRect(ctx, 56, y, WIDTH - 112, 92, 20);
        ctx.clip();
        ctx.fillStyle = '#131722';
        ctx.fillRect(56, y, WIDTH - 112, 92);
        const bImg = imgMap.get(key);
        if (bImg) {
          ctx.globalAlpha = 0.34;
          drawImageCover(ctx, bImg, 56, y, WIDTH - 112, 92);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        drawRoundedRect(ctx, 56, y, WIDTH - 112, 92, 20);
        ctx.strokeStyle = 'rgba(251,191,36,0.45)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 28px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(name, 88, y + 48);

        ctx.fillStyle = '#FCD34D';
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(sub, WIDTH - 88, y + 48);
      });
    }
    // Scene 1: Genshin Polemic Picks (3.2 - 8.6s)
    else if (t < 8.6) {
      ctx.fillStyle = '#FCD34D';
      ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('FLUXO GUIADO · ELEMENTO 1 DE 7', 50, 96);

      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'right';
      ctx.fillText('Genshin Impact', WIDTH - 50, 96);

      ctx.fillStyle = '#F97316';
      drawRoundedRect(ctx, 50, 128, 22, 22, 6);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 42px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Top 3 Pyro · 5★ Fem', 88, 146);

      ctx.strokeStyle = '#222A3D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(48, 178);
      ctx.lineTo(WIDTH - 48, 178);
      ctx.stroke();

      drawCardList(
        ctx,
        [
          { name: 'Dehya', sub: 'Pyro · 5★', img: imgMap.get('Dehya') ?? null, bgFrom: '#7C2D12', bgTo: '#1C1917', rank: t >= 4.0 ? 1 : undefined },
          { name: 'Klee', sub: 'Pyro · 5★', img: imgMap.get('Klee') ?? null, bgFrom: '#7C2D12', bgTo: '#1C1917', rank: t >= 5.0 ? 2 : undefined },
          { name: 'Yoimiya', sub: 'Pyro · 5★', img: imgMap.get('Yoimiya') ?? null, bgFrom: '#7C2D12', bgTo: '#1C1917', rank: t >= 6.0 ? 3 : undefined },
          { name: 'Arlecchino', sub: 'Pyro · 5★', img: imgMap.get('Arlecchino') ?? null, bgFrom: '#7C2D12', bgTo: '#1C1917', excluded: t >= 6.6 },
          { name: 'Hu Tao', sub: 'Pyro · 5★', img: imgMap.get('Hu Tao') ?? null, bgFrom: '#7C2D12', bgTo: '#1C1917', excluded: t >= 6.6 },
          { name: 'Mavuika', sub: 'Pyro · 5★', img: imgMap.get('Mavuika') ?? null, bgFrom: '#7C2D12', bgTo: '#1C1917', excluded: t >= 6.6 },
        ],
        220
      );
    }
    // Scene 2: Locked Flow + Transition Toast (8.6 - 11.2s)
    else if (t < 11.2) {
      drawRoundedRect(ctx, 50, 320, WIDTH - 100, 260, 26);
      ctx.fillStyle = '#131722';
      ctx.fill();
      ctx.strokeStyle = '#222A3D';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Fluxo guiado travado por elemento', 86, 376);

      const els = ['Pyro', 'Hydro', 'Anemo', 'Electro', 'Dendro', 'Cryo', 'Geo'];
      els.forEach((el, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const ex = 84 + col * 142;
        const ey = 418 + row * 68;
        drawRoundedRect(ctx, ex, ey, 128, 50, 12);
        ctx.fillStyle = i === 0 ? 'rgba(251,191,36,0.18)' : '#0C0F16';
        ctx.fill();
        ctx.strokeStyle = i === 0 ? '#FBBF24' : '#1E2638';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = i === 0 ? '#FFFFFF' : '#64748B';
        ctx.font = '700 22px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(el, ex + 64, ey + 27);
      });

      drawRoundedRect(ctx, 50, 640, WIDTH - 100, 156, 26);
      ctx.fillStyle = '#161D2C';
      ctx.fill();
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 38px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        t < 9.9 ? 'Agora vêm os 4 Estrelas!' : 'Agora é a vez de Feminino!',
        WIDTH / 2,
        704
      );
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Avançando automaticamente...', WIDTH / 2, 750);
    }
    // Scene 3: Arknights: Endfield (11.2 - 15.0s)
    else if (t < 15.0) {
      ctx.fillStyle = '#7DD3FC';
      ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('FLUXO GUIADO · ELEMENTO 4 DE 5', 50, 96);

      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'right';
      ctx.fillText('Arknights: Endfield', WIDTH - 50, 96);

      ctx.fillStyle = '#67E8F9';
      drawRoundedRect(ctx, 50, 128, 22, 22, 6);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 42px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Top 3 Cryo · 6★ Fem', 88, 146);

      drawCardList(
        ctx,
        [
          { name: 'Si', sub: 'Cryo · 6★', img: imgMap.get('Si') ?? null, bgFrom: '#164E63', bgTo: '#0F172A', rank: t >= 12.0 ? 1 : undefined },
          { name: 'Tangtang', sub: 'Cryo · 6★', img: imgMap.get('Tangtang') ?? null, bgFrom: '#164E63', bgTo: '#0F172A', rank: t >= 13.0 ? 2 : undefined },
          { name: 'Last Rite', sub: 'Cryo · 6★', img: imgMap.get('Last Rite') ?? null, bgFrom: '#164E63', bgTo: '#0F172A', rank: t >= 13.9 ? 3 : undefined },
          { name: 'Yvonne', sub: 'Cryo · 6★', img: imgMap.get('Yvonne') ?? null, bgFrom: '#164E63', bgTo: '#0F172A', excluded: t >= 14.0 },
        ],
        280
      );
    }
    // Scene 4: League of Legends (15.0 - 19.6s)
    else if (t < 19.6) {
      ctx.fillStyle = '#A5B4FC';
      ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('REGIÃO: IONIA', 50, 96);

      ctx.fillStyle = '#94A3B8';
      ctx.textAlign = 'right';
      ctx.fillText('League of Legends', WIDTH - 50, 96);

      ctx.fillStyle = '#F472B6';
      drawRoundedRect(ctx, 50, 128, 22, 22, 6);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 42px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Top 3 Ionia · Feminino', 88, 146);

      drawCardList(
        ctx,
        [
          { name: 'Karma', sub: 'Ionia', img: imgMap.get('Karma') ?? null, bgFrom: '#831843', bgTo: '#0F172A', rank: t >= 15.8 ? 1 : undefined },
          { name: 'Lillia', sub: 'Ionia', img: imgMap.get('Lillia') ?? null, bgFrom: '#831843', bgTo: '#0F172A', rank: t >= 16.8 ? 2 : undefined },
          { name: 'Syndra', sub: 'Ionia', img: imgMap.get('Syndra') ?? null, bgFrom: '#831843', bgTo: '#0F172A', rank: t >= 17.8 ? 3 : undefined },
          { name: 'Ahri', sub: 'Ionia', img: imgMap.get('Ahri') ?? null, bgFrom: '#831843', bgTo: '#0F172A', excluded: t >= 18.2 },
          { name: 'Akali', sub: 'Ionia', img: imgMap.get('Akali') ?? null, bgFrom: '#831843', bgTo: '#0F172A', excluded: t >= 18.2 },
          { name: 'Irelia', sub: 'Ionia', img: imgMap.get('Irelia') ?? null, bgFrom: '#831843', bgTo: '#0F172A', excluded: t >= 18.2 },
        ],
        220
      );
    }
    // Scene 5: Split Podium Preview (19.6 - 23.6s)
    else if (t < 23.6) {
      ctx.fillStyle = '#FCD34D';
      ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RANKING PARCIAL · PYRO 5★', WIDTH / 2, 130);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 46px "Outfit", system-ui, sans-serif';
      ctx.fillText('2 Categorias Separadas', WIDTH / 2, 186);

      const groups = [
        {
          title: 'FEMININO · TOP 3',
          y: 256,
          rows: [
            { name: 'Dehya', pts: 18 },
            { name: 'Klee', pts: 13 },
            { name: 'Yoimiya', pts: 9 },
          ],
        },
        {
          title: 'MASCULINO · TOP 3',
          y: 620,
          rows: [
            { name: 'Diluc', pts: 15 },
            { name: 'Lyney', pts: 11 },
            { name: 'Durin', pts: 8 },
          ],
        },
      ];

      for (const grp of groups) {
        drawRoundedRect(ctx, 50, grp.y, WIDTH - 100, 326, 24);
        ctx.fillStyle = '#131722';
        ctx.fill();
        ctx.strokeStyle = '#222A3D';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '800 22px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(grp.title, 82, grp.y + 44);

        grp.rows.forEach((r, idx) => {
          const ry = grp.y + 72 + idx * 78;
          drawRoundedRect(ctx, 76, ry, WIDTH - 152, 66, 14);
          ctx.fillStyle = '#0C0F16';
          ctx.fill();

          drawRoundedRect(ctx, 90, ry + 12, 46, 42, 10);
          ctx.fillStyle =
            idx === 0 ? '#FBBF24' : idx === 1 ? '#E2E8F0' : '#F97316';
          ctx.fill();

          ctx.fillStyle = '#090B10';
          ctx.font = '800 20px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${idx + 1}º`, 113, ry + 34);

          drawAvatar(ctx, imgMap.get(r.name) ?? null, r.name, 150, ry + 8, 50, '#7C2D12', '#1C1917', 10);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 25px "Outfit", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(r.name, 218, ry + 34);

          ctx.fillStyle = '#FCD34D';
          ctx.font = '700 22px "JetBrains Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(`${r.pts} pts`, WIDTH - 96, ry + 34);
        });
      }
    }
    // Scene 6: CTA & Urgency (23.6 - 28.0s)
    else {
      const hero = imgMap.get('hero');
      if (hero) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        drawImageCover(ctx, hero, 0, 0, WIDTH, HEIGHT);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(9,11,16,0.78)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#FB7185';
      ctx.font = '800 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ENCERRA EM 02/01 ÀS 23:59', WIDTH / 2, 340);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 58px "Outfit", system-ui, sans-serif';
      ctx.fillText('SALVE O SEU', WIDTH / 2, 438);
      ctx.fillStyle = '#FBBF24';
      ctx.fillText('FAVORITO AGORA!', WIDTH / 2, 504);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('(LINK NA BIO / COMENTÁRIOS)', WIDTH / 2, 566);

      const press = t >= 26.2 && t < 26.5 ? 0.94 : 1.04;
      ctx.save();
      ctx.translate(WIDTH / 2, 706);
      ctx.scale(press, press);
      drawRoundedRect(ctx, -210, -48, 420, 96, 22);
      ctx.fillStyle = '#FBBF24';
      ctx.fill();

      ctx.fillStyle = '#090B10';
      ctx.font = '800 34px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Revisar e Enviar  ➤', 0, 2);
      ctx.restore();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Comenta quem merece o 1º lugar!', WIDTH / 2, 830);
    }

    // Dynamic TikTok/Reels centered captions
    drawCaption(ctx, t);

    // Top amber timeline progress bar
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 0, WIDTH, 8);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(0, 0, WIDTH * Math.min(1, t / TOTAL_SECONDS), 8);
  };

  return new Promise<ExportResult>((resolve, reject) => {
    const startWall = performance.now();
    let rafId = 0;

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      tracks.forEach((tr) => tr.stop());
      if (audioCtx) void audioCtx.close().catch(() => {});
    };

    const onAbort = () => {
      if (recorder.state !== 'inactive') recorder.stop();
      cleanup();
      reject(new Error('Exportação cancelada.'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => {
      cleanup();
      reject(new Error('Erro durante a gravação do vídeo.'));
    };

    recorder.onstop = () => {
      signal?.removeEventListener('abort', onAbort);
      cleanup();
      if (signal?.aborted) return;
      const finalMime = mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: finalMime });
      onProgress({
        phase: 'done',
        percent: 100,
        message: 'Vídeo pronto! Iniciando download...',
      });
      resolve({
        blob,
        filename: `top3-comunidade-9x16.${ext}`,
        mimeType: finalMime,
      });
    };

    drawFrame(0);
    recorder.start(250);

    const loop = () => {
      if (signal?.aborted) return;
      const elapsed = (performance.now() - startWall) / 1000;
      const clamped = Math.min(TOTAL_SECONDS, elapsed);
      drawFrame(clamped);

      onProgress({
        phase: 'recording',
        percent: Math.round(18 + (clamped / TOTAL_SECONDS) * 80),
        message: `Gerando vídeo... ${Math.round(clamped)}s / ${TOTAL_SECONDS}s`,
      });

      if (elapsed >= TOTAL_SECONDS) {
        if (recorder.state !== 'inactive') recorder.stop();
        return;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  });
}
