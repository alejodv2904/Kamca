// Genera las versiones nítidas del logotipo a partir de la imagen original.
// Uso: node scripts/logo-hd.mjs <origen.png>
import sharp from 'sharp';
const [,, src] = process.argv;
const base = sharp(src).removeAlpha();
const { width, height } = await base.metadata();
console.log('origen', width, height);
const esc = 2.5;
// 1) Emblema completo: reducir ruido de compresión, ampliar con Lanczos3 y afinar bordes.
await sharp(src).removeAlpha().median(3).resize(Math.round(width * esc), Math.round(height * esc), { kernel: 'lanczos3' })
  .sharpen({ sigma: 1.4, m1: 1.2, m2: 2.5 }).modulate({ brightness: 1.0 }).png({ compressionLevel: 9 }).toFile('public/kamca-emblema.png');
// 2) Solo el nombre «KAMCA ENERGY» sobre fondo transparente (el brillo se vuelve opacidad).
const y0 = Math.round(height * 0.52), h = Math.round(height * 0.46);
const { data, info } = await sharp(src).removeAlpha().extract({ left: 0, top: y0, width, height: h }).median(3)
  .resize(Math.round(width * esc), Math.round(h * esc), { kernel: 'lanczos3' }).sharpen({ sigma: 1.2, m1: 1, m2: 2 }).raw().toBuffer({ resolveWithObject: true });
const out = Buffer.alloc(info.width * info.height * 4);
for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
  const l = Math.max(data[i], data[i + 1], data[i + 2]);
  const a = Math.max(0, Math.min(255, (l - 52) * 255 / (190 - 52)));
  const k = a > 0 ? 1 : 0;
  out[j] = k ? Math.min(255, data[i] * 255 / Math.max(a, 90) ) : 0; out[j+1] = k ? Math.min(255, data[i+1] * 255 / Math.max(a,90)) : 0; out[j+2] = k ? Math.min(255, data[i+2] * 255 / Math.max(a,90)) : 0; out[j+3] = a;
}
await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).trim().png({ compressionLevel: 9 }).toFile('public/kamca-nombre.png');
// Favicon cuadrado
await sharp(src).removeAlpha().resize(256, 256, { kernel: 'lanczos3' }).sharpen().png().toFile('app/icon.png');
for (const f of ['public/kamca-emblema.png', 'public/kamca-nombre.png']) console.log(f, (await sharp(f).metadata()).width, (await sharp(f).metadata()).height);
