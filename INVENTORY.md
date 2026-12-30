# What should two strangers be able to write?

The first person can make one honest promise. **I will give you room.** The second person needs the means to refuse, ask for help, question that promise, or take time. If the language makes the promise easy to say and the refusal hard, it has failed its first lesson.

Aru is an experiment in how much a person can carry in a few marks. I used a broad inventory of meanings to look for missing distinctions, then tried to make each common distinction cost one pen change. This is a working vocabulary. People can disagree, extend it and give things names.

## The inventory before the drawings

| A question someone might actually ask | Distinctions the writing has to keep |
|---|---|
| Can I stay at this distance? | peace, boundary, consent, refusal, uncertainty, danger, help, a change of mind |
| Who is here? | I, you, someone else, the people speaking, you and I, no one, a named individual |
| What does my body need? | breath, water, food, warmth, shelter, movement, rest, relief, company, privacy |
| What reached me? | light, sound, touch, smell, taste, inner sensation, balance, pain, a signal mediated by an instrument |
| What did I do with it? | notice, seek, attend, remember, interpret, believe, doubt, verify, learn, forget |
| Where is it going? | origin, destination, stillness, toward, away, left, right, up, down, near, far, inside, outside, an agreed reference frame |
| When was it true? | earlier, now, later, again, still, no longer, a duration, a cycle, a birth, an ending |
| What moves me? | fear, joy, grief, curiosity, longing, anger, calm, trust, love, awe, conflicting feelings at once |
| How shall we live together? | invitation, gift, need, care, taking, fairness, responsibility, damage, apology, repair, permission to leave |
| What can we make? | gesture, path, tool, shelter, food, medicine, picture, song, story, name, model, measurement |
| What may be true? | statement, denial, question, condition, comparison, possibility, wish, fiction, observed evidence, testimony |
| How much, and according to whom? | zero, one, many, exact quantity, unit, proportion, source, different accounts, agreement, dissent, absence |
| What is beyond our reach? | matter, radiation, distance, change, orbit, world, star, the time a signal takes, the limits of an observation |
| What do we owe the future? | growth, care, memory, gratitude, a promise, a mistake corrected, the freedom of someone yet to arrive |

This is a set of design tests. It includes words that still need to be coined. A proper name or a quotation can carry a new particular long before speakers settle on a shared description. Try a difficult example such as *I love you and I need to be alone*. If love silently cancels the last half, revise the grammar.

## What was counted

The [Concepticon 3.4.0 tables](https://github.com/concepticon/concepticon-data/tree/v3.4.0/concepticondata) include 466 list records dated from 1768 to 2024. The concept set table has 3,975 entries without a replacement ID. The [browser](https://concepticon.clld.org/parameters) lets a reader inspect each. These are editorial groupings of vocabulary. Their sizes reflect the interests of the people who made the lists. They cannot rank human needs.

| Field | Sets | Field | Sets |
|---|---:|---|---:|
| Animals | 398 | Time | 133 |
| Basic actions and technology | 374 | Social and political relations | 124 |
| The body | 333 | Sense perception | 118 |
| Agriculture and vegetation | 261 | Clothing and grooming | 114 |
| Quantity | 245 | Cognition | 107 |
| The physical world | 240 | Speech and language | 94 |
| Food and drink | 223 | The house | 85 |
| Kinship | 208 | Possession | 80 |
| Modern world | 175 | Warfare and hunting | 68 |
| Emotions and values | 171 | Religion and belief | 58 |
| Spatial relations | 153 | Miscellaneous function words | 34 |
| Motion | 147 | Law | 32 |

The useful part was in the small differences. Compare [hear](https://concepticon.clld.org/parameters/1408) with [listen](https://concepticon.clld.org/parameters/1608), [see](https://concepticon.clld.org/parameters/1409) with [look](https://concepticon.clld.org/parameters/1819), and [safe](https://concepticon.clld.org/parameters/3762) with [permit](https://concepticon.clld.org/parameters/1003). They led to a common mark for receiving, a different one for deliberately turning toward something, and a greeting independent of permission.

In [PHOIBLE 2.0](https://phoible.org/) I counted each exact vowel symbol once per inventory in the [release CSV](https://github.com/phoible/dev/tree/v2.0/data). The most widespread were i (2,779), u (2,646), a (2,600), e (1,841) and o (1,826). Of 3,020 inventories, 2,296 have i, a and u together. Only 1,443 have all five. Long, nasalized and other modified vowels count as distinct spellings here. The sample includes multiple analyses of some languages. Those numbers say nothing about how many people use a sound or how often they use it. The consonants are a design choice.

Run [the count](studio/inventory.py) with Python 3 and a cache directory to reproduce both inventories. It verifies the three original files before reading them. The 95 roots are an authored selection. There is no claim of automatic translation of the concept sets or of sampling all human opinion.

## Seven different answers to the question of what a letter can do

| Tradition | What to notice | What it changed here |
|---|---|---|
| [Early alphabetic signs](https://www.metmuseum.org/exhibitions/listings/2014/assyria-to-iberia/blog/posts/alphabet) | A proposed origin for some letters is the first sound of a nameable picture, such as an eye. | A drawing should give a learner something concrete to remember. The new sound assignments are our own. |
| [Hebrew writing](https://www.w3.org/TR/2024/DNOTE-hebr-lreq-20240808/) | Context, vowel letters and optional points all help a reader. | Make the vowel visible even in an unfamiliar word. Keep the point in a distinct outline. |
| [Shabbat 104a](https://www.sefaria.org/Shabbat.104a?lang=bi) and [Sefer Yetzirah 2](https://www.sefaria.org/Sefer_Yetzirah.2?lang=bi) | A teacher can read generosity in the stance of two letters. A second tradition explores a world made through combinations. | Give each letter a practice worth remembering. Let a few signs combine. These readings arose at different times and tell us about their own traditions. |
| [Sanskrit sound order](https://lrc.la.utexas.edu/eieol/vedol/0) | One can move from the tongue at the soft palate to contact at the lips as one recites a sequence. | Speak ka, ta, pa, then ga, da, ba. Follow the place that closes. |
| [The original design of Hangeul](https://www.hangeul.go.kr/lang/en/html/education/Hangeul.do) | Speech organs inform five consonant forms. Sky, earth and a human inform basic vowel marks. | Give bodily actions and a larger view of the world room on the same page. Aru's point follows a different rule. |
| [Plains Cree syllabics](https://syllabics.atlas-ling.ca/syllabic_charts/syllabic-chart-audio-plainscree.html) | The orientation of a form can carry a vowel contrast, and a dot can mark length. | Let position carry information. Retain a second cue for a page turned sideways or a point lost in copying. |
| [Visible Speech](https://tile.loc.gov/storage-services/service/mss/magbell/375/37500204/37500204.pdf) and the [IPA](https://www.internationalphoneticassociation.org/content/chart) | A sign can instruct the vocal organs. A chart can make neighboring sounds visible. | Set the five dots on a simplified vowel map. Keep each contour writable without anatomical detail. |

The five vowel positions are a memory aid. [Tongue height, frontness and lip rounding](https://pressbooks.pub/essentialsoflinguistics/chapter/2-8-vowels/) help distinguish vowels. [Voicing and resonance](https://www.nidcd.nih.gov/health/taking-care-your-voice) involve a larger tract. A dot cannot locate the entire sound. People can mark where they feel it in a second drawing. Two readers can disagree about that sensation and still read each other's letters. [Cross-language sound and shape studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC8591387/) offer reasons to try visual associations, with no guarantee that a stranger can decode one.

[Pointing in signed languages](https://plato.stanford.edu/entries/sign-language-semantics/) is a reminder that space itself can carry reference. A written symbol does not substitute for a signed language. [Research with Kuuk Thaayorre speakers](https://pubmed.ncbi.nlm.nih.gov/22973243/) also gives a reason to name the frame before switching from the body to a compass.

## What people have wanted to say

The [Analects](https://ctext.org/text.pl?if=en&node=3941) offers restraint in one's treatment of others. [Pirkei Avot](https://www.sefaria.org/Pirkei_Avot.1.15?lang=bi) puts welcome beside the importance of action. The [Mettā Sutta](https://accesstoinsight.org/tipitaka/kn/snp/snp.1.08.than) extends good will even to beings we cannot see. The [Universal Declaration of Human Rights](https://www.un.org/en/about-us/universal-declaration-of-human-rights) protects both personal security and the freedom to decline association. These voices have different purposes. Together they suggested one very short exchange in which either party may leave.

In the [55 greetings on Voyager](https://science.nasa.gov/mission/voyager/golden-record-contents/greetings/), peace, food, a visit, health and a reply all surface as first concerns. Hebrew and Aramaic are each rendered by NASA as “Peace.” The Amoy speaker asks whether the other has eaten. The Gujarati speaker requests contact. An actual small collection of messages to the unknown helped choose the first words. The speakers were recruited under real constraints. They could speak for themselves.

That last limit matters. [WALS on evidentiality](https://wals.info/chapter/77) separates the source of a statement from the speaker's confidence in it. Aru makes space for both, and for the person who declines to answer. Its collective exercise records what people freely write. It cannot infer unspoken feelings or measure a collective mind.

Finally, the light one [sees](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work) and the vibration one [hears](https://www.nidcd.nih.gov/health/how-do-we-hear) both took time to arrive. [Webb's way of looking into the past](https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-does-webb-see-back-in-time/) suggests a useful sentence a child can write with the very same letters as a greeting. *I see old light.*

## Sound, feeling and the limits of a reminder

A common pattern across languages is a reason to try a cue. It is also a reason to look for counterexamples. A [study of basic vocabulary across languages](https://pubmed.ncbi.nlm.nih.gov/27621455/) and its [table of associations](https://bpb-us-e1.wpmucdn.com/blogs.cornell.edu/dist/4/7432/files/2021/02/2016-bwhsc-PNAS.pdf#page=3) find an association between lateral sounds and the word for tongue. They also report a tendency away from *u* in words for *you*. Aru keeps that English-friendly association for the first edition. A learner with different expectations may give us good reason to reconsider it.

[How a voice delivers a greeting](https://pubmed.ncbi.nlm.nih.gov/29023462/) can affect how the listener receives it. [Prosody](https://pmc.ncbi.nlm.nih.gov/articles/PMC4163505/) gives a reason to preserve the shape of an utterance as well as the segment sequence. The short recordings of ah in this edition have pitch estimated from the waveform. Pitch estimates near a breath or an irregular vibration are approximate. A pitch line is a way to recall a performance. A question mark still carries the question on a silent page.

For *mi-hu* and *mi-fu*, listen for breath and lip contact. Aru assigns awe and fear to those words as an experiment. These associations do not diagnose a listener’s state. The [study of internal sensation](https://pmc.ncbi.nlm.nih.gov/articles/PMC6054486/) and [variability in bodily responses during emotion](https://pmc.ncbi.nlm.nih.gov/articles/PMC5876074/) both invite care in moving from what a body does to what it means. Nothing in this alphabet establishes a brain rhythm, a universal emotional response, or a mechanism for reading anyone’s mind.

For the L examples, compare the [description of Russian](https://www.cambridge.org/core/journals/journal-of-the-international-phonetic-association/article/russian/55589EC639ADEF1764B5ECD0B76970FA), the [Russian lesson on hard and soft consonants](https://mezhdunami.ku.edu/unit01/1_5/language.shtml), and the [account of lateral airflow](https://pressbooks.pub/essentialsoflinguistics2cl/chapter/3-4-describing-consonants-manner/). A feeling of the ears opening is worth describing in the first person. It is not a prediction about what everyone experiences.

For the animal lesson, compare research on [dogs hearing familiar words and intonation](https://pubmed.ncbi.nlm.nih.gov/27576923/) and [cats hearing a familiar person address them](https://pubmed.ncbi.nlm.nih.gov/36280656/). These studies ask specific questions under specific conditions. Aru separates the observation that an ear turned from the question of what the animal heard. The examples describe human speech and observation. They give no instructions to expose an animal to sound.

## What the fourth font covers

The [PHOIBLE 2.0 data file](https://github.com/phoible/dev/tree/v2.0/data) has 105,467 rows, including 2,147 tone entries. The exact strings in the phoneme column give 3,175 different spellings. Among the rows, 44,691 match the 23 basic sound values and 72,817 match the basic or marked everyday forms. These are counts of source entries. They give no estimate of the number of people the alphabet could serve. Read the [source conventions](https://phoible.org/conventions) before interpreting a compound phonetic entry.

In Aru Field, a full body carries a primary gesture. Components below it modify the gesture. A small link above connects parts of one source spelling. Tone contours are a separate family of strokes. Some signs preserve categories specific to the source. The atlas keeps the source label directly below every drawing. We checked every spelling for shaping, exact outline duplication and identical raster masks at 44 pixels. Two different shapes can still be confusing to the eye. The next important evidence would come from people copying, reading and correcting one another.

## Two ways of making a keepsake

Estuary uses five island coastlines and 18 river traces from [Natural Earth](https://www.naturalearthdata.com/downloads/50m-physical-vectors/). The island outlines are simplified to fit the vowel points. The changing offsets along a stretch of each river guide the bend of a stroke.

Imprint asks what a tool might leave on a surface. Its precedents include [clay tablets from early Mesopotamia](https://www.metmuseum.org/essays/the-origins-of-writing), [stone inscriptions at Lumbini](https://whc.unesco.org/en/list/666/), [a folded Maya manuscript](https://www.loc.gov/item/2021667917/), [the manuscript culture of Timbuktu](https://www.loc.gov/collections/islamic-manuscripts-from-mali/articles-and-essays/timbuktu-an-islamic-cultural-center/), and [the metal type of the Jikji](https://www.unesco.org/en/memory-world/baegun-hwasang-chorok-buljo-jikji-simche-yojeol-volii-second-volume-anthology-great-buddhist-priests). These are material references. The letters have been drawn for Aru.
