#!/usr/bin/env python3
"""organicjavaneh.ir — apply the approved category tree and filter attributes (AAT-M4).

Plan + approval: docs/aatilis-panel/plans/ORGANICJAVANEH_SITE.md §2–§3 (Saeed, 1405-08-20).
Idempotent: categories are matched by id (existing) or slug (new); attributes/terms by slug.
Never deletes. Every create/update is journaled (before → after) to
~/داده/organicjavaneh/journal/<timestamp>.json so `--rollback <journal>` can undo it:
updated categories get their old name/slug/parent back, created ones are deleted
(only if they still have no products).

usage: organicjavaneh-categories.py [--dry-run] | --rollback <journal.json>
"""
import json, os, subprocess, sys, time

SITE = 'organicjavaneh.ir'
CLI = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wp-rest.mjs')
JDIR = os.path.expanduser('~/داده/organicjavaneh/journal')
DRY = '--dry-run' in sys.argv


def wp(method, path, body=None):
    args = ['node', CLI, SITE, method, path]
    if body is not None:
        args.append('-')
    r = subprocess.run(args, input=json.dumps(body) if body is not None else None,
                       capture_output=True, text=True, timeout=180)
    if r.returncode != 0:
        raise RuntimeError(f'{method} {path}: {r.stderr.strip()} {r.stdout[:400]}')
    return json.loads(r.stdout) if r.stdout.strip() else None


# (key, name, slug, parent_key, existing_id or None)
TOP = [
    ('O', 'خوراکی‌های ارگانیک و محلی', 'organic-local-food'),
    ('F', 'میوه و محصولات تازه', 'fresh-produce'),
    ('S', 'لوازم‌تحریر و نوشت‌افزار', 'stationery'),
    ('B', 'کتاب و محصولات فرهنگی', 'books-culture'),
    ('G', 'بازی‌های فکری و سرگرمی', 'games-hobbies'),
]
SUBS = [
    # organic — existing categories reparented (ids from the 1405-08-20 backup)
    ('honey', 'عسل و فرآورده‌های طبیعی', 'honey-natural', 'O', 23),
    (None, 'شیرین‌کننده‌های طبیعی', 'natural-sweeteners', 'honey', 32),
    (None, 'خشکبار و مغزها', 'dried-fruits-nuts', 'O', 33),
    (None, 'میوه خشک', 'dried-fruits', 'O', None),
    (None, 'حبوبات و غلات', 'legumes-grains', 'O', 40),
    (None, 'ادویه و چاشنی', 'organic-spices', 'O', 26),
    (None, 'روغن‌های طبیعی خوراکی', 'natural-edible-oils', 'O', None),
    (None, 'محصولات سنتی و محلی', 'traditional-foods', 'O', 34),
    (None, 'تنقلات سالم', 'healthy-snacks', 'O', 39),
    (None, 'صبحانه سالم و مقوی', 'healthy-breakfast', 'O', 29),
    (None, 'لبنیات و تخم‌مرغ', 'dairy-eggs', 'O', 42),
    (None, 'دمنوش و چای گیاهی', 'herbal-tea', 'O', 24),
    (None, 'عرقیجات و نوشیدنی‌های گیاهی', 'herbal-distillates', 'O', 30),
    (None, 'نوشیدنی‌های سالم', 'healthy-drinks', 'O', 41),
    ('H', 'سلامت ارگانیک', 'organic-health', 'O', None),
    (None, 'روغن‌های گیاهی', 'herbal-oils', 'H', 25),
    (None, 'مراقبت پوست و مو', 'natural-skincare', 'H', 31),
    (None, 'آرایشی', 'cosmetics', 'H', 43),
    (None, 'بهداشتی', 'hygiene', 'H', 44),
    (None, 'عطر', 'perfume', 'H', 37),
    (None, 'دارویی', 'herbal-remedies', 'H', 36),
    (None, 'محصولات طبیعی و سلامت', 'natural-wellness', 'H', 27),
    # fresh
    (None, 'میوه‌های فصل', 'seasonal-fruits', 'F', None),
    (None, 'میوه‌های روز', 'daily-fruits', 'F', None),
    (None, 'سبزیجات', 'vegetables', 'F', None),
    (None, 'صیفی‌جات', 'summer-crops', 'F', None),
    (None, 'محصولات باغی', 'orchard-products', 'F', None),
    (None, 'مرکبات', 'citrus', 'F', None),
    (None, 'سبزیجات بسته‌بندی', 'packaged-vegetables', 'F', None),
    (None, 'سبدهای پذیرایی', 'serving-baskets', 'F', None),
    # stationery
    (None, 'نوشت‌افزار', 'writing-tools', 'S', None),
    (None, 'دفتر و کاغذ', 'notebooks-paper', 'S', None),
    (None, 'لوازم مدرسه', 'school-supplies', 'S', None),
    (None, 'لوازم نقاشی', 'drawing-supplies', 'S', None),
    (None, 'لوازم هنری و خلاقیت', 'art-craft', 'S', None),
    (None, 'لوازم اداری', 'office-supplies', 'S', None),
    (None, 'ابزار برنامه‌ریزی', 'planners', 'S', None),
    (None, 'بسته‌های لوازم‌تحریر', 'stationery-sets', 'S', None),
    # books
    (None, 'کتاب کودک و نوجوان', 'kids-teen-books', 'B', None),
    (None, 'کتاب مذهبی', 'religious-books', 'B', None),
    (None, 'روان‌شناسی', 'psychology-books', 'B', None),
    (None, 'کتاب آموزشی', 'educational-books', 'B', None),
    (None, 'داستان و رمان', 'fiction', 'B', None),
    (None, 'تاریخی و اجتماعی', 'history-society-books', 'B', None),
    (None, 'محصولات فرهنگی', 'cultural-products', 'B', None),
    (None, 'هدایا و اقلام فرهنگی', 'cultural-gifts', 'B', None),
    # games
    (None, 'بازی‌های رومیزی', 'board-games', 'G', None),
    (None, 'بازی‌های فکری', 'brain-games', 'G', None),
    (None, 'پازل و جورچین', 'puzzles', 'G', None),
    (None, 'بازی‌های آموزشی', 'educational-games', 'G', None),
    (None, 'بازی‌های خلاقیت', 'creative-games', 'G', None),
    (None, 'بازی‌های کودک', 'kids-games', 'G', None),
    (None, 'اسباب‌بازی', 'toys', 'G', None),
    (None, 'بازی‌های دونفره', 'two-player-games', 'G', None),
    (None, 'سرگرمی‌های گروهی', 'party-games', 'G', None),
]

# (slug, name, has_archives, [(term_slug, term_name)])
ATTRS = [
    ('food-feature', 'ویژگی محصول', False, [('organic', 'ارگانیک'), ('local', 'محلی'), ('no-additives', 'بدون افزودنی')]),
    ('producer', 'تولیدکننده', False, []),
    ('use-case', 'مناسب برای', True, [('school', 'مدرسه'), ('university', 'دانشگاه'), ('art', 'نقاشی و هنر'),
                                       ('office', 'دفتر کار'), ('gift', 'هدیه')]),
    ('age-group', 'رده سنی', True, [('under-3', 'زیر ۳ سال'), ('3-6', '۳ تا ۶ سال'), ('7-10', '۷ تا ۱۰ سال'),
                                     ('over-10', 'بیش از ۱۰ سال'), ('adult', 'بزرگسال')]),
    ('book-topic', 'موضوع کتاب', False, []),
    ('book-author', 'نویسنده', False, []),
    ('book-publisher', 'ناشر', False, []),
    ('players', 'تعداد بازیکن', False, [('1-player', 'یک نفره'), ('2-players', 'دو نفره'),
                                        ('2-4-players', '۲ تا ۴ نفر'), ('4-plus-players', 'بیش از ۴ نفر')]),
    ('skill', 'مهارت', False, [('memory', 'حافظه'), ('logic', 'منطق و استدلال'), ('creativity', 'خلاقیت'),
                               ('focus', 'دقت و تمرکز'), ('teamwork', 'همکاری گروهی')]),
]


def apply():
    journal = {'site': SITE, 'at': time.strftime('%Y-%m-%dT%H:%M:%S'), 'categories': [], 'attributes': [], 'terms': []}
    try:
        _apply(journal)
    finally:
        if not DRY and any(journal[k] for k in ('categories', 'attributes', 'terms')):
            os.makedirs(JDIR, exist_ok=True)
            path = os.path.join(JDIR, f'categories-{time.strftime("%Y%m%d-%H%M%S")}.json')
            with open(path, 'w') as f:
                json.dump(journal, f, ensure_ascii=False, indent=1)
            print('journal:', path)


def _apply(journal):
    cats = wp('GET', '/wc/v3/products/categories?per_page=100&_fields=id,name,slug,parent,count')
    if len(cats) >= 100:
        raise RuntimeError('more than 100 categories — paginate')
    by_id = {c['id']: c for c in cats}
    by_slug = {c['slug']: c for c in cats}
    ids = {}

    def ensure(key, name, slug, parent_key, existing):
        parent = ids[parent_key] if parent_key else 0
        cur = by_id.get(existing) if existing else by_slug.get(slug)
        want = {'name': name, 'slug': slug, 'parent': parent}
        if cur is None:
            print(f'+ create {slug} ({name}) parent={parent}')
            new = {'id': -1} if DRY else wp('POST', '/wc/v3/products/categories', want)
            journal['categories'].append({'op': 'create', 'id': new['id'], 'after': want})
            cid = new['id']
        else:
            diff = {k: v for k, v in want.items() if cur[k] != v}
            if diff:
                print(f'~ update {cur["id"]} {cur["slug"]} → {diff}')
                if not DRY:
                    wp('PUT', f'/wc/v3/products/categories/{cur["id"]}', diff)
                journal['categories'].append({'op': 'update', 'id': cur['id'],
                                              'before': {k: cur[k] for k in diff}, 'after': diff})
            cid = cur['id']
        if key:
            ids[key] = cid

    for key, name, slug in TOP:
        ensure(key, name, slug, None, None)
    for key, name, slug, pk, existing in SUBS:
        ensure(key, name, slug, pk, existing)

    attrs = {a['slug'].removeprefix('pa_'): a for a in wp('GET', '/wc/v3/products/attributes')}
    for slug, name, archives, terms in ATTRS:
        a = attrs.get(slug)
        if a is None:
            print(f'+ attribute pa_{slug} ({name})')
            a = {'id': -1} if DRY else wp('POST', '/wc/v3/products/attributes',
                                          {'name': name, 'slug': slug, 'type': 'select',
                                           'order_by': 'menu_order', 'has_archives': archives})
            journal['attributes'].append({'op': 'create', 'id': a['id'], 'slug': slug})
        have = set() if a['id'] == -1 else {t['slug'] for t in
                                             wp('GET', f'/wc/v3/products/attributes/{a["id"]}/terms?per_page=100')}
        for i, (ts, tn) in enumerate(terms):
            if ts not in have:
                print(f'  + term {slug}/{ts} ({tn})')
                t = {'id': -1} if DRY else wp('POST', f'/wc/v3/products/attributes/{a["id"]}/terms',
                                              {'name': tn, 'slug': ts, 'menu_order': i})
                journal['terms'].append({'op': 'create', 'attribute': a['id'], 'id': t['id']})


def rollback(path):
    j = json.load(open(path))
    for t in reversed(j['terms']):
        wp('DELETE', f'/wc/v3/products/attributes/{t["attribute"]}/terms/{t["id"]}?force=true')
    for a in reversed(j['attributes']):
        wp('DELETE', f'/wc/v3/products/attributes/{a["id"]}?force=true')
    for c in reversed(j['categories']):
        if c['op'] == 'update':
            wp('PUT', f'/wc/v3/products/categories/{c["id"]}', c['before'])
        else:
            cur = wp('GET', f'/wc/v3/products/categories/{c["id"]}')
            if cur['count'] == 0:
                wp('DELETE', f'/wc/v3/products/categories/{c["id"]}?force=true')
            else:
                print(f'! keep {c["id"]} {cur["slug"]}: has {cur["count"]} products')
    print('rolled back', path)


if __name__ == '__main__':
    if '--rollback' in sys.argv:
        rollback(sys.argv[sys.argv.index('--rollback') + 1])
    else:
        apply()
