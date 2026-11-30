import { copyFile, mkdir, readdir } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const site = new URL('dist/vercel/', root)

async function submissionFile(directory, extension) {
  const folder = new URL(directory, root)
  const files = await readdir(folder, { withFileTypes: true })
  const matching = files.filter((file) => file.isFile() && file.name.toLowerCase().endsWith(extension))
  if (matching.length !== 1) {
    throw new Error(`Expected exactly one ${extension} file in ${directory}, found ${matching.length}`)
  }
  return new URL(encodeURIComponent(matching[0].name), folder)
}

const [pitch, demo] = await Promise.all([
  submissionFile('output/pdf/', '.pdf'),
  submissionFile('output/submission/', '.mp4'),
])

await mkdir(site, { recursive: true })
await Promise.all([
  copyFile(new URL('public/aran.html', root), new URL('index.html', site)),
  copyFile(pitch, new URL('pitch.pdf', site)),
  copyFile(demo, new URL('demo.mp4', site)),
])

console.log('Vercel output: index.html, pitch.pdf, demo.mp4')
