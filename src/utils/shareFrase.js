// Genera una imagen vertical (1080×1920, formato historia) con la frase y la
// comparte con la hoja nativa del celular. Si el navegador no permite
// compartir archivos, la descarga como PNG.

const W = 1080;
const H = 1920;

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Estrellas en posiciones fijas (no aleatorias) para que la imagen sea estable.
function drawStars(ctx) {
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const x = (i * 389 + 97) % W;
    const y = (i * 613 + 41) % (H * 0.62);
    const r = ((i * 7) % 3) + 1.5;
    ctx.globalAlpha = 0.25 + ((i * 13) % 10) / 20;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSun(ctx) {
  const g = ctx.createRadialGradient(W * 0.78, H * 0.16, 0, W * 0.78, H * 0.16, 360);
  g.addColorStop(0, 'rgba(255,214,170,0.95)');
  g.addColorStop(1, 'rgba(255,214,170,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export async function buildFraseImage(frase, moment) {
  if (document.fonts && document.fonts.load) {
    await Promise.all([
      document.fonts.load('500 80px "Playfair Display"'),
      document.fonts.load('italic 500 80px "Playfair Display"'),
      document.fonts.load('500 40px Poppins'),
    ]).catch(() => {});
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, W * 0.5, H);
  const [a, b, c] = moment.stops;
  bg.addColorStop(0, a);
  bg.addColorStop(0.5, b);
  bg.addColorStop(1, c);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (moment.key === 'noche') drawStars(ctx);
  else drawSun(ctx);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Etiqueta superior
  ctx.fillStyle = moment.text2;
  ctx.font = '500 36px Poppins, sans-serif';
  ctx.fillText(`${moment.emoji}  HOY IMPORTA · ${moment.label.toUpperCase()}`, W / 2, 330);

  // Comillas decorativas
  ctx.fillStyle = moment.accent;
  ctx.globalAlpha = 0.55;
  ctx.font = '500 240px "Playfair Display", serif';
  ctx.fillText('“', W / 2, 640);
  ctx.globalAlpha = 1;

  // Frase (tamaño adaptado al largo)
  let size = 92;
  let lines;
  do {
    ctx.font = `500 ${size}px "Playfair Display", serif`;
    lines = wrapLines(ctx, frase.quote, W - 200);
    size -= 4;
  } while (lines.length > 6 && size > 56);
  const lineH = (size + 4) * 1.3;
  const startY = H * 0.5 - ((lines.length - 1) * lineH) / 2 + 40;
  ctx.fillStyle = moment.text;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, startY + i * lineH));

  // Pregunta para reflexionar
  ctx.font = 'italic 500 40px "Playfair Display", serif';
  ctx.fillStyle = moment.text2;
  const refLines = wrapLines(ctx, frase.reflection, W - 260);
  const refY = startY + lines.length * lineH + 90;
  refLines.forEach((l, i) => ctx.fillText(l, W / 2, refY + i * 54));

  // Marca
  ctx.font = '600 44px Poppins, sans-serif';
  ctx.fillStyle = moment.text;
  ctx.fillText('Holí', W / 2, H - 230);
  ctx.font = '400 30px Poppins, sans-serif';
  ctx.fillStyle = moment.text2;
  ctx.fillText('tu momento de bienestar diario', W / 2, H - 180);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

// Devuelve 'shared' | 'downloaded' | 'cancelled'
export async function shareFrase(frase, moment) {
  const blob = await buildFraseImage(frase, moment);
  const file = new File([blob], `holi-frase-${frase.id}.png`, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `“${frase.quote}” — Holí` });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
