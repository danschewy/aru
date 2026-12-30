"""Copy an approved Aru edition to the separate website checkout. No git operations."""
from argparse import ArgumentParser
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile

from refresh import ROOT, SITE, SHELL, SYLLABLES, catalog, public_files, regular

GENERATED = {'site/aru.js', 'site/notices.txt', 'site/catalog.js', 'site/version.json'}
SOURCE = {
    'site/share.html', 'site/share.mjs', 'site/art/share.webp',
    'site/collection.json', 'site/tsconfig.json', 'site/build.mjs', 'site/refresh.py',
    'site/serve.py', 'site/edition.py', 'site/art/README.md', 'updates/README.md',
    'studio/language.py', 'studio/letters.py', 'studio/strokes.py', 'studio/clips.json', 'studio/captions.py',
    'studio/count/arithmetic.mjs', 'studio/count/exact.mjs', 'studio/count/polynomial.mjs',
    'code/values.mjs', 'code/parser.mjs', 'code/runtime.mjs',
}
CACHE = SITE / 'web.local'
SONG_FILMS = {'Ro-wa.mp4', 'Mi-gu.mp4', 'Mi-gu-electronic.mp4', 'Mi-gu-Phone.mp4'}


def web_movie(name):
    """Lower streaming cost without touching a master, changing the sound or losing captions."""
    src = ROOT / name
    before = src.stat()
    if before.st_size < 18_000_000 or name == 'Aru-course.mp4':
        return src
    CACHE.mkdir(exist_ok=True)
    target = CACHE / name
    if target.exists() and target.stat().st_mtime_ns == before.st_mtime_ns:
        return target
    print(f'Preparing {name} for the web', flush=True)
    with tempfile.TemporaryDirectory(dir=CACHE) as folder:
        output = Path(folder) / name
        subprocess.run([
            'ffmpeg', '-v', 'error', '-nostdin', '-threads', '2', '-filter_threads', '1',
            '-i', src, '-map', '0:v:0', '-map', '0:a?', '-map', '0:s?', '-map_chapters', '0',
            '-vf', "scale=w='min(iw,1600)':h='min(ih,1600)':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos",
            '-c:v', 'libx264', '-threads', '4', '-crf', '21', '-preset', 'medium', '-pix_fmt', 'yuv420p',
            '-c:a', 'copy', '-c:s', 'copy', '-movflags', '+faststart', output], check=True)
        if output.stat().st_size > before.st_size:
            shutil.copyfile(src, output)
        if name in SONG_FILMS:
            # The lyrics are already timed and drawn into the picture. FFmpeg
            # can re-enable its first text track even when copying it verbatim.
            runpy.run_path(str(ROOT / 'studio/captions.py'))['optional_captions'](output)
        shutil.copystat(src, output)
        if src.stat().st_mtime_ns != before.st_mtime_ns:
            raise ValueError(f'{name} changed during encoding. Run the transfer again.')
        output.replace(target)
    return target


def release_files(data, thread, include=()):
    notes = [u for u in data['updates'] if u['thread'] == thread]
    if not notes:
        raise ValueError(f'No release notes for {thread!r}.')
    selected = {u['file'] for u in notes} | set(include)
    items = [i for i in data['items'] if i['file'] in selected]
    unknown = selected - {i['file'] for i in items}
    if unknown:
        raise ValueError(f'Expected a published resource, got {sorted(unknown)}.')
    files = {f'updates/{thread}.json'}
    if thread == 'music':
        files.update(SYLLABLES)
        if 'Ro-wa.mp3' in selected:
            files.add('site/art/ro-wa.webp')
    for item in items:
        files.add(item['file'])
        files.update(link['file'] for link in item['extras'])
        if 'poster' in item:
            files.add(item['poster'])
    return files


def transfer(checkout, movies_only=False, sources=False, thread=None, include=()):
    data = catalog()
    if thread:
        names = release_files(data, thread, include)
    else:
        names = public_files(data) - GENERATED
        names |= {f"updates/{u['thread']}.json" for u in data['updates']}
        if sources:
            names |= SOURCE
            for pattern in ('site/src/*.ts', 'site/src/*.tsx', 'site/tests/*.py', 'site/tests/*.mjs'):
                names.update(str(path.relative_to(ROOT)) for path in ROOT.glob(pattern))
        else:
            names -= SHELL
    for name in sorted(names):
        if movies_only and not name.endswith('.mp4'):
            continue
        if not regular(name):
            raise ValueError(f'No ready source for {name}')
        src = web_movie(name) if name.endswith('.mp4') else ROOT / name
        if src.stat().st_size >= 95_000_000:
            raise ValueError(f'Optimize {name} before committing it.')
        dest = checkout / name
        if dest.resolve() != dest or not dest.is_relative_to(checkout):
            raise ValueError(f'Invalid destination for {name}')
        dest.parent.mkdir(exist_ok=True, parents=True)
        if not dest.exists() or dest.stat().st_mtime_ns != src.stat().st_mtime_ns or dest.stat().st_size != src.stat().st_size:
            shutil.copy2(src, dest)
    if not movies_only:
        info = checkout / 'site' / 'media.json'
        if info.resolve() != info:
            raise ValueError('Expected a regular media file.')
        metadata = json.loads(info.read_text()) if thread and info.is_file() else {}
        for item in data['items']:
            if item['kind'] in ('Film', 'Audio') and item['file'] in names:
                if not item.get('duration'):
                    raise ValueError('Install ffprobe to prepare new audio or films.')
                metadata[item['file']] = {k: item[k] for k in ('duration', 'chapters') if k in item}
        info.parent.mkdir(parents=True, exist_ok=True)
        info.write_text(json.dumps(metadata, ensure_ascii=False, indent=2, sort_keys=True) + '\n')
        print(f"Prepared {len(names)} files. Check the changes in the website checkout.")


if __name__ == '__main__':
    args = ArgumentParser(description=__doc__)
    args.add_argument('checkout', type=Path)
    args.add_argument('--movies-only', action='store_true')
    args.add_argument('--sources', action='store_true', help='include the website source code')
    args.add_argument('--thread', help='transfer one thread’s notes and the resources they name')
    args.add_argument('--include', action='append', default=[], help='another catalog entry for --thread')
    opts = args.parse_args()
    if opts.sources and opts.thread:
        args.error('Choose the full website source or a single thread.')
    if opts.include and not opts.thread:
        args.error('--include requires --thread.')
    destination = opts.checkout.resolve()
    if destination == ROOT or not (destination / '.git').is_dir():
        args.error('Choose the separate Aru website repository.')
    transfer(destination, opts.movies_only, opts.sources, opts.thread, opts.include)
