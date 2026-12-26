// Prepares the self-hosted assets that are built from packages instead of being committed:
//   - the WOFF2 font files and their licenses (Bricolage Grotesque and Inter, SIL Open Font License)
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

// Fonts: the Latin WOFF2 files from @fontsource-variable, served from our own /fonts path.
const FONTS = [
  ['@fontsource-variable/bricolage-grotesque', 'bricolage-grotesque-latin'],
  ['@fontsource-variable/inter', 'inter-latin'],
]
for (const [pkg, name] of FONTS) {
  await copyFromPackage(`node_modules/${pkg}/files/${name}-wght-normal.woff2`, `public/fonts/${name}.woff2`)
  await copyFromPackage(`node_modules/${pkg}/LICENSE`, `public/fonts/LICENSE-${pkg.split('/')[1]}.txt`)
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
