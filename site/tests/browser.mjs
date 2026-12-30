// Run after the build. ARU_URL can also point these checks at a deployment below a path.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'

const require = createRequire(import.meta.url)
const { chromium, webkit } = require('playwright')
const root = new URL('../../', import.meta.url)
const local = !process.env.ARU_URL
let url = process.env.ARU_URL
let server
const tools = process.env.ARU_TOOLS !== '0'
const timeout = 15000
const aruHosts = ['aru.dance','www.aru.dance']

async function start() {
  server = spawn('python3', ['-B', 'site/serve.py', '--port', '0'], {
    cwd: fileURLToPath(root), stdio:['ignore', 'pipe', 'inherit'],
  })
  const reader = createInterface({input:server.stdout})
  const [line] = await Promise.race([
    once(reader,'line'),
    once(server,'exit').then(() => { throw Error('Could not start the local reader') }),
  ])
  reader.close()
  url = line.split(' ').pop()
}

async function endpoints() {
  const agent = await chromium.launch()
  try {
    const page = await agent.newPage()
    const navigate = async address => {
      const result = await page.goto(address,{waitUntil:'domcontentloaded'})
      assert.equal(result.status(),200,address)
      return result
    }
    const response = await navigate(url)
    const raw = await response.text()
    assert.match(raw, /property="og:image" content="https:\/\/aru\.dance\/og\.png"/)

    // Use the browser's document base, including any domain and trailing-slash redirects.
    const assets = await page.evaluate(async () => {
      const image = await fetch('og.png')
      const png = await image.arrayBuffer()
      if (png.byteLength < 24) throw Error('Incomplete share image, HTTP ' + image.status)
      const head = new DataView(png)
      const video = await fetch('Aru.mp4', {headers:{Range:'bytes=0-63'}})
      const files = ['updates/language.json', 'site/refresh.py', 'site/src/App.tsx']
      const excludedFiles = await Promise.all(files.map(async file => [file,(await fetch(file)).status]))
      return {
        image: [image.status, image.headers.get('content-type'), head.getUint32(16), head.getUint32(20)],
        video: [video.status,video.headers.get('content-range'),(await video.blob()).size],
        excludedFiles,
      }
    })
    assert.deepEqual(assets.image,[200,'image/png',1200,630])
    assert.equal(assets.video[0],206)
    assert.match(assets.video[1],/^bytes 0-63\/\d+$/)
    assert.equal(assets.video[2],64)
    for (const [file,status] of assets.excludedFiles) assert.equal(status,404,file)

    if (aruHosts.includes(new URL(response.url()).hostname)) {
      for (const host of aruHosts) {
        const base = 'https://' + host
        const direct = await navigate(base + '/?source=test')
        assert.equal(direct.request().redirectedFrom(),null,host)
        assert.match(await direct.text(), /<link rel="canonical" href="https:\/\/aru\.dance\/"/)
        for (const [from,to] of [['/aru','/'],['/aru/','/'],['/aru/site/version.json','/site/version.json']]) {
          const redirected = await navigate(base + from + '?source=legacy')
          assert.equal(redirected.url(),base + to + '?source=legacy')
        }
      }
    }
  } finally { await agent.close() }
}

function collect(page, fail) {
  page.setDefaultTimeout(timeout)
  // Each address must work even when the visitor's resolver has cached a miss for the other.
  const hostname = new URL(url).hostname
  if (aruHosts.includes(hostname)) {
    page.on('request', request => {
      const host = new URL(request.url()).hostname
      if (aruHosts.includes(host) && host !== hostname) fail.push('Cross-domain dependency on ' + host)
    })
  }
  page.on('pageerror', e => fail.push(e.message.slice(0,200)))
  page.on('response', r => {
    if (r.status() >= 400 && !r.url().endsWith('/site/version.json')) {
      fail.push(r.status() + ' ' + r.url().slice(0,180))
    }
  })
}
async function route(page, hash, locator) {
  await page.evaluate(hash => { location.hash = hash }, hash)
  await page.waitForFunction(hash => location.hash === '#' + hash, hash)
  await page.locator(locator).first().waitFor({state:'attached'})
  await page.evaluate(() => document.fonts.ready)
}
async function sizeCheck(p) {
  const viewport = await p.evaluate(() => {
    const w = document.documentElement.scrollWidth
    return {extra:w - innerWidth, hash:location.hash, width:innerWidth}
  })
  assert.ok(viewport.extra <= 1, JSON.stringify(viewport))
}
async function accessibility(p) {
  if (!await p.evaluate(() => !!window.axe)) await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
  const failures = await p.evaluate(async () => {
    const report = await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
    return report.violations.map(v => [location.hash, v.id, v.nodes.length, v.nodes[0].target])
  })
  assert.deepEqual(failures,[])
}

async function inBrowser(browser, title, doWork, mobile=false) {
  const b = await browser.launch()
  const fail = []
  const p = await b.newPage({viewport: mobile ? {width:390,height:844} : {width:1366,height:900},
    reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile})
  try {
    collect(p,fail)
    await p.goto(url, {waitUntil:'domcontentloaded'})
    await p.locator('.hero').waitFor()
    await p.evaluate(() => document.fonts.ready)
    await doWork(p)
    assert.deepEqual(fail,[])
    console.log('Passed · '+title)
  } catch (e) {
    console.error(title, p.url(), fail.slice(0,4))
    throw e
  } finally { await b.close() }
}

async function interactions(p) {
  assert.equal(await p.locator('.threads a').count() >= 4, true)
  assert.equal(await p.locator('.sample-keyboard button').count(),23)
  assert.equal(await p.locator('.pin').count(),8)
  await p.locator('[aria-label="Hear cat in Aru"]').click()
  assert.equal(await p.locator('.word-pop b').innerText(),'la-da-mi')
  await p.locator('.word-pop a').click()
  await p.locator('.word-focus').waitFor()
  await p.getByRole('button',{name:'Save la-da-mi',exact:true}).click()
  await p.locator('.bookmark').click()
  await p.locator('a[href="#word/la-da-mi"]').waitFor()
  await p.reload()
  await p.locator('a[href="#word/la-da-mi"]').waitFor()
  await p.locator('button.save').click()
  await p.locator('.empty').waitFor()
  await p.keyboard.press('/')
  await p.getByLabel('Search everywhere').fill('horse')
  await p.keyboard.press('Enter')
  await p.locator('.word-focus').waitFor()
  assert.equal(await p.locator('h1').innerText(),'la-da-da')
  await p.locator('.search-button').click()
  await p.getByLabel('Search everywhere').fill('fingertips')
  await p.locator('.hit-list a').first().click()
  await p.locator('iframe[src="Fingertips.html"]').waitFor()
  await route(p,'dictionary','input[aria-label="Search Aru or English"]')
  await p.getByLabel('Search Aru or English').fill('love')
  assert.ok(await p.locator('.word-list>div').count())
  await p.locator('.word-list a').first().click()
  await p.locator('.word-focus').waitFor()
  await p.goBack()
  await p.locator('.word-list').waitFor()
  assert.equal(await p.getByLabel('Search Aru or English').inputValue(),'love')
  await p.getByRole('button',{name:'Readings'}).click()
  await p.locator('.readings a').first().waitFor()
  await p.getByLabel('Search Aru or English').fill('no-such-reading-here')
  await p.getByRole('button',{name:'Clear filters'}).click()
  await p.locator('.readings').waitFor()
  await route(p,'library','.resource')
  await p.getByLabel('Filter by thread').selectOption('numbers')
  await p.locator('a[href="#item/Write.html"]').waitFor()
  await p.getByLabel('Filter by format').selectOption('Film')
  assert.ok((await p.locator('.resource').count()) >= 1)
  await p.getByLabel('Sort library').selectOption('new')
  await p.getByLabel('Search the library').fill('hand')
  assert.ok(await p.locator('.resource').count())
  await route(p,'learn/language','.greeting-lines')
  await p.locator('.greeting-lines button').nth(1).click()
  await p.getByRole('link',{name:'Next · Numbers'}).click()
  await p.getByLabel('Decimal number').fill('9')
  assert.match(await p.locator('.number-output p').innerText(),/9 = zi-zo/)
  await p.getByLabel('Add one').click()
  assert.match(await p.locator('.number-output p').innerText(),/10 = zu-za/)
  await p.getByLabel('Decimal number').fill('99999999')
  await sizeCheck(p)
  await p.getByRole('link',{name:'Next · Music'}).click()
  await p.getByRole('button',{name:'Next line'}).click()
  await p.waitForFunction(() => document.querySelector('.song audio')?.currentTime > 5)
  await p.getByRole('button',{name:'Electronic',exact:true}).click()
  await p.waitForFunction(() => {
    const audio = document.querySelector('.song audio')
    return audio.currentSrc.endsWith('Mi-gu-sung.mp3') && !audio.paused && audio.currentTime > 5
  })
  await p.getByRole('link',{name:'Next · Code'}).click()
  for (const [choice,expect] of [['ga','i da bu.'],['ka','i ti.'],['fa','i tu.']]) {
    await p.locator('.program button.tag').filter({hasText:choice}).click()
    assert.equal(await p.locator('.response b').innerText(),expect)
  }
  await p.getByRole('button',{name:'Try silence'}).click()
  assert.match(await p.locator('.response').innerText(),/Waiting for a reply/)
  await route(p,'updates','.sync-state')
  await p.getByRole('button',{name:'Music', exact:true}).click()
  assert.ok((await p.locator('.news article:not(.theme-music)').count()) === 0)
  await p.getByRole('button',{name:'Check for updates'}).click()
  await p.getByText('You’re up to date.').waitFor()
}

async function draw(p) {
  const paper = p.locator('.paper')
  await paper.scrollIntoViewIfNeeded()
  const {x,y,width} = await paper.boundingBox()
  await p.mouse.move(x+width*.2,y+width*.3)
  await p.mouse.down()
  await p.mouse.move(x+width*.6,y+width*.7,{steps:10})
  await p.mouse.up()
  await p.waitForFunction(() => document.querySelector('.paper > g:last-child path')?.getAttribute('d').length > 20)
}

async function updates(p) {
  // Inject a release into this browser only. Exercise the real 60-second timer
  // with a virtual clock. Check that the open lesson keeps its state throughout.
  let n = 0
  let broken = false
  let probeCount = 0
  const getRevision = () => 'test-edition-' + n
  await p.route('**/site/version.json', r => {
    probeCount++
    return r.fulfill(broken ? {status:503,body:'Unavailable'} : {json:{revision:getRevision()}})
  })
  await p.route('**/site/catalog.js?v=*', async r => {
    const revision = getRevision()
    await r.fulfill({contentType:'text/javascript',body:'window.aruCatalog={...window.aruCatalog,revision:'+JSON.stringify(revision)+'};'})
  })
  const edition = async () => {
    n++
    await p.evaluate(() => window.dispatchEvent(new Event('online')))
    await p.waitForFunction(r => window.aruCatalog.revision === r, getRevision())
    await p.getByText('The library has been updated.').waitFor()
  }
  await p.clock.install()
  await p.reload()
  await p.locator('.hero').waitFor()
  await p.clock.fastForward(60100)
  await p.waitForFunction(() => window.aruCatalog.revision === 'test-edition-0')
  assert.ok(probeCount >= 1)
  await route(p,'alphabet/a','.paper')
  await p.getByRole('button',{name:'Watch strokes'}).click()
  await p.locator('path.draw').first().waitFor({state:'attached'})
  await draw(p)
  await edition()
  assert.equal(await p.locator('.paper > g:last-child path').count(),1)
  await p.getByLabel('Undo last stroke').click()
  assert.equal(await p.locator('.paper > g:last-child path').count(),0)
  await p.getByLabel('Next letter').click()
  await p.waitForFunction(() => location.hash !== '#alphabet/a')
  await route(p,'item/Program.html','iframe')
  const code = p.frameLocator('iframe').locator('#code')
  await code.fill('po "i ti."')
  await p.getByLabel('Expand lesson').click()
  await edition()
  assert.equal(await code.inputValue(),'po "i ti."')
  await p.getByLabel('Restore lesson').click()
  await route(p,'item/Lakeshore.mp3','.cue-list button')
  await p.locator('.cue-list button').nth(5).click()
  await p.waitForFunction(() => document.querySelector('.player audio')?.currentTime > 1)
  const time = await p.locator('.player audio').evaluate(m => m.currentTime)
  await edition()
  assert.ok(await p.locator('.player audio').evaluate((m,time) => !m.paused && m.currentTime >= time,time))
  await route(p,'updates','.sync-state')
  broken = true
  await p.getByRole('button',{name:'Check for updates'}).click()
  await p.getByText(/last check failed/).waitFor()
  assert.ok(await p.locator('.news article').count())
  broken = false
  await p.getByRole('button',{name:'Check for updates'}).click()
  await p.getByText('You’re up to date.').waitFor()
}

async function tide(p) {
  await route(p,'thread/music','.tide audio')
  const panel = p.locator('.tide')
  const button = name => panel.getByRole('button',{name,exact:true})
  const main = panel.locator('audio')
  await p.waitForFunction(() => document.querySelector('.tide audio').duration > 177)
  assert.equal(await panel.locator('.tide-words').getAttribute('aria-label'),'Lead · ro-wa.')
  await p.getByRole('button',{name:'Play Ro-wa'}).click()
  await p.waitForFunction(() => document.querySelector('.tide audio').currentTime > 0)
  await p.getByRole('button',{name:'Pause Ro-wa'}).click()
  assert.ok(await main.evaluate(a => a.paused))
  await button('Call and answer').click()
  await p.waitForFunction(() => {
    const a = document.querySelector('.tide audio')
    return !a.paused && a.currentTime > 126.54 && a.currentTime < 130
  })
  await p.waitForFunction(() => document.querySelector('.tide .choir [aria-current]'))
  assert.match(await panel.locator('.choir').innerText(),/We hear you/)
  await main.evaluate(a => { a.pause(); a.currentTime = 147.05 })
  await panel.locator('.pair .solo [aria-current]').waitFor()
  await panel.locator('.pair .choir [aria-current]').waitFor()
  await button('0.75× speed').click()
  await button('Instrumental').click()
  await p.waitForFunction(() => {
    const a = document.querySelector('.tide audio')
    return a.currentSrc.endsWith('Ro-wa-instrumental.mp3') && a.paused &&
      a.playbackRate === 0.75 && Math.abs(a.currentTime-147.05) < 0.05
  })
  await sizeCheck(p)
  await button('Next line').click()
  await button('Lead and choir').click()
  await p.waitForFunction(() => {
    const a = document.querySelector('.tide audio')
    return !a.paused && a.currentSrc.endsWith('Ro-wa.mp3') && a.currentTime >= 148.44
  })
  await main.evaluate(a => a.pause())
  await panel.locator('.tide-words button').first().click()
  await p.waitForFunction(() => !document.querySelector('.tide audio').paused)
  await p.getByRole('link',{name:'Mi-gu · Belonging',exact:true}).first().click()
  await p.locator('.song audio[aria-label="Mi-gu"]').waitFor()
  await p.locator('.song-nav a').first().click()
  await panel.locator('audio').waitFor()
  await panel.getByRole('link',{name:'Watch the film'}).click()
  await p.locator('video[src="Ro-wa.mp4"]').waitFor()
  assert.equal(await p.locator('.cue-list button').count(),73)
  await p.getByRole('button',{name:'Call and answer'}).click()
  await p.waitForFunction(() => document.querySelector('.cue-list [aria-current=true]')?.innerText.includes('Do you hear me?'))
  await p.locator('video').evaluate(v => v.pause())
  await sizeCheck(p)
}

async function music(p) {
  await route(p,'learn/music/34','.song')
  const song = p.locator('.song')
  const button = name => song.getByRole('button',{name,exact:true})
  const main = song.locator('audio[controls]')
  await p.waitForFunction(() => document.querySelector('.song audio[controls]')?.currentTime >= 33.99)
  assert.equal(await song.locator('.sounds').textContent(),'i mi li-ro.')
  assert.equal(await song.locator('.sounds [aria-current]').textContent(),'ro')
  await button('One by one').click()
  await p.waitForFunction(() => {
    const clip = document.querySelector('.song audio[hidden]')
    return !clip.paused && clip.currentSrc.endsWith('/08.wav') && clip.currentTime > 0
  })
  await p.waitForFunction(() => document.querySelector('.song audio[hidden]').paused)
  assert.ok(await main.evaluate(a => a.paused && Math.abs(a.currentTime-34) < 0.04))
  await button('Hear mi').click()
  await p.waitForFunction(() => {
    const clip = document.querySelector('.song audio[hidden]')
    return clip.ended && clip.currentSrc.endsWith('/08-2.wav') && clip.duration > 0.29 && clip.duration < 0.32
  })
  await button('Voices only').click()
  await p.waitForFunction(() => {
    const a = document.querySelector('.song audio[controls]')
    return a.currentSrc.endsWith('Mi-gu-vocals.mp3') && a.paused && Math.abs(a.currentTime-34) < 0.04
  })
  await button('0.75× speed').click()
  await button('Replay line').click()
  await p.waitForFunction(() => {
    const a = document.querySelector('.song audio[controls]')
    return a.playbackRate === 0.75 && !a.paused && a.currentTime >= 31 && a.currentTime < 32.46
  })
  await button('Electronic').click()
  await p.waitForFunction(() => {
    const a = document.querySelector('.song audio[controls]')
    return a.currentSrc.endsWith('Mi-gu-sung.mp3') && a.paused && a.currentTime > 34.72 && a.currentTime < 34.97
  })
  await button('Next line').click()
  await p.waitForFunction(() => document.querySelector('.sounds')?.textContent === 'i yo u.')
  await sizeCheck(p)
}

async function player(p) {
  await p.locator('.listen-story').click()
  await p.waitForFunction(() => document.querySelector('.scene audio').currentTime > 0)
  await p.locator('.listen-story').click()
  await p.locator('.watch').click()
  await p.locator('.player video').waitFor()
  await p.waitForFunction(() => document.querySelector('video').readyState >= 1)
  await p.locator('.cue-list button').nth(4).click()
  await p.waitForFunction(() => document.querySelector('video').currentTime >= 8)
  await p.getByRole('button',{name:'Captions off'}).click()
  await p.waitForFunction(() => [...document.querySelector('video').textTracks].some(t => t.mode === 'showing' && t.cues?.length))
  await p.getByLabel('Playback speed').selectOption('1.5')
  assert.equal(await p.locator('video').evaluate(v => v.playbackRate),1.5)
  await p.locator('video').evaluate(v => v.pause())
  await route(p,'saved','.page-head')
  await route(p,'item/Aru.mp4','video')
  await p.waitForFunction(() => document.querySelector('video')?.currentTime >= 8)
  await route(p,'item/Aru-Can-I-Talk-to-It.mp4','a[href*="lesson=offer"]')
  await p.locator('a[href*="lesson=offer"]').click()
  const example = p.frameLocator('iframe').locator('#example')
  await example.waitFor()
  assert.equal(await example.inputValue(),'offer')

  await route(p,'item/The-Cookie-Loop.mp4/0','a[href*="lesson=run-three"]')
  const chapters = p.getByLabel('Chapters')
  assert.equal(await chapters.locator('option').count(),19)
  await p.waitForFunction(() => document.querySelector('video')?.readyState >= 1)
  await chapters.selectOption({index:3})
  await p.locator('a[href*="lesson=run-letters"]').click()
  const practice = p.frameLocator('iframe')
  assert.match(await practice.locator('#source').inputValue(),/ra "aru", n/)
  await practice.getByRole('button',{name:'Run',exact:true}).click()
  assert.deepEqual(await practice.locator('.said').allTextContents(),['a','r','u'])
  assert.equal(await p.locator('.downloads a[href="Aru-Files.zip"]').count(),1)

  await route(p,'item/The-Cookie-Loop.mp4/594','a[href*="lesson=recipe"]')
  await p.getByRole('link',{name:'Watch the phone cut'}).click()
  await p.waitForFunction(() => document.querySelector('video.portrait')?.currentTime >= 593)
  await p.getByText('Captions in picture').waitFor()
  assert.equal(await p.getByRole('button',{name:'Captions off'}).count(),0)
  const space = await p.locator('video.portrait').evaluate(v => v.clientHeight - v.clientWidth * 5 / 4)
  assert.ok(space >= 63,'Leave room below the phone captions for playback controls.')
  await p.locator('a[href*="lesson=recipe"]').click()
  await p.frameLocator('iframe').getByRole('button',{name:'Make a copy'}).click()
  const plain = await p.frameLocator('iframe').locator('#preview').textContent()
  assert.match(plain,/rolled oats/)
  assert.doesNotMatch(plain,/guest|Grandma|cookie-07|blue-tin/i)
}

async function mobile(p) {
  await sizeCheck(p)
  for(const name of ['Cat','Dog','Shore','Sky','Flower','Tree','Sun','Water']){
    const pin = p.locator('button[title="'+name+'"]')
    await pin.tap()
    const bubble = p.locator('.word-pop')
    await bubble.waitFor()
    assert.equal((await bubble.locator('span').innerText()).trim(),name)
    const box = await bubble.boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= 391, name+' popover fits')
    await p.getByLabel('Close word').tap()
  }
  await p.getByLabel('Open menu').tap()
  await p.locator('#main-nav a[href="#alphabet"]').tap()
  await p.locator('.letter-picker a[aria-label="Letter f"]').tap()
  await p.waitForFunction(() => document.querySelector('.letter-summary h2')?.textContent.startsWith('f '))
  assert.equal(await p.locator('.menu.open').count(),0)
  for(const [hash, selector] of [['word/me-la-ti','.word-focus'], ['dictionary','.word-list'],
    ['library','.item-list'],['thread/code','.program'],['thread/numbers','.number-output'],
    ['learn/music','.song'],['updates','.sync-state'],['item/Lakeshore.mp3','.cue-list'],
    ['item/Aru-Can-I-Talk-to-It-Phone.mp4','video.portrait'],['item/site%2FGuide.md','.prose']]){
    await route(p,hash,selector)
    await sizeCheck(p)
  }
}

async function fieldBook(p) {
  const jump = async (target, line) => {
    await target.click()
    const reader = p.frameLocator('iframe[src^="One-circle.html"]')
    const source = reader.locator('#source')
    // The input is parsed before the inline font outlines and reader logic.
    await reader.locator('#picture[aria-label] path').first().waitFor({state:'attached'})
    assert.equal(await source.inputValue(),line)
    await reader.getByRole('button',{name:'One spot',exact:true}).click()
    await reader.locator('#step').waitFor()
    await reader.getByRole('button',{name:'Circle',exact:true}).click()
    await sizeCheck(p)
  }
  await route(p,'dictionary','.word-list')
  await p.getByLabel('Word form').selectOption('proposal')
  await p.getByLabel('Search Aru or English').fill('fruit')
  await p.locator('.word-list a[href="#word/la-do"]').click()
  await p.getByRole('button',{name:'Hear the word la-do'}).click()
  await p.locator('.word-focus a[href="#item/The-last-piece.html"]').waitFor()
  assert.match(await p.locator('.word-focus').innerText(),/open palm|palm under/)
  await jump(p.locator('a[href="#item/One-circle.html?read=la-do"]'),'la-do')
  await route(p,'word/la-do-wu','.parts')
  assert.equal(await p.locator('.parts a').first().getAttribute('href'),'#word/la-do')
  await route(p,'word/mi-a','.word-focus a[href="#item/Two-questions.html"]')
  const ask = 'i yi lo.+ u mi-a?'
  await jump(p.getByRole('link',{name:'Read in a circle · '+ask,exact:true}),ask)
  await route(p,'item/Two-questions.html','iframe[src="Two-questions.html"]')
  const study = p.frameLocator('iframe')
  await study.locator('#question svg').waitFor()
  const question = await study.locator('#form').innerText()
  await study.getByRole('button',{name:'Check in',exact:true}).click()
  assert.equal(await study.locator('#form').innerText(), question)
  assert.equal(await study.locator('#before').innerText(),'i nu u.')
  await study.locator('#options button').first().click()
  assert.match(await study.locator('#answer').innerText(),/I need space/)
  await route(p,'item/Changing-things.html','iframe[src="Changing-things.html"]')
  await p.frameLocator('iframe').locator('#menu button').first().waitFor()
  await route(p,'item/The-last-piece.html','iframe[src="The-last-piece.html"]')
  await p.frameLocator('iframe').locator('#menu button').first().waitFor()
  await route(p,'item/Fruit-and-seed.mp3','audio[src="Fruit-and-seed.mp3"]')
  const seconds = await p.locator('audio[src="Fruit-and-seed.mp3"]').evaluate(async a => {
    await a.play()
    a.pause()
    return a.duration
  })
  assert.ok(seconds > 1 && seconds < 6)
}

async function mathematics(p) {
  await route(p,'thread/numbers','.count-lab')
  await p.getByRole('button',{name:'1 trillion', exact:true}).click()
  assert.equal(await p.locator('.places>div').count(),18)
  assert.equal(await p.locator('.number-output p b').innerText(),'zi-zi-zu-ze-zo-zi'+'-za'.repeat(12))
  await sizeCheck(p)
  await route(p,'item/Math.mp4','video[src="Math.mp4"]')
  const film=p.locator('video')
  await film.evaluate(v=>{v.muted=true})
  await p.getByLabel('Chapters').selectOption({index:3})
  const roots=p.getByRole('link',{name:'Find both roots'})
  await roots.waitFor()
  assert.equal(await p.locator('.cue-list button').count(),31)
  await film.evaluate(v=>v.pause())
  const cut=p.getByRole('link',{name:'Watch the phone cut'})
  assert.match(await cut.getAttribute('href'),/^#item\/Math-Phone\.mp4\/(51|52|53|54)\b/)
  await cut.click()
  await p.locator('video.portrait[src="Math-Phone.mp4"]').waitFor()
  await p.waitForFunction(()=>document.querySelector('video').currentTime >= 51)
  await p.getByRole('link',{name:'Find both roots'}).click()
  const math=p.frameLocator('iframe[src="Math.html#solve"]')
  await math.getByText('x = i or −i',{exact:true}).first().waitFor()
  await math.locator('#nextroot').click()
  assert.equal(await math.locator('#equation').innerText(),'x = 1 + 2i or 1 − 2i')
  await math.locator('#formula').fill('2i-i')
  await math.locator('#formula').press('Enter')
  assert.equal(await math.locator('#answer').innerText(),'i')
  await route(p,'item/Curve-Phone.mp4','video.portrait[src="Curve-Phone.mp4"]')
  await p.getByRole('link',{name:'Find the slope'}).waitFor()
  await film.evaluate(v=>{v.muted=true})
  await p.getByLabel('Chapters').selectOption({index:6})
  await p.getByRole('link',{name:'Measure the area'}).click()
  const area=p.frameLocator('iframe[src="Math.html#gather"]')
  await area.getByRole('button',{name:'Limit',exact:true}).click()
  assert.equal(await area.locator('#equation').innerText(),'Integral = 1/3')
  await sizeCheck(p)
}

async function allTools(p) {
  const list = await p.evaluate(() => window.aruCatalog.items.filter(i=>i.kind==='Tool').map(i=>i.file))
  for (const file of list) {
    await route(p,'item/'+encodeURIComponent(file),'iframe[src="'+file+'"]')
    const frame = p.frameLocator('iframe')
    await frame.locator('body').waitFor()
    await p.waitForFunction(file => {
      const frame = document.querySelector('iframe')?.contentDocument
      return frame?.readyState === 'complete' && frame.location.pathname.endsWith('/' + file)
        && (frame.body.innerText.trim().length > 8 || !!frame.querySelector('svg[role=img] path'))
    },file)
    await sizeCheck(p)
  }
  console.log('Opened '+list.length+' original tools')
}

async function layout(p) {
  for (const [hash,locator] of [['home','.hero'],['alphabet/a','.letter-picker'],['dictionary','.word-list'],
    ['word/la-da-mi','.word-focus'],['word/la-do-wu','.parts'],['word/mi-a','.word-focus a[href="#item/Two-questions.html"]'],['library','.resource'],['thread/language','.greeting'],
    ['learn/numbers','.number-entry'],['thread/music','.tide'],['learn/music','.song audio[aria-label="Mi-gu"]'],['learn/code','.program'],
    ['updates','.sync-state'],['saved','.empty'],['item/Aru.mp4','.cue-list'],['item/site%2FGuide.md','.prose']]) {
    await route(p,hash,locator)
    for (const width of [320,375,430,768,1024,1440]) {
      await p.setViewportSize({width,height:900})
      await sizeCheck(p)
    }
    await accessibility(p)
  }
}

async function offline(p) {
  const homepage = new URL('index.html',root)
  await p.goto(homepage.href)
  await p.locator('.hero').waitFor()
  await route(p,'updates','.sync-state')
  await p.getByRole('button',{name:'Check for updates'}).click()
  await p.getByText('You’re up to date.').waitFor()
  await route(p,'item/Program.html','iframe')
  await p.frameLocator('iframe').locator('#code').waitFor()
}

const tests = { endpoints, interactions, music, tide, player, updates, mobile, layout, fieldBook, mathematics, allTools, offline }
const selected = process.argv.slice(2)
try {
  if (local) await start()
  const failures = []
  for (const [name,test] of Object.entries(tests)) {
    if (selected.length && !selected.includes(name)) continue
    if ((!tools && name === 'allTools') || (!local && name === 'offline')) continue
    try {
      if (name === 'endpoints') { await endpoints(); console.log('Passed · '+name) }
      else if (name === 'mobile') await inBrowser(webkit,'mobile WebKit',test,true)
      else if (name === 'music' || name === 'tide' || name === 'fieldBook' || name === 'mathematics') {
        await inBrowser(chromium, name, test)
        await inBrowser(webkit, name + ' on mobile WebKit', test, true)
      }
      else await inBrowser(chromium, name, test)
    } catch (e) {
      failures.push(name)
      console.error(String(e).slice(0,800),e.stack?.split('\n').filter(l=>l.includes('browser.mjs')).slice(-3))
    }
  }
  if (failures.length) throw Error('Failed checks · '+failures.join(', '))
} finally { server?.kill('SIGTERM') }
