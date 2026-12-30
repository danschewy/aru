// Bundle into one classic script so the same site works from the offline folder.
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const site = fileURLToPath(new URL('.', import.meta.url))
const result = await build({
  absWorkingDir: site,
  entryPoints: ['src/App.tsx'],
  loader: { '.aru': 'text' },
  outfile: 'aru.js',
  target: 'es2022',
  bundle: true,
  minify: true,
  charset: 'utf8',
  jsx: 'automatic',
  legalComments: 'inline',
  define: { 'process.env.NODE_ENV': '"production"' },
  metafile: true,
  logLevel: 'info',
})
const packages = new Set()
for (const name of Object.keys(result.metafile.inputs)) {
  const match = name.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)/)
  if (match) packages.add(match[1])
}
const notices = []
for (const pkg of [...packages].sort()) {
  const root = resolve(site, pkg)
  const {name, version} = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
  const file = (await readdir(root)).find(f => /^license(-mit)?(\.txt|\.md)?$/i.test(f))
  if (!file) throw new Error('No license found for ' + name)
  const license = await readFile(resolve(root, file), 'utf8')
  notices.push(name + ' ' + version + '\n\n' + license.trim())
}
await writeFile(resolve(site, 'notices.txt'), notices.join('\n\n──────────\n\n') + '\n')
execFileSync('python3', ['-B', 'refresh.py', ...process.argv.slice(2)], { cwd: site, stdio: 'inherit' })
