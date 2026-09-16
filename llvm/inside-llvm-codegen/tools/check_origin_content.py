#!/usr/bin/env python3
"""Compare each origin page with PDF glyph counts outside preserved figures.

This detects character loss, not reading-order or semantic errors. The figure,
 table and math inventories were separately checked on rendered source pages.
Requires pdfplumber and Pillow, like extract_book.py.
"""
from pathlib import Path
from collections import Counter
import hashlib
import html
import json
import re
import sys

import pdfplumber
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PDF = ROOT / 'pdf/inside-llvm-codegen.pdf'
INVENTORIES = {kind: json.loads((ROOT / f'tools/{kind}-regions.json').read_text())
               for kind in ('figure', 'table', 'math')}
FIGURE_COUNTS = {'1': 6, '2': 17, '3': 10, '4': 7, '5': 12, '6': 2, '7': 30,
                 '8': 32, '9': 16, '10': 50, '11': 56, '12': 7, '13': 6,
                 'A': 10, 'B': 2, 'C': 4}
TABLE_COUNTS = {'3': 5, '4': 3, '7': 3, '8': 48, '10': 8, '11': 1, 'B': 1}
LISTING_COUNTS = {'1': 3, '2': 17, '3': 8, '4': 1, '5': 3, '6': 21, '7': 35,
                  '8': 14, '9': 18, '10': 33, '11': 11, '12': 8, '13': 1,
                  'A': 12, 'C': 1}


def normalized(text):
    for a, b in [('ﬁ', 'fi'), ('ﬂ', 'fl'), ('ﬀ', 'ff'), ('ﬃ', 'ffi'), ('ﬄ', 'ffl')]:
        text = text.replace(a, b)
    return ''.join(c for c in text if not c.isspace() and ord(c) >= 32)


def main():
    errors = []
    pages = {}
    for path in sorted((ROOT / 'origin').glob('inside-llvm-codegen-*.md')):
        for match in re.finditer(r'<!-- PDF page (\d+);.*?-->\n(.*?)(?=<!-- PDF page|\Z)', path.read_text(), re.S):
            n = int(match[1])
            if n in pages:
                errors.append(f'duplicate page {n}')
            pages[n] = match[2]
    if sorted(pages) != list(range(1, 436)):
        errors.append('expected page markers 1..435')
    for kind, maxima in [('figure', FIGURE_COUNTS), ('table', TABLE_COUNTS)]:
        expected = {f'{ch}-{i}' for ch, count in maxima.items() for i in range(1, count + 1)}
        actual = {a['id'] for a in INVENTORIES[kind].values()}
        if actual != expected:
            errors.append(f'{kind} numbering differs: {sorted(expected ^ actual)}')
    for kind, items in INVENTORIES.items():
        for name, item in items.items():
            text = pages.get(item['page'], '')
            embeds = re.findall(r'!\[[^\]\n]*\]\(assets/figures/([^)]*)\)', text)
            if embeds.count(name) != 1:
                errors.append(f'{name}: expected one embed on page {item["page"]}')
            path = ROOT / 'origin/assets/figures' / name
            if not path.exists():
                errors.append(f'{name}: missing asset')
                continue
            box = item['box']
            size = (box[2] - box[0], box[3] - box[1])
            if item['rotate'] % 180:
                size = size[::-1]
            with Image.open(path) as im:
                if im.size != size:
                    errors.append(f'{name}: dimensions {im.size} != {size}')
                im.verify()
    expected = {f'{ch}-{i}' for ch, count in LISTING_COUNTS.items() for i in range(1, count + 1)}
    listing_ids = re.findall(r'^\*\*代码清单\s*([\dABC]+-\d+)\b', '\n'.join(pages.values()), re.M)
    if set(listing_ids) != expected or len(listing_ids) != sum(LISTING_COUNTS.values()):
        errors.append(f'listing captions: missing {sorted(expected - set(listing_ids))}; count {len(listing_ids)} != {sum(LISTING_COUNTS.values())}')
    missing_pages = []
    with pdfplumber.open(PDF) as pdf:
        for n in range(14, 432):
            page = pdf.pages[n - 1].crop((190, 204, 632, 789))
            boxes = [a['box'] for a in INVENTORIES['figure'].values() if a['page'] == n]
            def in_figure(c):
                x = ((c['x0'] + c['x1']) / 2 - 190) * 2.5
                y = ((c['top'] + c['bottom']) / 2 - 204) * 2.5
                return any(b[0] <= x <= b[2] and b[1] <= y <= b[3] for b in boxes)
            source = ''.join(c['text'] for c in page.chars if not in_figure(c))
            # Images do not count as body text; decode Markdown HTML escaping.
            body = re.sub(r'!\[[^\]\n]*\]\([^)]*\)', '', pages.get(n, ''))
            missing = Counter(normalized(source)) - Counter(normalized(html.unescape(body)))
            if missing:
                missing_pages.append({'pdf_page': n, 'characters': dict(missing)})
            pdf.pages[n - 1].close()
    if missing_pages:
        errors.append(f'{len(missing_pages)} pages have missing PDF characters')
    report = {'source_sha256': hashlib.sha256(PDF.read_bytes()).hexdigest(),
              'page_markers': len(pages), 'body_pages_compared': 418,
              'numbered_figures': 267, 'figure_images': len(INVENTORIES['figure']),
              'numbered_tables': 69, 'table_images': len(INVENTORIES['table']),
              'math_reference_images': len(INVENTORIES['math']),
              'listing_captions': len(listing_ids), 'missing_characters': missing_pages,
              'errors': errors,
              'scope': 'Glyph-frequency preservation outside checked figure crops; not proof of reading order, mathematical transcription or technical correctness. Table text remains searchable; original table/math geometry is embedded.'}
    (ROOT / 'review/origin-content-validation.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return bool(errors)


if __name__ == '__main__':
    sys.exit(main())
