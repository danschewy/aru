"""Release checks that only need Python's standard library."""
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import struct
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import unquote, urlsplit
import wave
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import refresh
from edition import release_files
from serve import byte_range


class LocalLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.files = set()

    def handle_starttag(self, tag, attrs):
        if tag in ('a', 'img', 'video', 'audio', 'source', 'link', 'track', 'iframe', 'object', 'script'):
            for key, value in attrs:
                if key in ('data', 'href', 'src', 'poster') and value and not value.startswith(('data:', '#')):
                    url = urlsplit(value)
                    if not url.scheme and not url.netloc and url.path:
                        self.files.add(unquote(url.path))


class SiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = refresh.catalog()
        cls.files = refresh.public_files(cls.catalog)
        cls.items = {i['file']: i for i in cls.catalog['items']}

    def test_share_preview(self):
        html = (refresh.ROOT / 'index.html').read_text(encoding='utf-8')
        meta = dict(re.findall(r'<meta (?:name|property)="([^"]+)" content="([^"]+)"', html))
        self.assertEqual(meta['og:url'], 'https://aru.dance/')
        self.assertIn(f'<link rel="canonical" href="{meta["og:url"]}">', html)
        self.assertEqual(meta['og:image'], meta['og:url'] + 'og.png')
        self.assertEqual(meta['twitter:image'], meta['og:image'])
        self.assertEqual(meta['twitter:card'], 'summary_large_image')
        self.assertIn('og.png', self.files)
        self.assertEqual(meta['og:image:type'], 'image/png')
        self.assertTrue(meta['og:image:alt'])
        header = (refresh.ROOT / 'og.png').read_bytes()[:24]
        self.assertEqual(header[:8], b'\x89PNG\r\n\x1a\n')
        dims = struct.unpack('>II',header[16:24])
        self.assertEqual(dims, (1200,630))
        self.assertEqual(dims, (int(meta['og:image:width']),int(meta['og:image:height'])))

    def test_available_material(self):
        for name in sorted(self.files - {'site/aru.js', 'site/catalog.js', 'site/notices.txt', 'site/version.json'}):
            self.assertTrue(refresh.regular(name), name)
        self.assertTrue({'Start.html', 'Aru.mp4', 'Write.html', 'Numbers.html', 'Se-ro.html',
                         'Program.html', 'Lakeshore.mp3', 'Aru-Open.ttf'} <= self.items.keys())
        self.assertEqual(len(self.items), len(self.catalog['items']))
        self.assertTrue({'language', 'numbers', 'music', 'code'} <= {i['thread'] for i in self.items.values()})
        self.assertFalse(any(name.startswith(('updates/', 'site/src/')) or name.endswith(('.dat', '.latents', '.local'))
                             for name in self.files))

    def test_mathematics(self):
        names = release_files(self.catalog, 'numbers', ['Math-Phone.mp4', 'Curve-Phone.mp4'])
        self.assertTrue({'Math.html','Math.pdf'} <= names)
        for stem in ('Math','Curve'):
            wide = self.items[stem+'.mp4']
            phone = self.items[stem+'-Phone.mp4']
            self.assertTrue({wide['file'], phone['file'], stem+'.srt'} <= names)
            self.assertEqual(wide['chapters'], phone['chapters'])
            self.assertEqual(wide['cues'], phone['cues'])
            self.assertAlmostEqual(wide['duration'], phone['duration'], delta=.025)
            for item in (wide,phone):
                self.assertEqual(item['thread'],'numbers')
                self.assertIn(item['poster'], names)
                self.assertIn(stem+'.srt', [f['file'] for f in item['extras']])

    def test_update_links(self):
        latest = self.catalog['updates']
        self.assertEqual(latest, sorted(latest, key=lambda x: x['date'], reverse=True))
        self.assertEqual(len({(v['date'], v['file'], v['thread']) for v in latest}), len(latest))
        for note in latest:
            self.assertIn(note['file'], self.items)

    def test_language_data(self):
        letters = self.catalog['letters']
        keys = {entry['key'] for entry in self.catalog['words']}
        self.assertEqual(len(keys), len(self.catalog['words']))
        self.assertTrue({'wa', 'he', 'la-ho', 'wa-ta', 'he-pe-hi', 'la-da-mi', 'la-da-so', 'mi-ki', 'mi-gu'} <= keys)
        self.assertEqual(len(letters), 23)
        self.assertEqual(len(set(l['key'] for l in letters)), len(letters))
        self.assertTrue(all(l['strokes'] and l['sound'] in self.files for l in letters))
        self.assertTrue(all(word['ipa'] and word['en'] for word in self.catalog['words']))

    def test_field_lessons(self):
        names = release_files(self.catalog, 'language')
        self.assertTrue({'Two-questions.html', 'One-circle.html', 'The-last-piece.html',
                         'Changing-things.html', 'Aru-in-circles.pdf', 'Aru-in-circles.zip', 'Aru-practice.tsv',
                         'Aru-drafts.tsv', 'Fruit-and-seed.wav', 'Fruit-and-seed.mp3'} <= names)
        main = {w['key'] for w in self.catalog['words']}
        drafts = self.catalog['proposals']
        keys = main | {w['key'] for w in drafts}
        self.assertEqual(len(keys), len(main) + len(drafts))
        self.assertTrue({'la-do', 'mi-a', 'ge-ti', 'sa-ma'} <= keys)
        used = {k for line in self.catalog['readings']
                for k in re.findall(r'[a-z]+(?:-[a-z]+)*', line['key'])}
        for w in drafts:
            with self.subTest(word=w['key']):
                self.assertEqual(w['form'], 'proposal')
                self.assertIn(w['source'], self.items)
                self.assertIn(w['key'], used)
                self.assertTrue(w['ipa'] and w['en'] and w['reminder'])
                parts = w['parts'].split(' · ')
                self.assertEqual(w['key'], '-'.join(parts))
                self.assertTrue(set(parts) <= keys)
        recorded = {w['key'] for w in self.catalog['words'] + drafts if w.get('recorded')}
        self.assertTrue({'la-do', 'la-ru', 'ba-wa', 'ya-wa', 'ba-la'} <= recorded)
        for word in recorded:
            self.assertIn(f'site/words/{word}.mp3', self.files)

    def test_field_archive(self):
        editions = {'Aru-in-circles.pdf', 'Two-questions.html', 'One-circle.html',
                    'Changing-things.html', 'The-last-piece.html', 'Aru-drafts.tsv',
                    'Aru-practice.tsv', 'Words.tsv', 'Readings.tsv', 'Fruit-and-seed.mp3',
                    'Fruit-and-seed.wav'}
        files = editions | {'Start-here.html', 'About.txt', 'Fraunces-OFL.txt'}
        with zipfile.ZipFile(refresh.ROOT / 'Aru-in-circles.zip') as archive:
            self.assertIsNone(archive.testzip())
            self.assertCountEqual(archive.namelist(), ('Aru in circles/' + f for f in files))
            # The starter edition may change independently of the snapshot.
            for f in editions - {'Words.tsv', 'Readings.tsv'}:
                self.assertTrue(archive.read('Aru in circles/' + f) == (refresh.ROOT / f).read_bytes(), f)

    def test_tide(self):
        editions = ['Ro-wa.mp3', 'Ro-wa-instrumental.mp3', 'Ro-wa.pdf', 'Ro-wa.md']
        names = release_files(self.catalog, 'music', editions)
        self.assertTrue({'Ro-wa.mp4', 'Ro-wa.srt', 'site/art/ro-wa.webp',
                         'Ro-wa.wav', 'Ro-wa-instrumental.wav', 'site/stills/Ro-wa.webp',
                         'Ro-wa.musicxml', 'Ro-wa.mid', *editions} <= names)
        film = self.items['Ro-wa.mp4']
        self.assertGreater(len(film['cues']), 60)
        self.assertEqual(self.items['Ro-wa.mp3']['cues'], film['cues'])
        self.assertIn('gi bo u.', next(text for a, b, text in film['cues'] if a < 130 < b))
        self.assertTrue(any('Lead' in text and 'Choir' in text for _, _, text in film['cues']))
        for file in editions[:2]:
            song = self.items[file]
            self.assertAlmostEqual(song['duration'], film['duration'], delta=.08)
            self.assertEqual(song['chapters'], film['chapters'])
            self.assertEqual(song['chapters'], sorted(song['chapters']))
            with wave.open(str(refresh.ROOT / file.replace('.mp3', '.wav'))) as audio:
                self.assertEqual((audio.getnchannels(), audio.getsampwidth()), (2, 3))
                self.assertAlmostEqual(audio.getnframes() / audio.getframerate(), film['duration'], delta=.02)

    def test_music_clips(self):
        lines = [text.splitlines()[0] for _, _, text in self.items['Mi-gu.mp4']['cues'] if '\n' in text]
        self.assertEqual(len(lines), 22)
        self.assertEqual(len(refresh.SYLLABLES), 88)
        for i, line in enumerate(lines, 1):
            name = f'site/syllables/{i:02}'
            parts = []
            for j, _ in enumerate(re.findall('[a-z]+', line), 1):
                clip = f'{name}-{j}.wav'
                self.assertIn(clip, self.files)
                with wave.open(str(refresh.ROOT / clip)) as src:
                    self.assertEqual((src.getframerate(),src.getnchannels(),src.getsampwidth()),(24000,1,2))
                    self.assertGreater(src.getnframes(), 4000)
                    parts.append(src.readframes(src.getnframes()))
            self.assertIn(name + '.wav', self.files)
            with wave.open(str(refresh.ROOT / (name + '.wav'))) as src:
                # The one-by-one exercise must play every single clip in order.
                self.assertEqual(src.readframes(src.getnframes()), bytes(7680*2).join(parts))

    def test_media(self):
        for item in self.items.values():
            if item['kind'] not in ('Film', 'Audio'):
                continue
            with self.subTest(name=item['file']):
                self.assertGreater(item.get('duration', 0), 0)
                cues = item.get('cues', [])
                if item['kind'] == 'Film' or item['file'] == 'Lakeshore.mp3':
                    self.assertTrue(cues)
                last = -1
                for a, b, text in cues:
                    self.assertTrue(last <= a < b <= item['duration'] + .25)
                    self.assertTrue(text.strip())
                    last = a

    def test_lesson_dependencies(self):
        for name in self.files:
            if name.endswith('.html'):
                parser = LocalLinks()
                parser.feed((refresh.ROOT / name).read_text(encoding='utf-8'))
                for link in parser.files:
                    self.assertIn(link.removeprefix('./'), self.files, name)
            if name.endswith('.md'):
                doc = (refresh.ROOT / name).read_text(encoding='utf-8')
                for target in re.findall(r'\]\(([^ )]+)', doc):
                    url = urlsplit(target)
                    if not url.scheme and url.path:
                        path = (refresh.ROOT / Path(name).parent / unquote(url.path)).resolve()
                        self.assertIn(str(path.relative_to(refresh.ROOT)), self.files, name)

    def test_desktop_archive(self):
        with zipfile.ZipFile(refresh.ROOT / 'Aru-Code.zip') as archive:
            self.assertIsNone(archive.testzip())
            for file in archive.namelist():
                self.assertFalse(set(Path(file).parts) & {'..', '.git', '.env', 'node_modules'})
                self.assertFalse(file.startswith('/'))

    def test_single_thread_release(self):
        names = release_files(self.catalog, 'numbers')
        self.assertIn('updates/numbers.json', names)
        self.assertIn('Numbers.mp4', names)
        self.assertIn('Numbers.srt', names)
        self.assertNotIn('updates/music.json', names)
        self.assertNotIn('Program.html', names)
        self.assertIn('Music.md', release_files(self.catalog, 'music', ['Music.md']))
        with self.assertRaises(ValueError):
            release_files(self.catalog, 'numbers', ['.env'])
        with self.assertRaises(ValueError):
            release_files(self.catalog, 'unknown-thread')

    def test_media_fallback(self):
        if not (refresh.SITE / 'media.json').is_file():
            self.skipTest('Metadata is bundled with the web edition.')
        with patch.object(refresh.shutil, 'which', return_value=None):
            for file, item in self.items.items():
                if item['kind'] not in ('Film', 'Audio'):
                    continue
                metadata = refresh.probe(file, 'build-without-ffprobe')
                self.assertAlmostEqual(metadata['duration'], item['duration'], delta=.25, msg=file)
                self.assertEqual(metadata.get('chapters'), item.get('chapters'), file)

    def test_embedding_is_safe(self):
        text = {'title': '</script><img src=x>', 'name': 'Aru · ɾ'}
        encoded = refresh.encode(text)
        self.assertNotIn(b'<', encoded)
        self.assertEqual(json.loads(encoded), text)

    def test_byte_ranges(self):
        self.assertEqual(byte_range('bytes=0-0', 100), (0, 0))
        self.assertEqual(byte_range('bytes=90-', 100), (90, 99))
        self.assertEqual(byte_range('bytes=-10', 100), (90, 99))
        self.assertEqual(byte_range('bytes=15-135', 100), (15, 99))
        self.assertEqual(byte_range('bytes=-135', 100), (0, 99))
        for value in ('bytes=100-', 'bytes=8-3', 'bytes=0-1,4-6', 'bytes=-0', 'bytes=-', 'bad'):
            with self.assertRaises(ValueError):
                byte_range(value, 100)


class NotesTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        (self.root / 'updates').mkdir()
        (self.root / 'Lesson.html').write_text('Ready')
        (self.root / 'index.html').write_text('Home')
        (self.root / 'Draft.html').touch()
        (self.root / 'Link.html').symlink_to(self.root / 'Lesson.html')
        self.notes = self.root / 'updates' / 'notation.json'
        self.note = {'file': 'Lesson.html', 'date': '2026-04-04T10:30:12+02:00', 'title': 'A song', 'note': 'Sing along.'}
        mock = patch.object(refresh, 'ROOT', self.root)
        mock.start()
        self.addCleanup(mock.stop)

    def test_new_thread_and_timezone(self):
        self.notes.write_text(json.dumps([self.note]))
        expected = dict(self.note, date='2026-04-04T08:30:12Z', thread='notation')
        self.assertEqual(refresh.read_notes(), [expected])

    def test_only_finished_files(self):
        for file in ('Draft.html', 'Link.html', 'Missing.html', 'index.html', '../Lesson.html', 'folder/Lesson.html',
                     'https://example.org/Lesson.html', '.env', 'Lesson.html#x', '/tmp/Lesson.html'):
            with self.subTest(file=file), self.assertRaises(ValueError):
                self.notes.write_text(json.dumps([dict(self.note, file=file)]))
                refresh.read_notes()

    def test_atomic_refresh(self):
        script = self.root / 'catalog.js'
        script.write_text('Good version')
        self.notes.write_text('[{"date":')
        with patch.object(refresh, 'OUTPUT', script), self.assertRaises(ValueError):
            refresh.refresh()
        self.assertEqual(script.read_text(), 'Good version')

    def test_invalid_notes(self):
        for note in (None, {}, dict(self.note, note=''), dict(self.note, date='2026-04-04'),
                     dict(self.note, title='x'*141), dict(self.note, date='yesterday')):
            with self.assertRaises(ValueError):
                self.notes.write_text(json.dumps([note]))
                refresh.read_notes()


if __name__ == '__main__':
    unittest.main()
