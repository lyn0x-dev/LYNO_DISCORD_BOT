/**
 * welcome-cards.cjs — مولّد بطاقات الترحيب (5 تصاميم) بدون أي اعتماد على ديسكورد.
 * شغّال مع أي بوت واتساب (Baileys / whatsapp-web.js / ...) وبيرجّع Buffer لصورة PNG.
 *
 * الاستخدام:
 *   const { createWelcomeCard } = require('./welcome-cards.cjs');
 *   const png = await createWelcomeCard({ username: 'Ahmed', avatar: urlOrBufferOrPath, groupName: 'My Group', memberCount: 120 });
 *
 * ESM:  import cards from './welcome-cards.cjs';  const { createWelcomeCard } = cards;
 */
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');

const ASSETS = join(__dirname, '..', '..', '..', 'assets');
const FONTS = join(ASSETS, 'fonts');
GlobalFonts.registerFromPath(join(FONTS, 'Poppins-Regular.woff'), 'Poppins');
GlobalFonts.registerFromPath(join(FONTS, 'Poppins-Bold.woff'), 'Poppins Bold');
GlobalFonts.registerFromPath(join(FONTS, 'NotoArabic-Regular.woff'), 'Noto Arabic');
GlobalFonts.registerFromPath(join(FONTS, 'NotoArabic-Bold.woff'), 'Noto Arabic Bold');

const REG = '"Poppins", "Noto Arabic", sans-serif';
const BOLD = '"Poppins Bold", "Noto Arabic Bold", sans-serif';
const W = 1100;
const H = 400;

const STYLES = ['classic', 'center', 'gradient', 'minimal', 'neon'];

/* ───────── أدوات مساعدة ───────── */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  while (text.length > 1 && ctx.measureText(text + '…').width > maxWidth) text = text.slice(0, -1);
  return text + '…';
}

/** يصغّر الخط لحد ما النص يناسب المساحة */
function fitFont(ctx, text, family, maxSize, minSize, maxWidth) {
  let size = maxSize;
  for (; size > minSize; size -= 2) {
    ctx.font = `${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  ctx.font = `${size}px ${family}`;
  return fitText(ctx, text, maxWidth);
}

function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex) || [];
  return [parseInt(m[1] ?? 'a7', 16), parseInt(m[2] ?? '8b', 16), parseInt(m[3] ?? 'fa', 16)];
}
const rgba = (hex, a) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};
function shade(hex, f) {
  const [r, g, b] = hexToRgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return `rgb(${r}, ${g}, ${b})`;
}

/** يحمّل أي مصدر (رابط / مسار / Buffer). لو فشل يرجّع null */
async function tryLoad(src) {
  if (!src) return null;
  try {
    return await loadImage(src);
  } catch {
    return null;
  }
}

/** الأفاتار — لو مفيش صورة (خصوصية/مفيش بروفايل) بيرسم دايرة بأول حرف من الاسم */
async function drawAvatar(ctx, o, cx, cy, r, { ring, ringWidth = 6, glow = 0, square = false }) {
  ctx.save();
  if (ring) {
    ctx.shadowColor = ring;
    ctx.shadowBlur = glow;
    ctx.strokeStyle = ring;
    ctx.lineWidth = ringWidth;
    if (square) roundRect(ctx, cx - r - 4, cy - r - 4, (r + 4) * 2, (r + 4) * 2, 40);
    else { ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); }
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  if (square) roundRect(ctx, cx - r, cy - r, r * 2, r * 2, 36);
  else { ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, Math.PI * 2); }
  ctx.clip();

  const img = o._avatarImg;
  if (img) {
    ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  } else {
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, shade(o._accent, 0.9));
    g.addColorStop(1, shade(o._accent, 0.4));
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    const initial = ([...String(o.username).replace(/[^\p{L}\p{N}]/gu, '')][0] || '?').toUpperCase();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(r * 1.05)}px ${BOLD}`;
    ctx.fillText(initial, cx, cy + 4);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();
}

function drawLogo(ctx, o, { x = null, y = null, h = 64, alpha = 1 } = {}) {
  const logo = o._logoImg;
  if (!logo) return;
  const w = (logo.width / logo.height) * h;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(logo, x ?? W - w - 34, y ?? H - h - 28, w, h);
  ctx.restore();
}

function dots(ctx, color, step = 28) {
  ctx.fillStyle = color;
  for (let x = step / 2; x < W; x += step) for (let y = step / 2; y < H; y += step) ctx.fillRect(x, y, 2, 2);
}

function frame(ctx, color = 'rgba(255,255,255,0.08)') {
  roundRect(ctx, 1, 1, W - 2, H - 2, 44);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
}

const lineText = (o) => `to ${o.groupName} • Member #${Number(o.memberCount || 0).toLocaleString('en-US')}`;
const memberTag = (o) => `Member #${Number(o.memberCount || 0).toLocaleString('en-US')}`;

/* ───────── التصاميم (كل واحد دالة لوحده) ───────── */

async function drawClassic(ctx, o, accent) {
  ctx.fillStyle = '#0a0a0f';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W, 0, 0, W, 0, 520);
  glow.addColorStop(0, rgba(accent, 0.28));
  glow.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  dots(ctx, 'rgba(255,255,255,0.045)');

  await drawAvatar(ctx, o, 180, 200, 112, { ring: accent, glow: 30 });

  const tx = 347;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f8f7ff';
  ctx.font = `78px ${BOLD}`;
  ctx.fillText('Welcome!', tx, 150);
  const wWidth = ctx.measureText('Welcome!').width;
  if (o._wave) ctx.drawImage(o._wave, tx + wWidth + 22, 78, 84, 84);

  ctx.fillStyle = accent;
  ctx.fillText(fitFont(ctx, o.username.toUpperCase(), BOLD, 50, 30, 680), tx, 232);

  ctx.fillStyle = '#9ca3af';
  ctx.font = `26px ${REG}`;
  ctx.fillText(fitText(ctx, lineText(o), 680), tx, 290);

  drawLogo(ctx, o);
  frame(ctx);
}

async function drawCenter(ctx, o, accent) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b0b12');
  bg.addColorStop(1, shade(accent, 0.28));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 90, 0, W / 2, 90, 380);
  glow.addColorStop(0, rgba(accent, 0.35));
  glow.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  dots(ctx, 'rgba(255,255,255,0.035)');

  await drawAvatar(ctx, o, W / 2, 112, 78, { ring: accent, glow: 28, ringWidth: 5 });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `24px ${REG}`;
  ctx.fillText('W E L C O M E', W / 2, 238);

  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 18;
  fitFont(ctx, o.username, BOLD, 64, 34, 900);
  ctx.fillText(fitText(ctx, o.username, 900), W / 2, 305);
  ctx.shadowBlur = 0;

  ctx.fillStyle = accent;
  roundRect(ctx, W / 2 - 40, 326, 80, 5, 3);
  ctx.fill();

  ctx.fillStyle = '#a1a1aa';
  ctx.font = `25px ${REG}`;
  ctx.fillText(fitText(ctx, lineText(o), 900), W / 2, 372);
  ctx.textAlign = 'left';

  drawLogo(ctx, o, { x: 34, y: 28, h: 52, alpha: 0.9 });
  frame(ctx);
}

async function drawGradient(ctx, o, accent) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, shade(accent, 1.0));
  bg.addColorStop(0.55, shade(accent, 0.55));
  bg.addColorStop(1, '#0f0720');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath(); ctx.arc(980, 60, 180, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath(); ctx.arc(1040, 330, 120, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(60, 380, 90, 0, Math.PI * 2); ctx.fill();

  roundRect(ctx, 36, 36, W - 72, H - 72, 34);
  ctx.fillStyle = 'rgba(10, 6, 24, 0.38)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  await drawAvatar(ctx, o, 200, 200, 96, { ring: '#ffffff', ringWidth: 6 });

  const tx = 340;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `28px ${REG}`;
  ctx.fillText('WELCOME TO THE FAMILY', tx, 140);

  ctx.fillStyle = '#ffffff';
  ctx.fillText(fitFont(ctx, o.username, BOLD, 76, 36, 680), tx, 224);

  const badge = memberTag(o);
  ctx.font = `24px ${BOLD}`;
  const bw = ctx.measureText(badge).width + 44;
  roundRect(ctx, tx, 252, bw, 48, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill();
  ctx.fillStyle = shade(accent, 0.55);
  ctx.fillText(badge, tx + 22, 285);

  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = `24px ${REG}`;
  ctx.fillText(fitText(ctx, o.groupName, 520), tx + bw + 20, 285);

  drawLogo(ctx, o, { y: 44, h: 54, alpha: 0.95 });
  frame(ctx, 'rgba(255,255,255,0.15)');
}

async function drawMinimal(ctx, o, accent) {
  ctx.fillStyle = '#f7f7fb';
  ctx.fillRect(0, 0, W, H);

  const bar = ctx.createLinearGradient(0, 0, 0, H);
  bar.addColorStop(0, accent);
  bar.addColorStop(1, shade(accent, 0.6));
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, 26, H);

  ctx.fillStyle = rgba(accent, 0.08);
  ctx.beginPath(); ctx.arc(W - 90, 60, 210, 0, Math.PI * 2); ctx.fill();

  await drawAvatar(ctx, o, 200, 200, 104, { ring: accent, ringWidth: 5, square: true });

  const tx = 372;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.font = `26px ${BOLD}`;
  ctx.fillText('WELCOME', tx, 134);

  ctx.fillStyle = '#16151f';
  ctx.fillText(fitFont(ctx, o.username, BOLD, 68, 34, 660), tx, 214);

  ctx.fillStyle = '#6b7280';
  ctx.font = `28px ${REG}`;
  ctx.fillText(fitText(ctx, `Glad to have you in ${o.groupName}`, 660), tx, 268);

  const tag = memberTag(o);
  ctx.font = `24px ${BOLD}`;
  const tw = ctx.measureText(tag).width + 40;
  ctx.fillStyle = rgba(accent, 0.14);
  roundRect(ctx, tx, 298, tw, 46, 23);
  ctx.fill();
  ctx.fillStyle = shade(accent, 0.7);
  ctx.fillText(tag, tx + 20, 330);

  drawLogo(ctx, o);
  roundRect(ctx, 1, 1, W - 2, H - 2, 44);
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

async function drawNeon(ctx, o, accent) {
  ctx.fillStyle = '#05050a';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = rgba(accent, 0.07);
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  const glow = ctx.createRadialGradient(180, 200, 0, 180, 200, 360);
  glow.addColorStop(0, rgba(accent, 0.22));
  glow.addColorStop(1, rgba(accent, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 24;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  roundRect(ctx, 22, 22, W - 44, H - 44, 30);
  ctx.stroke();
  ctx.restore();

  await drawAvatar(ctx, o, 190, 200, 104, { ring: accent, glow: 36, ringWidth: 6 });

  const tx = 340;
  ctx.textBaseline = 'alphabetic';
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.font = `84px ${BOLD}`;
  ctx.fillText('WELCOME', tx, 156);
  ctx.restore();

  ctx.fillStyle = accent;
  ctx.fillText(fitFont(ctx, `> ${o.username}`, BOLD, 50, 30, 700), tx, 236);

  ctx.fillStyle = '#9ca3af';
  ctx.font = `26px ${REG}`;
  ctx.fillText(fitText(ctx, lineText(o), 700), tx, 296);

  drawLogo(ctx, o, { h: 56, alpha: 0.9 });
}

const DRAWERS = {
  classic: drawClassic,
  center: drawCenter,
  gradient: drawGradient,
  minimal: drawMinimal,
  neon: drawNeon,
};

/* ───────── الدوال العامة ───────── */

/**
 * يرجّع اسم التصميم. لو style = 'rotate' (أو مش معروف) يبدّل تلقائيًا كل rotateEveryMinutes.
 * (التبديل محسوب من الوقت، فمش محتاج تخزّن أي حاجة)
 */
function pickStyle(style = 'rotate', rotateEveryMinutes = 60) {
  if (STYLES.includes(style)) return style;
  const every = Math.max(1, Number(rotateEveryMinutes) || 60) * 60_000;
  return STYLES[Math.floor(Date.now() / every) % STYLES.length];
}

/**
 * @typedef {Object} CardOptions
 * @property {string} username              اسم العضو (pushName أو رقمه)
 * @property {string|Buffer} [avatar]       رابط / مسار / Buffer لصورة البروفايل (اختياري، لو فشلت بيرسم أول حرف)
 * @property {string} groupName             اسم الجروب
 * @property {number} [memberCount]         عدد أعضاء الجروب
 * @property {string} [accent]              لون أساسي HEX مثل '#a78bfa'
 * @property {string|Buffer} [logo]         لوجو صغير (مسار أو Buffer) — اختياري
 * @property {'rotate'|'classic'|'center'|'gradient'|'minimal'|'neon'} [style='rotate']
 * @property {number} [rotateEveryMinutes=60]
 */

/** @param {CardOptions} opts  @returns {Promise<Buffer>} PNG */
async function createWelcomeCard(opts) {
  const accent = opts.accent || '#a78bfa';
  const style = pickStyle(opts.style, opts.rotateEveryMinutes);

  const o = {
    ...opts,
    username: String(opts.username ?? 'Member'),
    groupName: String(opts.groupName ?? 'Group'),
    _accent: accent,
    _avatarImg: await tryLoad(opts.avatar),
    _logoImg: await tryLoad(opts.logo),
    _wave: existsSync(join(ASSETS, 'emoji', 'wave.svg'))
      ? await tryLoad(readFileSync(join(ASSETS, 'emoji', 'wave.svg')))
      : null,
  };

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  ctx.save();
  roundRect(ctx, 0, 0, W, H, 44);
  ctx.clip();
  await DRAWERS[style](ctx, o, accent);
  ctx.restore();
  return canvas.toBuffer('image/png');
}

/** دوال جاهزة لكل تصميم لوحده */
const createClassicCard = (o) => createWelcomeCard({ ...o, style: 'classic' });
const createCenterCard = (o) => createWelcomeCard({ ...o, style: 'center' });
const createGradientCard = (o) => createWelcomeCard({ ...o, style: 'gradient' });
const createMinimalCard = (o) => createWelcomeCard({ ...o, style: 'minimal' });
const createNeonCard = (o) => createWelcomeCard({ ...o, style: 'neon' });

module.exports = {
  STYLES,
  pickStyle,
  createWelcomeCard,
  createClassicCard,
  createCenterCard,
  createGradientCard,
  createMinimalCard,
  createNeonCard,
};
