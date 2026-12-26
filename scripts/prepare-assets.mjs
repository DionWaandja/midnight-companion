// Prepares the self-hosted assets that are built from packages instead of being committed:
//   - the WOFF2 font files and their licenses (Instrument Serif and Inter, SIL Open Font License)
//   - the PWA icons, rendered from public/icons/icon.svg with sharp
// It runs automatically before `npm run dev` and `npm run build`.
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function copyFromPackage(from, to) {
  const source = path.join(root, from)
  let data
  try {
    data = await readFile(source)
  } catch {
    console.warn(`[assets] missing ${from} (run npm install first)`)
    return
  }
  await mkdir(path.dirname(path.join(root, to)), { recursive: true })
  await copyFile(source, path.join(root, to))
  return data
}

// Fonts: the Latin WOFF2 files from Fontsource, served from our own /fonts path.
const FONTS = [
  ['@fontsource/instrument-serif', 'instrument-serif-latin-400-normal', 'instrument-serif-latin'],
  ['@fontsource-variable/inter', 'inter-latin-wght-normal', 'inter-latin'],
]
for (const [pkg, file, out] of FONTS) {
  const name = pkg.split('/')[1]
  await copyFromPackage(`node_modules/${pkg}/files/${file}.woff2`, `public/fonts/${out}.woff2`)
  await copyFromPackage(`node_modules/${pkg}/LICENSE`, `public/fonts/LICENSE-${name}.txt`)
}

// Icons.
const svg = await readFile(path.join(root, 'public/icons/icon.svg'))
// Maskable variant: full-bleed background (no rounded corners) so the platform mask can crop freely.
const maskableSvg = Buffer.from(svg.toString().replace('rx="116"', 'rx="0"'))

const jobs = [
  { file: 'public/icons/icon-192.png', size: 192, input: svg },
  { file: 'public/icons/icon-512.png', size: 512, input: svg },
  { file: 'public/icons/maskable-512.png', size: 512, input: maskableSvg },
  { file: 'public/icons/apple-touch-icon.png', size: 180, input: maskableSvg },
]

for (const job of jobs) {
  await sharp(job.input, { density: 300 })
    .resize(job.size, job.size)
    .png({ compressionLevel: 9 })
    .toFile(path.join(root, job.file))
}
console.log(`[assets] ${FONTS.length * 2} font files and ${jobs.length} icons are ready`)
