# Aru Code

Aru is a small programming language you can read in two scripts. Its first program asks a question and waits for you.

**[Open the offline editor](../Program.html)** in a modern browser. Choose **Yes**, **No** or **Unsure** in *First contact*. The highlight moves to the instruction that ran. Change your answer to take a different path. With **Words** turned on, click a line and pick any word to read what it does.

The page includes the interpreter, Aru Open font, vocabulary and twelve programs. It works offline. Edits live in this tab until you close it. Use **Save .aru** to keep a program and **Open** to read it back.

## Try the film’s question

Choose [Can I Talk to It?](../Program.html#offer) for the nine lines the investor sees. Follow `u yi ni-la?`, “Would you like some food?”, through the program. An explicit `fa` takes you to line 8. Leaving the question unanswered keeps you on line 2.

[Inside a reply](../Exchange.html) lets you hear the two bytes of `fa`. In [A table for two](../Table.html), try **Listen for** → **15 seconds**, **Stay quiet**, then **Skip to end**. The offer closes without choosing an answer. The table manages that clock outside the interpreter. You can also open a copy on each device, choose opposite roles and carry a question by QR or text. Both experiments use temporary keys and fixed phrases. Keep personal secrets out of them.

## One instruction

```aru
po "i mi-mu u."
```

`po` means *speak*. The computer writes the words between the quotes. The editor recognizes the line as “I love you” and shows it in both scripts. Any other text works too. English readings come from the Aru vocabulary and a small set of complete phrases. The interpreter executes instructions and leaves the words inside quotes alone.

## A question with room for an answer

```aru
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

The first line means “Peace. I’ll stay here. You choose.” Read the second line from the question outward.

| Part | Reading | What happens |
| --- | --- | --- |
| `i da bu?` | I · move · toward you? | Ask “May I move toward you?” |
| `yo(…)` | listen | Pause until a reply arrives. |
| `sa-ba` | signal + receive | The name chosen for the reply. |
| `si` | name | Store that reply under `sa-ba`. |
| `fu sa-ba` | if | For `ga`, show “I move toward you.” |
| `ka` | no | Show “I’ll stay here.” |
| `fa` | unknown | Show “I’ll wait.” |
| `ta` | stop | Close this block. |

A question that is still waiting has no result. Picking `fa` gives an explicit unknown result and lets the program continue. The no branch is optional. When an unknown answer reaches a `fu` without a `fa` branch, execution stops at that line with an explanation.

### Two people

```aru
si i, yo("i yi-ma?")
si u, yo("u yi-ma?")
po i gu u
```

The program asks each person separately. `gu` means *you and I*. In an expression it requires both answers to be yes. `ya` means *choose*. Either yes is enough. Here are all the results for `gu`.

| `gu` | `ga` | `ka` | `fa` |
| --- | --- | --- | --- |
| **`ga`** | ga | ka | fa |
| **`ka`** | ka | ka | ka |
| **`fa`** | fa | ka | fa |

`ka(x)` reverses a known decision. `ka(fa)` still gives `fa`. `ve(x)` asks whether x is known, so `ve(ka)` gives `ga`. Numbers and strings never count as decisions. `gu` skips its right side when the left is `ka`. `ya` skips it when the left is `ga`. Put two questions on separate lines when both people should get to answer.

## A thought after the period

```aru
si so-i, "i ni ha."
  .+ "fi-be-da, ri i mi-fu."
  .+ "i mi-ni u."

po so-i
po so-ti(so-i)
```

“I need space. I just realized I was afraid. I miss you.” A postscript adds a line. `so-ti` asks what the main line still says. It returns `"i ni ha."`, “I need space.”

```aru
si walk, "i da di." .= "i da du."
po walk
po so-ti(walk)
po so-ri(walk)
```

Here the writer corrects *left* to *right*. `.=` revises the latest line, including a postscript if there is one. The editor strikes through the earlier wording. The terminal prints each revision with its mark. `so-ri(walk)` gives `[["i da di.", "i da du."]]`. Each inner list contains the drafts for one line, oldest first. `se-ru(walk)` gives the current postscripts, here `[]`. Both marks build new messages, so you can keep a draft and explore two continuations from it.

## A name that remembers

```aru
si beat, 72
da beat, 91
po ri(beat)
po beat
po se-ri(beat)
```

The results are `72`, `91` and `[72, 91]`. `si` creates a name in the current block. `da` changes the nearest existing name. `ri` reads its previous value, or `fa` before the first change. `se-ri` takes a snapshot of all its values. Both operations take the name itself. Message drafts and variable changes are independent histories.

## Counting and calling

Aru’s five digits are `za`, `zi`, `zu`, `ze` and `zo`, in that order. Join digits with a hyphen. The rightmost place counts ones, the next counts fives and the next counts twenty-fives. `zi-zu` is one five and two ones, or seven. A spaced minus sign subtracts, so `zi - zu` gives negative one.

```aru
fi la(n)
  fu n < zu
    pa n
  ta
  pa la(n - zi) + la(n - zu)
ta

ra 10, n
  si result, la(n)
  po so(result) + "  ·  " + za-se(result)
ta
```

`fi` defines a function. `pa` gives back a result, even inside a loop or a branch. Reaching `ta` at the end of a function without returning gives `fa`. Functions can call themselves, take functions as arguments and remember the block where they were defined.

`ra 10, n` visits the counts 1 through 10. `ra [2, 4], n` visits 2 and 4. `ra "i🌱", n` visits two Unicode code points. Each pass gets a fresh local block. Omit the comma and name if you only need repetition. Indexes start at zero, so `[zi, zu, ze][0]` is one.

## Writing with time

```aru
ra zi-zu, n
  si v, re(n / 7)
  se 68 * v[0], 68 * v[1], n + 1, "u"
  lo 220 + 44 * n, 1.5
  ro zi
ta
```

Seven points take a turn around a circle. Press **Play** to hear a note arrive with each one. The clock moves only when `ro` runs, so two notes before the next `ro` begin together. The drawing also stands on its own when printed.

| Instruction | Effect |
| --- | --- |
| `se x, y, radius, ink` | Draw a dot. Paper spans −150 to 150 from left to right and −100 to 100 from bottom to top. |
| `ha-da x1, y1, x2, y2, width, ink` | Draw a straight stroke with round ends. |
| `re(turns)` | Return `[x, y]` on a unit circle. Zero points right, a quarter turn points up. |
| `lo hz, beats` | Sound a tone for this duration, from 20 to 12,000 Hz and 0.01 to 64 beats. |
| `ro beats` | Advance the logical clock by a nonnegative amount. One beat plays in half a second. |
| `ro-hi()` | Read the current beat, starting at zero. |

Use `"i"` for rust, `"u"` for green, `"a"` for dark ink, `"le"` for gold, `"he"` for blue, or a six-digit hex color such as `"#594796"`. Playback starts only when you press Play. SVG saves the complete drawing. WAV saves the mixed notes as 32 kHz mono PCM.

## Small reference

- Put each instruction on a line or separate them with periods. Parentheses and brackets can extend across lines. An initial `.+` or `.=` continues the previous expression. `#` begins a comment outside quotes. Indentation is for readers.
- Save UTF-8 text. Names are case-sensitive. Letters or underscores can start a name. Digits and combining marks may follow. A hyphen can join name parts. Reserved words and five-based number words cannot be names.
- Use straight single or double quotes or a matching pair of curly double quotes. Escapes include `\n`, `\r`, `\t`, `\\`, `\"` and `\'`.
- Values are finite double-precision numbers, text, decisions, lists, messages and functions. `+` adds numbers or joins two texts or two lists. Indexing and length use Unicode code points. A negative or out-of-range index is an error.
- From tightest to loosest, operations are calls and indexing, unary minus, `* / %`, `+ -`, `< <= > >=`, `ge ku` (also `== !=`), `gu`, `ya`, then `.+ .=`. Binary operators at the same level group from the left. Use parentheses for grouping.
- `ge` compares values and `ku` checks for a difference. Comparing with `fa` gives `fa`. Lists compare item by item, messages compare their drafts, and functions compare by identity. `%` is the remainder after division.
- `so(x)` gives printable text. `za-se(n)` spells a safe whole number in fives. `se-za(text)` reads a decimal or Aru number and returns `fa` for invalid text. `fa-za(x)` counts items in a list or text. `sqrt`, `abs`, `round` and `floor` each take one number.
- `ba(prompt)` asks for free text. Empty text is a valid reply. `yo(prompt)` accepts `ga`, `ka` and `fa`. Sending an empty decision explicitly gives `fa`. A question with no reply stays open.
- The editor replays a run from its start when a reply changes. It discards later replies because the next question may have changed. The step controls inspect the recorded run without repeating any input or sound.

## Programs to change

| Program | Try this |
| --- | --- |
| [First contact](examples/contact.aru) | Choose all three replies. |
| Can I Talk to It? | Choose the film in the editor. Try `fa` and watch line 8, then try `ka` and watch line 6. |
| [Love in time](examples/love.aru) | Replace `ri(so-i)` with `so-i` and compare the last sentence. |
| [Two voices](examples/chorus.aru) | Try a no together with an unknown. |
| [Company or solitude](examples/company.aru) | Keep the first feeling in view as the reply changes. |
| [After the period](examples/afterthought.aru) | Change one `.+` to `.=` and read the main line again. |
| [Can all writing move?](examples/paper.aru) | Give the paper `ka`, `fa` and `ga` in turn. |
| [What I learned from you](examples/listen.aru) | Follow the person who first received attention and then gave it. |
| [Seven stars](examples/stars.aru) | Tune one pitch or change the delay between notes. |
| [A growing spiral](examples/seed.aru) | Change the turn to 0.4. |
| [Counting growth](examples/growth.aru) | Compare ten Fibonacci numbers in two bases. |
| [An echo](examples/echo.aru) | Send an empty answer and then a line in any writing system. |

## Run from the terminal

From this directory, use Node.js 22 or newer. The interpreter and command line use only built-in modules.

```sh
node aru.mjs examples/contact.aru
node aru.mjs examples/chorus.aru --reply ga --reply fa
node aru.mjs -e 'po zi-zu * zu'
node aru.mjs --check examples/growth.aru
node aru.mjs --trace examples/listen.aru
node aru.mjs --json examples/afterthought.aru
node aru.mjs --svg examples/seed.aru > seed.svg
node aru.mjs --wav examples/stars.aru > stars.wav
```

`--check` parses without running. `--trace` prints executed instructions to standard error, or includes them in `--json`. Replies are consumed in order, then questions read lines from standard input. End of input gives `fa`. Use `-` for source on standard input and supply any replies with `--reply`. Syntax and runtime errors include a source line and column and return a nonzero exit status.

### Embed the interpreter

```js
import { run } from './runtime.mjs'

const source = 'si answer, yo("u ti?"). po answer'
const first = run(source)
console.log(first.waiting.prompt)
const done = run(source, { replies: ['fa'], trace: true })
console.log(done.events.filter(event => event.kind === 'say'))
```

`run` collects events through the next unanswered question or the end of the program. For a live session, `execute(source)` returns a generator. Advance it with `next()`, and after an `ask` event supply `next('ga')` or another reply. The host chooses how to display events. Aru source has no direct file, network or host-language operations.

### Scope and tests

This first edition is for small programs. Each run has room for 65,536 UTF-16 source units, 250,000 evaluation steps, 64 active function calls, 8,192 output and input events and a bounded amount of intermediate data. Other checks stop excessive nesting. The editor records up to 10,000 instruction steps, shows the latest 250 transcript entries and plays scores up to two minutes. Audio export also limits the combined length of notes to 1,600 beats.

```sh
node --test
node build.mjs
node build.mjs --check
node check-editor.mjs chromium webkit
```

The first command runs all command-line and language tests without extra packages. Rebuilding the standalone page uses the project's esbuild dependency and Python 3.10 or newer to read the adjacent Aru font, letter outlines and lexicon. The optional editor check uses Playwright with its browser binaries installed. It opens a lone copy of the page offline and exercises the controls and exports.
