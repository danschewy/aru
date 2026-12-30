// Export the typography using the same fonts and layout engine as the site.
// Keep the result in Git so a production build does not need a browser.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
const {chromium} = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1})
  await page.goto(new URL('share.html', import.meta.url).href)
  await page.evaluate(async () => {
    await document.fonts.ready
    if ([...document.fonts].some(f => f.status !== 'loaded')) throw Error('A cover font did not load.')
    await document.images[0].decode()
  })
  const input = await page.screenshot()
  // Keep the cover small enough for preview crawlers while preserving the original dimensions.
  const png = execFileSync('ffmpeg', [
    '-v', 'error', '-filter_complex_threads', '1', '-i', 'pipe:0', '-filter_complex',
    '[0:v]split[image][colors];[colors]palettegen=max_colors=176:reserve_transparent=0[p];[image][p]paletteuse=dither=none',
    '-frames:v', '1', '-compression_level', '9', '-pix_fmt', 'pal8', '-threads', '1',
    '-c:v', 'png', '-f', 'image2pipe', 'pipe:1',
  ], {input, maxBuffer:4 * 1024 * 1024})
  await writeFile(new URL('../og.png',import.meta.url), png)
} finally { await browser.close() }
