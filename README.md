<p align="center">
  <a href="https://www.aru.dance/"><img src="og.png" alt="Aru · A living language. A cat and a dog watch the sun set over a mountain lake." width="100%"></a>
</p>

<p align="center">
  <strong><a href="https://www.aru.dance/">Open Aru</a></strong> &nbsp; · &nbsp;
  <a href="https://www.aru.dance/#learn/language">First steps</a> &nbsp; · &nbsp;
  <a href="https://www.aru.dance/#alphabet/a">Alphabet</a> &nbsp; · &nbsp;
  <a href="https://www.aru.dance/#dictionary">Dictionary</a> &nbsp; · &nbsp;
  <a href="https://www.aru.dance/#library">Library</a> &nbsp; · &nbsp;
  <a href="https://www.aru.dance/#updates">Updates</a>
</p>

**Aru is an invented language you can speak, write, sing and run.** Touch the cat by the lake to hear *la-da-mi*. Touch the dog to hear *la-da-so*. Both names begin with *la-da*, animal. Now listen for the last syllable in [the sound of a horse](https://www.aru.dance/#item/Horse.html).

## A first conversation

[![a. Peace.   i ti. I’ll stay here.   u ya. You choose.](docs/greeting.svg)](https://www.aru.dance/#learn/language)

[Hear the three lines](https://www.aru.dance/#learn/language), then [trace the first letter](https://www.aru.dance/#alphabet/a). Draw an open bowl and put a point inside it. In *i*, the point moves to the upper left. In *u*, it moves to the upper right. Now you can pick out “I” and “you” in the greeting.

## Four ways in

| Thread | Try this |
| --- | --- |
| [Language](https://www.aru.dance/#thread/language) | Hear two ways to say “wow” as [one flower opens, then a whole tree](https://www.aru.dance/#item/Two-wows.mp4). |
| [Numbers](https://www.aru.dance/#thread/numbers) | Count from four to five. Five ones become one full group, with zero left over. [Try the counter](https://www.aru.dance/#item/Numbers.html). |
| [Music](https://www.aru.dance/#thread/music) | Follow *mi-ki* (loneliness) into *mi-gu* (belonging). Switch singers mid-phrase, then [draw a melody](https://www.aru.dance/#item/Se-ro.html). |
| [Code](https://www.aru.dance/#thread/code) | Give the same program three different answers. Then [pass a question between two screens](https://www.aru.dance/#item/Table.html). |

Press **/** on the site to search words, lessons and film transcripts. A transcript match takes you to the exact line. Bookmarks and playback positions stay in your browser for the address you use.

## What happens if you say nothing?

The [first Aru program](code/examples/contact.aru) asks *i da bu?* — “May I move toward you?”

```text
po "a. i ti. u ya."
si sa-ba, yo("i da bu?")

fu sa-ba
  po "i da bu."
ka
  po "i ti."
fa
  po "i tu."
ta
```

[Run it in the editor](https://www.aru.dance/#item/Program.html). Answer **ga** (yes) and the speaker moves closer. **ka** (no) keeps them where they are. **fa** (unsure) makes them say “I’ll wait.” Leave the question unanswered and the program stays on the question.

[Read the language design notes](INVENTORY.md) · [Explore Aru Code](code/README.md) · [Watch Aru Code in a film](https://www.aru.dance/#item/Aru-Can-I-Talk-to-It.mp4)

## Run your own copy

Use Node.js 22 or newer and Python 3.10 or newer. From a checkout of this repository, run the following commands and open the local address printed by the last one.

```sh
npm ci
npm run dev
```

For a portable edition, run `npm run pack:offline`, extract `exports.local/Aru-website.zip` and open `Aru/index.html`. Keep the folder together. Camera and clipboard access depend on browser permissions.

<details>
<summary><strong>Build, test and prepare media</strong></summary>

| Command | What it does |
| --- | --- |
| `npm run check` | Type-checks the site and validates the catalog, links, media and share card. |
| `npm run build` | Creates the public edition in `dist/`. |
| `npx playwright install chromium webkit` | Installs the two browsers used by the interaction tests. |
| `npm run test:browser` | Checks the built site on desktop and mobile, including accessibility, playback and live updates. |
| `npm run share` | Renders the social cover from the illustrated print and Aru type. Requires Chromium and FFmpeg. |

Set `ARU_URL=https://www.aru.dance/` to run the browser checks against production. The simulated update is isolated to the test browser. Preparing new recordings requires FFmpeg and ffprobe. The [media index](site/media.json) supplies durations and chapters for ordinary builds without them.

</details>

<details>
<summary><strong>Publish a lesson or thread update</strong></summary>

1. Put the finished lesson beside `index.html`. For a film, include a matching SRT transcript.
2. Append a short entry to the appropriate [thread notes](updates/README.md). A new entry places the resource in the library. Use the [collection](site/collection.json) for a particular reading order or companion downloads.
3. Run `npm run check` and `npm run build`. Open the affected lesson and test it before publishing.
4. Push the reviewed release to `main`. Vercel publishes the same edition at [www.aru.dance](https://www.aru.dance/), [aru.dance](https://aru.dance/) and [danbrand.nyc/aru](https://danbrand.nyc/aru).

Visible tabs check for a new edition every minute, on return to the tab and when a connection comes back. An open lesson keeps its state. An offline reader checks its own folder.

The website lives in [site/src](site/src). The [catalog builder](site/refresh.py) reads the [words](Words.tsv), [readings](Readings.tsv), [letter shapes](studio/letters.py), [stroke guides](studio/strokes.py), recordings, transcripts and release notes.

</details>

## Credits

The [guide](site/Guide.md) introduces the illustrated lake and its synthetic narrator. The [voice credits](CREDITS.md) and [music credits](Voices.md) identify the original performers, recordings and licenses. The headings use [Fraunces](site/fonts/OFL.txt). The [illustration notes](site/art/README.md) include the prompts behind the prints.
