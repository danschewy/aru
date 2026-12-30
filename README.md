# Aru

[Explore Aru at danbrand.nyc/aru](https://danbrand.nyc/aru/)

Aru is an invented language. Listen to the names of things by the lake, follow a pen stroke, count in fives, draw a melody and try a program that waits for your reply.

- [First steps](https://danbrand.nyc/aru/#learn/language) walks through language, numbers, music and code.
- [Alphabet](https://danbrand.nyc/aru/#alphabet/a) pairs the 23 everyday letters with sound and stroke guides.
- [Dictionary](https://danbrand.nyc/aru/#dictionary) connects spellings, meanings, roots, proposals and readings.
- [Library](https://danbrand.nyc/aru/#library) collects standalone tools, films, narrated lessons, print editions, typefaces, scores and source notes.
- [Updates](https://danbrand.nyc/aru/#updates) shows public milestones from each thread.

Press **/** to search, including film transcripts. Select a line in a transcript to go to that point. Bookmarks and playback positions stay in the current browser.

## Local edition

Use Node.js 22 or newer and Python 3.10 or newer. Install FFmpeg with ffprobe when preparing new media. The published edition includes duration and chapter metadata so ordinary builds can run without FFmpeg.

```sh
npm ci
npm run check
npm run build
npm run dev
```

Open the loopback address printed by the last command. The reader only serves published files. For an offline copy, run `npm run pack:offline`, extract the archive in `exports.local` and open `Aru/index.html`. Keep the folder together. Some browser features such as cameras, clipboard access and embedded PDFs depend on the browser and its permissions.

For the full interaction, layout and accessibility checks, install the Playwright browsers with `npx playwright install chromium webkit` and run `npm run test:browser`. Set `ARU_URL` to an existing deployment with a trailing slash to test it. The simulated update in the tests is isolated to the test browser.

## Publishing

This repository holds the public edition. The four threads contribute finished material and [short release notes](updates/README.md). Add the new files, verify the release and push the reviewed changes to `main`. The connected Aru project on Vercel builds `dist` and serves only its contents. The portfolio directs requests for the Aru path to that project.

While a tab is visible, the site checks the published revision once a minute, when the tab becomes visible and when a lost connection returns. It replaces the catalog in place. A lesson already open keeps its state. A failed check leaves the previous edition readable. An offline reader checks its own folder. No visitor needs access to a development thread.

The homepage, core activities and search live in [site/src](site/src). [site/collection.json](site/collection.json) sets the initial library order and companion downloads. [site/refresh.py](site/refresh.py) reads the word and reading sheets, letter and stroke definitions, recordings, timed captions and thread notes. The build uses this index to select the files that ship.

## Sources and credits

Read the [guide to this edition](site/Guide.md), [language notes](INVENTORY.md), [voice and recording credits](CREDITS.md), [music credits](Voices.md), [illustration prompts](site/art/README.md) and [Fraunces license](site/fonts/OFL.txt). The web release preserves the original compositions, supplied captions and audio tracks while reducing the size of larger videos. The site build includes third-party software notices.
