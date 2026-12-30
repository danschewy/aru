"""Reproduce the two inventory checks. Downloads only on explicit invocation."""
import csv
import hashlib
import pathlib
import sys
import urllib.request
from collections import Counter, defaultdict

ROOT = 'https://raw.githubusercontent.com/'
C = ROOT + 'concepticon/concepticon-data/v3.4.0/concepticondata/'
P = ROOT + 'phoible/dev/v2.0/data/'
FILES = {
    'concepticon.tsv': (C, 'f96a72b8dc18053098378cee1e18b13ba923d3380340b4164e8a7db415c5d4b8'),
    'conceptlists.tsv': (C, 'edb8e262c18c4921f1c75eea3e33d988f3f0ba2edc9abec4374787102829017d'),
    'phoible.csv': (P, 'cc19b7a15b7614f6c10d359cb62fbbf8692da46aef53feb1de09a561e336b618'),
}

def read(folder, name):
    url, digest = FILES[name]
    path = folder / name
    if not path.exists():
        with urllib.request.urlopen(url + name, timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f'Unexpected download for {name}')
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Unexpected local version of {name}')
    with path.open(encoding='utf-8', newline='') as source:
        yield from csv.DictReader(source, delimiter=',' if name.endswith('.csv') else '\t')

def measure(folder):
    folder.mkdir(exist_ok=True, parents=True)
    years = [int(row['YEAR']) for row in read(folder, 'conceptlists.tsv')]
    fields = Counter(r['SEMANTICFIELD'] for r in read(folder, 'concepticon.tsv')
                     if not r['REPLACEMENT_ID'])
    print(f'{len(years)} list records, {min(years)}–{max(years)}')
    print(f'{sum(fields.values())} unreplaced concept sets, {len(fields)} fields')
    for field, n in fields.most_common():
        print(f'{n:>5}  {field}')
    sounds = defaultdict(set)
    vowels = defaultdict(set)
    for row in read(folder, 'phoible.csv'):
        if row['SegmentClass'] in ('consonant', 'vowel'):
            key = row['Phoneme']
            sounds[row['InventoryID']].add(key)
            if row['SegmentClass'] == 'vowel':
                vowels[key].add(row['InventoryID'])
    counts = Counter(phone for inventory in sounds.values() for phone in inventory)
    print(f'{len(sounds)} inventories. Top five exact vowels by inventory presence')
    print(sorted(((len(ids), v) for v, ids in vowels.items()), reverse=True)[:5])
    print('All five', sum(set('iueoa') <= inv for inv in sounds.values()))
    print('All three', sum(set('iua') <= inv for inv in sounds.values()))
    print('Aru letter targets, using IPA ɡ, j and ɾ for the keys g, y and r')
    print('  '.join(f'{s} {counts[s]}' for s in 'ieaouktpfsɡdbvzmnhxwljɾ'))
    assert (len(years), sum(fields.values()), len(fields), len(sounds)) == (466, 3975, 24, 3020)
    assert sum(set('iueoa') <= inv for inv in sounds.values()) == 1443

if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('Usage: python inventory.py <local data cache directory>')
    measure(pathlib.Path(sys.argv[1]))
