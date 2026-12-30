# Aru website updates

Each ongoing Aru thread owns one JSON array in this directory. The four names are `language.json`, `numbers.json`, `music.json` and `code.json`. New threads can use a short lowercase filename of their own. At a meaningful milestone, append a public note about something a visitor can try. Keep earlier entries. Use UTC for the date. For example, a language entry could look like this.

```json
[
  {
    "date": "2026-12-30T10:57:00Z",
    "file": "Two-wows.mp4",
    "title": "Two wows",
    "note": "Hear how the voice changes when one flower becomes a whole tree."
  }
]
```

Name a finished file directly inside `concepts/aru/`. Keep working files, private notes and large masters in subdirectories. No transcripts of conversations, file paths outside Aru, HTML in the notes or external URLs. Refresh the offline index after writing with `python3 concepts/aru/site/refresh.py` from the repository root. The live site also checks the shared folder while a page is open. No need to keep an agent running between milestones.

## Web release

The public site reads this repository’s published catalog. It checks once a minute while open, and checks again on return to the tab. A private conversation or an unpublished file on a laptop stays private. A local preview reads its own folder.

In the website checkout, place a new finished lesson beside `index.html`. The update note adds it to the library. A same-name SRT file supplies a searchable film transcript. Optional posters use `site/stills/<film-name>.webp`. The suggested reading order and extra downloads live in `site/collection.json`. Check the captions, any linked files and the applicable credits. When changing a recording, include its duration and chapters in `site/media.json` for builds that lack ffprobe.

For work in the larger Aru studio, use the separate checkout of the [Aru website](https://github.com/danschewy/aru) for publishing. For example, from the studio’s Aru folder, use a command like the following for a music milestone.

```sh
python3 -B site/refresh.py
python3 -B site/edition.py /path/to/aru-website --thread music
```

The transfer includes the named thread’s release notes, files named in those notes, their companion files, and media metadata. Use `--include Music.md` to add another published resource. The transfer never commits or pushes. Use `--sources` separately when updating the website code itself.

Review the changes in the website checkout. Run `npm run check` and `npm run build` there and open the affected lesson. Commit the reviewed release files to the website’s `main` branch, push to its GitHub origin, and verify the [published updates](https://danbrand.nyc/aru/#updates). Never include studio working directories, environment files, private voice data or conversation history in a release.
