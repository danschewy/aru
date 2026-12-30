"""Publish the Aru catalog from finished lessons and the threads' public notes."""
import argparse
import csv
from datetime import datetime, timezone
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
import zipfile

SITE = Path(__file__).resolve().parent
ROOT = SITE.parent
STUDIO = ROOT / 'studio'
OUTPUT = SITE / 'catalog.js'
VERSION = SITE / 'version.json'
TYPES = {
    '.html': 'Tool', '.mp4': 'Film', '.webm': 'Film', '.mp3': 'Audio', '.wav': 'Audio',
    '.ogg': 'Audio', '.m4a': 'Audio', '.ttf': 'Font', '.woff2': 'Font', '.pdf': 'Book',
    '.md': 'Notes', '.tsv': 'Data', '.json': 'Data', '.aru': 'Code', '.zip': 'Download',
    '.mid': 'Score', '.musicxml': 'Score', '.png': 'Print', '.webp': 'Print', '.jpg': 'Print',
}
SYLLABLES = {
    'site/syllables/' + path.name for path in (SITE / 'syllables').glob('*.wav')
    if re.fullmatch(r'[0-9]{2}(-[1-4])?\.wav', path.name)
}
WORD_AUDIO = ('a-ru a i-ti u-ya wa he he-pe-hi la-a la-ho wa-ta la-da-mi la-da-so mi-ki mi-gu mi-mu '
              'la-do la-ru ba-wa ba-la ya-wa le-do da-do la-de la-da').split()
SHELL = {
    *SYLLABLES,
    'index.html', 'og.png', 'site/aru.js', 'site/style.css', 'site/catalog.js', 'site/version.json', 'site/mark.svg',
    'site/fonts/roman.woff2', 'site/fonts/italic.woff2', 'site/fonts/OFL.txt',
    *('site/words/' + word + '.mp3' for word in WORD_AUDIO),
    'site/art/lake.webp', 'site/art/threads.webp', 'site/art/ro-wa.webp', 'site/notices.txt',
}
# Files linked from the original lessons and their notes, outside the main shelf.
SUPPORT = {
    'studio/inventory.py',
    *('code/examples/' + name + '.aru' for name in
      'afterthought chorus company contact echo growth listen love paper seed stars'.split()),
}


def regular(name):
    """Only indexed, normal files within Aru. Never follow links, even on a parent."""
    path = ROOT / name
    return (not Path(name).is_absolute() and path.is_relative_to(ROOT) and '..' not in path.parts and path.resolve() == path
            and path.is_file() and path.stat().st_size > 0)


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def read_table(name, columns):
    with (ROOT / name).open(encoding='utf-8-sig', newline='') as stream:
        lines = csv.reader(stream, delimiter='\t')
        next(lines)
        return [dict(zip(columns, line, strict=True)) for line in lines if line]


def read_notes():
    entries = []
    for path in sorted((ROOT / 'updates').glob('*.json')):
        if not re.fullmatch('[a-z][a-z0-9-]{0,40}', path.stem) or not regular('updates/' + path.name):
            raise ValueError(f'Check the update filename in {path.name}.')
        notes = read_json(path)
        if not isinstance(notes, list):
            raise ValueError(f'{path.name} must contain an array of notes.')
        for note in notes:
            if not isinstance(note, dict) or not all(isinstance(note.get(key), str) and note[key].strip()
                                                     for key in ('file', 'title', 'note', 'date')):
                raise ValueError(f'Each entry in {path.name} needs a file, title, note and date.')
            name = note['file']
            if (not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9 _-]{0,119}\.[a-zA-Z0-9]+', name)
                    or name.lower() == 'index.html' or Path(name).suffix.lower() not in TYPES
                    or not regular(name)):
                raise ValueError(f'Expected a finished Aru file in {path.name}, got {name!r}.')
            dt = datetime.fromisoformat(note['date'].replace('Z', '+00:00'))
            if dt.tzinfo is None:
                raise ValueError(f'Include the timezone in {path.name}.')
            if len(note['title']) > 140 or len(note['note']) > 800:
                raise ValueError(f'Please shorten the entry in {path.name}.')
            entries.append(dict(thread=path.stem, file=name, title=note['title'], note=note['note'],
                                date=dt.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')))
    return sorted(entries, key=lambda x: x['date'], reverse=True)


def read_letters():
    # Use the masters so a revised letter, recording or stroke is immediately shared.
    lang = runpy.run_path(str(STUDIO / 'language.py'))
    strokes = runpy.run_path(str(STUDIO / 'strokes.py'))
    glyphs = runpy.run_path(str(STUDIO / 'letters.py'))['letters']
    sounds = read_json(STUDIO / 'clips.json')
    result = []
    for key, clip in zip(lang['ORDER'], sounds[:len(lang['ORDER'])], strict=True):
        if key != clip['key'] or not re.fullmatch(r'voice-\d+\.mp3', clip['file']):
            raise ValueError('The alphabet and recordings do not agree.')
        sound = 'studio/sounds/' + clip['file']
        if not regular(sound):
            raise ValueError(f'Missing recording {key}.')
        result.append(dict(key=key, **lang['LETTERS'][key], name=clip['name'], sound=sound,
                           strokes=strokes['PENCIL'][key], dot=strokes['DOTS'].get(key),
                           width=glyphs[key][0], author=clip['author']))
    return result


def read_cues(path):
    def seconds(stamp):
        h, m, s = stamp.replace(',', '.').split(':')
        return round(int(h) * 3600 + int(m) * 60 + float(s), 3)
    result = []
    for block in re.split(r'\n\s*\n', path.read_text(encoding='utf-8-sig').strip()):
        _, times, *text = block.splitlines()
        start, end = times.split(' --> ')
        a, b = seconds(start), seconds(end)
        if not 0 <= a < b or not text:
            raise ValueError(f'Invalid cue in {path.name}.')
        result.append([a, b, '\n'.join(text)])
    return result


@lru_cache(maxsize=256)
def probe(name, fingerprint):
    if not shutil.which('ffprobe'):
        info = SITE / 'media.json'
        return read_json(info).get(name, {}) if info.exists() else {}
    raw = subprocess.check_output(['ffprobe', '-v', 'error', '-of', 'json', '-show_entries',
                                   'format=duration:chapter=start_time:chapter_tags=title', ROOT / name],
                                  timeout=15)
    data = json.loads(raw)
    chapters = [[float(c['start_time']), c['tags']['title']] for c in data.get('chapters', [])
                if c.get('tags', {}).get('title')]
    return dict(duration=round(float(data['format']['duration']), 3), chapters=chapters)


@lru_cache(maxsize=1024)
def content_key(name, size, modified_ns):
    # A Git checkout resets mtimes. Identical editions should keep the same revision.
    digest = hashlib.sha256()
    with (ROOT / name).open('rb') as stream:
        while chunk := stream.read(1024 * 1024):
            digest.update(chunk)
    return digest.hexdigest()[:16]


def file_info(name):
    stat = (ROOT / name).stat()
    return dict(file=name, size=stat.st_size, fingerprint=content_key(name, stat.st_size, stat.st_mtime_ns))


def resource(thread, name, title, note, *extras):
    path = Path(name)
    kind = TYPES[path.suffix.lower()]
    if kind == 'Film':
        subtitles = path.with_suffix('.srt')
        if not regular(str(subtitles)) and path.stem.endswith('-Phone'):
            subtitles = path.with_name(path.stem.removesuffix('-Phone') + '.srt')
        extras = [str(subtitles), *extras]
    elif path.suffix == '.mp3':
        extras = [str(path.with_suffix('.wav')), *extras]
        if name == 'Lakeshore.mp3':
            extras.append('Lakeshore.srt')
    elif path.suffix == '.ttf':
        extras = [str(path.with_suffix('.woff2')), *extras]
    links = [file_info(file) for file in dict.fromkeys(extras) if regular(file)]
    item = dict(thread=thread, **file_info(name), title=title, note=note, kind=kind, extras=links)
    if kind in ('Film', 'Audio'):
        item.update(probe(name, item['fingerprint']))
        sub = next((i['file'] for i in links if i['file'].endswith('.srt')), None)
        if sub:
            item['cues'] = read_cues(ROOT / sub)
        poster = f'site/stills/{path.stem}.webp'
        if kind == 'Film' and regular(poster):
            item['poster'] = poster
    if kind == 'Notes':
        item['text'] = (ROOT / name).read_text(encoding='utf-8')
    return item


def catalog():
    updates = read_notes()
    entries = {}
    for branch, rows in read_json(SITE / 'collection.json').items():
        for row in rows:
            if regular(row[0]):
                entries[row[0]] = (branch, *row)
    # A new release needs only a note. Keep the descriptive shelf titles for older work.
    for entry in updates:
        entries.setdefault(entry['file'], (entry['thread'], entry['file'], entry['title'], entry['note']))

    # Drafts and practice sheets remain independently downloadable. A spelling in
    # the starter list always takes precedence over an earlier proposed version.
    words = read_table('Words.tsv', ('key', 'en', 'form', 'ipa'))
    keys = {word['key'] for word in words}
    drafts = read_table('Aru-drafts.tsv', ('key', 'en', 'form', 'ipa', 'group', 'parts', 'reminder', 'source'))
    proposals = [word for word in drafts if word['key'] not in keys]
    for word in words + proposals:
        if word['key'] in WORD_AUDIO:
            word['recorded'] = True
    columns = ('lesson', 'key', 'en')
    readings = read_table('Readings.tsv', columns)
    practice = read_table('Aru-practice.tsv', columns)
    result = dict(items=[resource(*values) for values in entries.values()], updates=updates,
                  letters=read_letters(), words=words, proposals=proposals, readings=readings + practice)
    if not result['words'] or not result['readings']:
        raise ValueError('The word and reading lists must both be populated.')
    result['revision'] = hashlib.sha256(encode(result)).hexdigest()[:16]
    return result


def public_files(data):
    files = SHELL | SUPPORT | {letter['sound'] for letter in data['letters']}
    for item in data['items']:
        files.add(item['file'])
        files.update(link['file'] for link in item['extras'])
        if 'poster' in item:
            files.add(item['poster'])
    return files


def encode(data):
    return json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c').encode()


def refresh():
    data = catalog()
    script = b'window.aruCatalog=' + encode(data) + b';\n'
    # Keep the last complete snapshot available to both offline readers and the live site.
    signal = encode({'revision': data['revision']}) + b'\n'
    for dest, content in ((OUTPUT, script), (VERSION, signal)):
        if not dest.exists() or dest.read_bytes() != content:
            with tempfile.TemporaryDirectory(dir=SITE) as temp:
                path = Path(temp) / dest.name
                path.write_bytes(content)
                path.replace(dest)
    return data


def package(data):
    folder = ROOT / 'exports.local'
    folder.mkdir(exist_ok=True)
    target = folder / 'Aru-website.zip'
    with tempfile.TemporaryDirectory(dir=folder) as temp:
        dest = Path(temp) / target.name
        with zipfile.ZipFile(dest, 'w') as archive:
            for file in sorted(public_files(data)):
                if not regular(file):
                    raise ValueError('Missing website file ' + file)
                compress = (zipfile.ZIP_DEFLATED if file.endswith(('.html', '.js', '.css', '.tsv', '.md',
                                                                  '.json', '.srt', '.txt', '.wav'))
                            else zipfile.ZIP_STORED)
                archive.write(ROOT / file, 'Aru/' + file, compress)
        with zipfile.ZipFile(dest) as archive:
            invalid = archive.testzip()
            if invalid:
                raise ValueError('Could not verify ' + invalid)
        dest.replace(target)
    print(f'{target} · {target.stat().st_size/1e6:.1f} MB')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--dist', action='store_true', help='copy the web release to dist')
    args.add_argument('--pack', action='store_true', help='also make the complete offline website zip')
    options = args.parse_args()
    try:
        index = refresh()
        print('Aru · ' + ' · '.join(f'{len(index[key])} {key}' for key in
                                    ('items', 'updates', 'letters', 'words', 'proposals', 'readings')))
        if options.dist:
            dest = ROOT / 'dist'
            if dest.is_symlink() or (dest.exists() and not (dest / '.aru-build').is_file()):
                sys.exit('Please choose a fresh output directory for Aru.')
            if dest.exists():
                shutil.rmtree(dest)
            dest.mkdir()
            (dest / '.aru-build').touch()
            for name in sorted(public_files(index)):
                if not regular(name):
                    raise ValueError(f'Missing website file {name}')
                path = dest / name
                path.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(ROOT / name, path)
        if options.pack:
            package(index)
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        sys.exit(f'Aru refresh failed. {error}')
