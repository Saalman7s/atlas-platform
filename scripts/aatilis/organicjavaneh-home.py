#!/usr/bin/env python3
"""organicjavaneh-home.py — build the Elementor JSON for the organicjavaneh.ir
("بازارچه جوانه") new-homepage DRAFT (AAT-M4 card 2), and optionally push it.

Run with:  python3 -I scripts/aatilis/organicjavaneh-home.py [--apply]

- Always writes the generated Elementor `_elementor_data` array to
  docs/aatilis-panel/organicjavaneh/elementor/home.json (repo-tracked, for review).
- With --apply: crops placeholder images out of the reference design JPG (shells out
  to a PIL-capable interpreter, since this script itself must run under `python3 -I`
  which drops the user site-packages PIL lives in), uploads any not yet uploaded via
  scripts/aatilis/wp-rest.mjs, then creates or updates the draft page over REST.
  Page id + media ids are cached in ~/داده/organicjavaneh/journal/ so re-runs are
  idempotent (existing media/page are reused, not re-created).

Never touches page 22 (current live homepage) or the Theme Builder header/footer
(pages 19/69) — this only ever creates/updates ONE other page, id cached in the
journal file above.
"""
import json
import random
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SITE = "organicjavaneh.ir"
WP_REST = REPO / "scripts/aatilis/wp-rest.mjs"
OUT_JSON = REPO / "docs/aatilis-panel/organicjavaneh/elementor/home.json"

HOME = Path.home()
DESIGN_IMG = HOME / "داده/پیوست‌ها/1405-08-20/75f369b9/IMG_20261111_001847_107.jpg"
JOURNAL_DIR = HOME / "داده/organicjavaneh/journal"
MEDIA_CACHE = JOURNAL_DIR / "home-media.json"
PAGE_RECORD = JOURNAL_DIR / "home-page.json"
CROPS_DIR = JOURNAL_DIR / "home-crops"
VENV_PY = HOME / ".venvs/aatilis-tools/bin/python3"

# ---- colours (sampled from the reference images, see card AAT-M4/2 report) ----
DARK_GREEN = "#1f5f2a"
YELLOW = "#f6c623"
LIGHT_GREEN_BG = "#eaf5e1"
WHITE = "#ffffff"
TEXT_DARK = "#20331f"

# ---- crop boxes on the 853x1280 design JPG (left, top, right, bottom) ----
CROP_BOXES = {
    "hero": (420, 140, 853, 375),
    "cat_games": (171, 395, 341, 525),
    "cat_stationery": (341, 395, 511, 525),
    "cat_books": (511, 395, 682, 525),
    "cat_organic": (682, 395, 853, 525),
    "bundle_gift": (0, 635, 171, 750),
    "bundle_boardgame": (171, 635, 341, 750),
    "bundle_backpack": (341, 635, 511, 750),
    "bundle_veggie": (511, 635, 682, 750),
    "bundle_books": (682, 635, 853, 750),
    "age_under3": (18, 918, 213, 995),
    "age_3to6": (213, 918, 427, 995),
    "age_7to10": (427, 918, 640, 995),
    "age_over10": (640, 918, 835, 995),
}

# ---- content tables (the generator loops over these, not hand-written widgets) ----
WORLDS = [
    dict(title="خوراکی‌های ارگانیک و محلی", subtitle="سلامتی در سفره شما", color="#768951",
         link="/product-category/organic-local-food/", crop="cat_organic"),
    dict(title="میوه و محصولات تازه", subtitle="تازه از طبیعت تا خانه شما", color="#e4923c",
         link="/product-category/fresh-produce/", crop="bundle_veggie"),
    dict(title="لوازم‌تحریر و نوشت‌افزار", subtitle="مهیا برای مدرسه", color="#5c86b0",
         link="/product-category/stationery/", crop="cat_stationery"),
    dict(title="کتاب و محصولات فرهنگی", subtitle="مطالعه و رشد", color="#9d7349",
         link="/product-category/books-culture/", crop="cat_books"),
    dict(title="بازی‌های فکری و سرگرمی", subtitle="فکر کن و لذت ببر", color="#8b74ac",
         link="/product-category/games-hobbies/", crop="cat_games"),
]

BUNDLES = [
    dict(title="کتاب‌های هر ماه", subtitle="انتخابی ویژه برای کودکان", crop="bundle_books"),
    dict(title="سبد سلامت هفتگی", subtitle="تغذیه کامل برای خانواده", crop="bundle_veggie"),
    dict(title="بسته آماده بازگشت به مدرسه", subtitle="همراهی کامل برای شروع سال تحصیلی", crop="bundle_backpack"),
    dict(title="شب بازی خانوادگی", subtitle="سرگرمی برای همه اعضای خانواده", crop="bundle_boardgame"),
    dict(title="بسته هدیه تولد کودک", subtitle="هدیه‌ای خاص و به‌یادماندنی", crop="bundle_gift"),
]
BUNDLE_LINK = "/shop/?product_tag=bundles"

AGES = [
    dict(title="زیر ۳ سال", crop="age_under3", link="/shop/?filter_age-group=under-3"),
    dict(title="۳ تا ۶ سال", crop="age_3to6", link="/shop/?filter_age-group=3-6"),
    dict(title="۷ تا ۱۰ سال", crop="age_7to10", link="/shop/?filter_age-group=7-10"),
    dict(title="بیش از ۱۰ سال", crop="age_over10", link="/shop/?filter_age-group=over-10"),
]

TRUST = [
    dict(text="ارسال سریع به سراسر کشور", icon="fas fa-truck"),
    dict(text="ضمانت کیفیت", icon="fas fa-award"),
    dict(text="پرداخت امن و مطمئن", icon="fas fa-shield-alt"),
    dict(text="پشتیبانی پاسخگو و همراه شما", icon="fas fa-headset"),
]

CHARITY_TEXT = (
    "با خرید از بازارچه جوانه در رشد و تربیت نسل آینده سهیم باشیم؛ "
    "هر خرید شما، یک آجر برای رشد، آموزش و تحصیل کودکان است."
)


def eid():
    return "".join(random.choices("0123456789abcdef", k=7))


def dims(top=0, right=0, bottom=0, left=0, unit="px"):
    return {"unit": unit, "top": str(top), "right": str(right), "bottom": str(bottom),
            "left": str(left), "isLinked": top == right == bottom == left}


def gap(size, unit="px"):
    return {"unit": unit, "size": size, "column": str(size), "row": str(size), "isLinked": True}


def pct(size):
    return {"unit": "%", "size": size}


def px(size):
    return {"unit": "px", "size": size}


def container(elements, settings=None, is_inner=True):
    return {"id": eid(), "elType": "container", "settings": settings or {}, "elements": elements, "isInner": is_inner}


def widget(widget_type, settings=None):
    return {"id": eid(), "elType": "widget", "settings": settings or {}, "elements": [], "widgetType": widget_type}


def heading(title, size="h2", color=TEXT_DARK, align="center", font_size=None):
    settings = {"title": title, "header_size": size, "align": align, "title_color": color}
    if font_size:
        settings.update({"typography_typography": "custom", "typography_font_size": px(font_size),
                          "typography_font_weight": "700"})
    return widget("heading", settings)


def text(html, color=TEXT_DARK, align="center"):
    return widget("text-editor", {"editor": f"<p>{html}</p>", "align": align, "text_color": color})


def button(label, url, bg=YELLOW, fg=TEXT_DARK, align="center", size="md"):
    return widget("button", {
        "text": label, "link": {"url": url, "is_external": "", "nofollow": ""},
        "align": align, "size": size, "background_color": bg, "button_text_color": fg,
        "border_radius": dims(8, 8, 8, 8),
    })


def image_box(title_text, description_text, media, link_url, position="top"):
    return widget("image-box", {
        "image": {"url": media["url"], "id": media["id"]},
        "title_text": title_text, "description_text": description_text,
        "link": {"url": link_url}, "position": position, "title_size": "h3",
    })


def icon_list(items):
    return widget("icon-list", {
        "icon_list": [
            {"_id": eid(), "text": it["text"], "selected_icon": {"value": it["icon"], "library": "fa-solid"}}
            for it in items
        ],
    })


def card_column(child, width=20, width_tablet=33.33, width_mobile=50, bg=None):
    settings = {
        "width": pct(width), "width_tablet": pct(width_tablet), "width_mobile": pct(width_mobile),
        "padding": dims(16, 16, 16, 16),
    }
    if bg:
        settings.update({"background_background": "classic", "background_color": bg})
    return container([child], settings)


def row(children, gap_px=20, bg=None, padding=None):
    settings = {
        "flex_direction": "row", "flex_direction_tablet": "row", "flex_direction_mobile": "row",
        "flex_wrap": "wrap", "flex_gap": gap(gap_px), "content_width": "full",
        "align_items": "stretch", "justify_content": "center",
        "padding": padding or dims(40, 20, 40, 20),
    }
    if bg:
        settings.update({"background_background": "classic", "background_color": bg})
    return container(children, settings, is_inner=False)


def section(children):
    return container(children, {"content_width": "full"}, is_inner=False)


def build_data(media):
    sections = []

    # 1. Hero
    hero_text_col = container([
        heading("بازارچه جوانه", "h1", WHITE, "right", 48),
        heading("سلامت، یادگیری، سرگرمی", "h2", "#e8f3d8", "right", 24),
        button("خرید مطمئن و آسان ←", "/shop/", YELLOW, TEXT_DARK, "right", "lg"),
    ], {"width": pct(55), "width_mobile": pct(100), "padding": dims(0, 20, 0, 40)})
    hero_image_col = container([
        widget("image", {"image": {"url": media["hero"]["url"], "id": media["hero"]["id"]}, "image_size": "large"}),
    ], {"width": pct(45), "width_mobile": pct(100)})
    sections.append(container(
        [hero_text_col, hero_image_col],
        {
            "flex_direction": "row", "flex_direction_mobile": "column-reverse",
            "align_items": "center", "content_width": "full",
            "background_background": "classic", "background_color": DARK_GREEN,
            "padding": dims(60, 40, 60, 40), "padding_mobile": dims(40, 20, 30, 20),
        },
        is_inner=False,
    ))

    # 2. پنج دنیای رنگی
    world_cards = []
    for w in WORLDS:
        box = image_box(w["title"], w["subtitle"], media[w["crop"]], w["link"])
        world_cards.append(card_column(box, bg=WHITE))
    sections.append(section([
        heading("پنج دنیای رنگی جوانه", "h2", TEXT_DARK, "center", 32),
        row(world_cards, gap_px=20),
    ]))

    # 3. بسته‌های پیشنهادی ویژه
    bundle_cards = []
    for b in BUNDLES:
        box = image_box(b["title"], b["subtitle"], media[b["crop"]], BUNDLE_LINK)
        arrow = button("←", BUNDLE_LINK, YELLOW, TEXT_DARK, "center", "sm")
        bundle_cards.append(card_column(container([box, arrow], {"padding": dims(0, 0, 0, 0)}), bg=WHITE))
    sections.append(section([
        heading("بسته‌های پیشنهادی ویژه", "h2", TEXT_DARK, "center", 32),
        row(bundle_cards, gap_px=20),
    ]))

    # 4. انتخاب بر اساس سن کودک
    age_cards = []
    for a in AGES:
        box = image_box(a["title"], "", media[a["crop"]], a["link"])
        age_cards.append(card_column(box, width=25, width_tablet=50, width_mobile=50, bg=WHITE))
    sections.append(container([
        heading("انتخاب بر اساس سن کودک", "h2", TEXT_DARK, "center", 32),
        row(age_cards, gap_px=20),
    ], {"content_width": "full", "background_background": "classic", "background_color": LIGHT_GREEN_BG,
        "padding": dims(50, 20, 50, 20)}, is_inner=False))

    # 5. نوار اعتماد + مسئولیت اجتماعی
    trust_col = container([icon_list(TRUST)], {"width": pct(55), "width_mobile": pct(100)})
    charity_col = container([text(CHARITY_TEXT, WHITE, "center")], {
        "width": pct(45), "width_mobile": pct(100),
        "background_background": "classic", "background_color": DARK_GREEN,
        "padding": dims(24, 24, 24, 24),
    })
    sections.append(container(
        [trust_col, charity_col],
        {"flex_direction": "row", "flex_direction_mobile": "column", "align_items": "center",
         "content_width": "full", "padding": dims(40, 20, 40, 20)},
        is_inner=False,
    ))

    return sections


def crop_and_upload():
    """Crop placeholder images (via a PIL-capable interpreter) and upload the ones
    not already cached. Returns {logical-name: {"id": int, "url": str}}."""
    JOURNAL_DIR.mkdir(parents=True, exist_ok=True)
    CROPS_DIR.mkdir(parents=True, exist_ok=True)
    cache = {}
    if MEDIA_CACHE.exists():
        cache = json.loads(MEDIA_CACHE.read_text())

    missing = [name for name in CROP_BOXES if name not in cache]
    if missing:
        py = str(VENV_PY) if VENV_PY.exists() else "python3"
        crop_src = (
            "from PIL import Image\n"
            f"img = Image.open({str(DESIGN_IMG)!r}).convert('RGB')\n"
            f"boxes = {CROP_BOXES!r}\n"
            f"names = {missing!r}\n"
            "for n in names:\n"
            "    l,t,r,b = boxes[n]\n"
            f"    img.crop((l,t,r,b)).save(f'{CROPS_DIR}/{{n}}.jpg', quality=90)\n"
            "print('cropped', len(names))\n"
        )
        out = subprocess.run([py, "-c", crop_src], capture_output=True, text=True)
        if out.returncode != 0:
            raise RuntimeError(f"crop failed via {py}: {out.stderr}")
        print(out.stdout.strip(), file=sys.stderr)

        for name in missing:
            file_path = CROPS_DIR / f"{name}.jpg"
            alt = f"تصویر موقت {name.replace('_', ' ')} — بازارچه جوانه (جایگزین با عکس اصلی)"
            dest = CROPS_DIR / f"javaneh-placeholder-{name.replace('_', '-')}.jpg"
            file_path.replace(dest)
            r = subprocess.run(
                ["node", str(WP_REST), SITE, "upload", str(dest), alt],
                capture_output=True, text=True,
            )
            if r.returncode != 0:
                raise RuntimeError(f"upload failed for {name}: {r.stderr}\n{r.stdout}")
            data = json.loads(r.stdout.strip().splitlines()[-1])
            cache[name] = {"id": data["id"], "url": data["source_url"]}
            print(f"uploaded {name} -> media id {data['id']}", file=sys.stderr)

        MEDIA_CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=2))

    return cache


def placeholder_media():
    """Media stand-in for --less-than-apply runs (JSON-only, no network): fake ids/urls
    so the JSON file is still inspectable, but these must never be sent to --apply."""
    return {name: {"id": 0, "url": f"PLACEHOLDER/{name}.jpg"} for name in CROP_BOXES}


def apply_to_wp(data):
    JOURNAL_DIR.mkdir(parents=True, exist_ok=True)
    record = json.loads(PAGE_RECORD.read_text()) if PAGE_RECORD.exists() else {}
    page_id = record.get("id")

    body = {
        "title": "صفحه اصلی جدید — پیش‌نویس",
        "status": "draft",
        "template": "elementor_header_footer",
        "meta": {
            "_elementor_edit_mode": "builder",
            "_elementor_template_type": "wp-page",
            "_elementor_page_settings": {"hide_title": "yes"},
            "_elementor_data": json.dumps(data, ensure_ascii=False),
        },
    }
    tmp = JOURNAL_DIR / "home-page-body.json"
    tmp.write_text(json.dumps(body, ensure_ascii=False))

    if page_id:
        r = subprocess.run(
            ["node", str(WP_REST), SITE, "PUT", f"/wp/v2/pages/{page_id}", str(tmp)],
            capture_output=True, text=True,
        )
    else:
        r = subprocess.run(
            ["node", str(WP_REST), SITE, "POST", "/wp/v2/pages", str(tmp)],
            capture_output=True, text=True,
        )
    if r.returncode != 0:
        raise RuntimeError(f"page write failed: {r.stderr}\n{r.stdout}")
    resp = json.loads(r.stdout.strip().splitlines()[-1])
    page_id = resp["id"]
    PAGE_RECORD.write_text(json.dumps({"id": page_id, "link": resp.get("link")}, ensure_ascii=False, indent=2))
    print(f"page id {page_id} (status={resp.get('status')})", file=sys.stderr)
    return page_id


def main():
    apply = "--apply" in sys.argv
    media = crop_and_upload() if apply else placeholder_media()
    data = build_data(media)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, indent=1))
    print(f"wrote {OUT_JSON}", file=sys.stderr)
    if apply:
        page_id = apply_to_wp(data)
        print(f"edit: https://{SITE}/wp-admin/post.php?post={page_id}&action=elementor", file=sys.stderr)


if __name__ == "__main__":
    main()
