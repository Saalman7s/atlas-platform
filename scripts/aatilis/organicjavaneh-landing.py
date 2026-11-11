#!/usr/bin/env python3
"""organicjavaneh-landing.py — build + publish the 5 category landing pages for
organicjavaneh.ir (card AAT-M4/3, Saeed's revised brief via PMO, 1405-08-21).

Run with:  python3 -I scripts/aatilis/organicjavaneh-landing.py [--apply]

Reuses the child theme's own custom widgets (javaneh_hero, javaneh_categories,
charity_section — shapes confirmed by reading the live page 22 `_elementor_data`,
see docs/aatilis-panel/plans/ORGANICJAVANEH_SITE.md §۶هـ) so the 5 pages match the
homepage's visual style instead of inventing a parallel native-widget look.

Idempotent: page ids are cached in ~/داده/organicjavaneh/journal/landing-pages.json
keyed by slug, so a re-run updates the same 5 pages instead of creating new ones.

Products: javane_exact_product_slider's category-filter control could not be
confirmed without host/plugin-source access (page 22 only exercises query_type
on_sale/default) — so the organic page's product section uses WooCommerce's own
`[products category="..."]` shortcode, which is guaranteed to show the right
products. The other 4 categories currently have 0 products, so they get a
"به‌زودی" block with a CTA to the organic page (per brief).
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from organicjavaneh_elementor import (  # noqa: E402
    SITE, WHITE, TEXT_DARK,
    container, widget, heading, text, button, category_item, shortcode,
    charity_bar, dims, pct, rest_get, rest_post, rest_put,
)

HOME = Path.home()
JOURNAL_DIR = HOME / "داده/organicjavaneh/journal"
PAGE_RECORD = JOURNAL_DIR / "landing-pages.json"

CHARITY_SETTINGS = {
    "badge_text": "مسئولیت اجتماعی",
    "heading_text": "هر خرید شما،\nیک آجر برای ساختن آینده",
    "description_text": "بخش عمده سود خرید شما صرف هزینه تحصیل و رشد کودکان مسجد امام حسن مجبتی میشود",
    "charity_image": {
        "url": "https://organicjavaneh.ir/wp-content/uploads/2026/02/ارگانیک-جوانه.webp",
        "id": 45, "size": "", "alt": "", "source": "library",
    },
    "stat_1_num": "۱۵۰+", "stat_1_txt": "کودک تحت پوشش",
    "stat_2_num": "۱۲", "stat_2_txt": "پروژه فعال",
    "stat_3_num": "۵", "stat_3_txt": "سال فعالیت",
}

PALETTES = {
    "organic": [("#86a35e", "#5c7a3b"), ("#c9a227", "#9c7a16"), ("#4f8a5b", "#2f5c3a"), ("#b08d57", "#7a5c2e")],
    "fresh": [("#f0a85e", "#d97b1f"), ("#e86b4a", "#c2452a"), ("#f2c14e", "#d79b1e"), ("#8bc24a", "#5a8a2a")],
    "stationery": [("#5c86b0", "#375877"), ("#4a9ebf", "#2d7191"), ("#6c8ebf", "#415f8c"), ("#7ca9d6", "#4d7aa8")],
    "books": [("#9d7349", "#6e4f30"), ("#b5895c", "#8a6038"), ("#7a5736", "#52381f"), ("#c49a6c", "#9a714a")],
    "games": [("#8b74ac", "#5e4b7c"), ("#a68cc9", "#7a5e9e"), ("#6f5a94", "#48395f"), ("#b79ed9", "#8d71b8")],
}

WORLDS = [
    dict(
        key="organic", slug="organic", title="خوراکی‌های ارگانیک و محلی",
        tagline="تولید محلی، بدون افزودنی، مستقیم از طبیعت",
        banner={"id": 1211, "url": "https://organicjavaneh.ir/wp-content/uploads/2026/11/Organic-Persian-Pantry-Delights.png"},
        cat_slug="organic-local-food",
        subcats=[
            ("عسل و فرآورده‌های طبیعی", "honey-natural", "fas fa-tint"),
            ("خشکبار و مغزها", "dried-fruits-nuts", "fas fa-leaf"),
            ("میوه خشک", "dried-fruits", "fas fa-apple-whole"),
            ("حبوبات و غلات", "legumes-grains", "fas fa-seedling"),
            ("ادویه و چاشنی", "organic-spices", "fas fa-mortar-pestle"),
            ("روغن‌های طبیعی خوراکی", "natural-edible-oils", "fas fa-oil-can"),
            ("محصولات سنتی و محلی", "traditional-foods", "fas fa-utensils"),
            ("تنقلات سالم", "healthy-snacks", "fas fa-cookie"),
            ("صبحانه سالم و مقوی", "healthy-breakfast", "fas fa-bread-slice"),
            ("لبنیات و تخم‌مرغ", "dairy-eggs", "fas fa-egg"),
            ("دمنوش و چای گیاهی", "herbal-tea", "fas fa-mug-hot"),
            ("عرقیجات و نوشیدنی‌های گیاهی", "herbal-distillates", "fas fa-flask"),
            ("نوشیدنی‌های سالم", "healthy-drinks", "fas fa-wine-bottle"),
            ("سلامت ارگانیک", "organic-health", "fas fa-heartbeat"),
        ],
        special=("ارگانیک، بدون افزودنی", "تولید محلی، تضمینی و بدون هیچ افزودنی مصنوعی", [
            ("ارگانیک", "/shop/?filter_food-feature=organic"),
            ("محلی", "/shop/?filter_food-feature=local"),
            ("بدون افزودنی", "/shop/?filter_food-feature=no-additives"),
        ]),
        has_products=True,
    ),
    dict(
        key="fresh", slug="fresh", title="میوه و محصولات تازه",
        tagline="تازه از طبیعت تا خانه شما",
        banner={"id": 1207, "url": "https://organicjavaneh.ir/wp-content/uploads/2026/11/Fresh-Fruits-and-Vegetables-Market-Banner-3.png"},
        cat_slug="fresh-produce",
        subcats=[
            ("میوه‌های فصل", "seasonal-fruits", "fas fa-apple-whole"),
            ("میوه‌های روز", "daily-fruits", "fas fa-lemon"),
            ("سبزیجات", "vegetables", "fas fa-carrot"),
            ("صیفی‌جات", "summer-crops", "fas fa-pepper-hot"),
            ("محصولات باغی", "orchard-products", "fas fa-tree"),
            ("مرکبات", "citrus", "fas fa-lemon"),
            ("سبزیجات بسته‌بندی", "packaged-vegetables", "fas fa-box"),
            ("سبدهای پذیرایی", "serving-baskets", "fas fa-shopping-basket"),
        ],
        special=("محصولات تازه", "", [
            ("محصولات امروز", "/shop/?product_tag=today"),
            ("میوه‌های فصل", "/product-category/fresh-produce/seasonal-fruits/"),
        ]),
        has_products=False,
    ),
    dict(
        key="stationery", slug="stationery-shop", title="لوازم‌تحریر و نوشت‌افزار",
        tagline="مهیا برای مدرسه، دانشگاه و خلاقیت",
        banner={"id": 1208, "url": "https://organicjavaneh.ir/wp-content/uploads/2026/11/Colorful-Persian-Stationery-Banner.png"},
        cat_slug="stationery",
        subcats=[
            ("نوشت‌افزار", "writing-tools", "fas fa-pen"),
            ("دفتر و کاغذ", "notebooks-paper", "fas fa-book"),
            ("لوازم مدرسه", "school-supplies", "fas fa-graduation-cap"),
            ("لوازم نقاشی", "drawing-supplies", "fas fa-paint-brush"),
            ("لوازم هنری و خلاقیت", "art-craft", "fas fa-palette"),
            ("لوازم اداری", "office-supplies", "fas fa-briefcase"),
            ("ابزار برنامه‌ریزی", "planners", "fas fa-calendar-alt"),
            ("بسته‌های لوازم‌تحریر", "stationery-sets", "fas fa-box-open"),
        ],
        special=("خرید بر اساس نیاز", "", [
            ("مدرسه", "/shop/?filter_use-case=school"),
            ("دانشگاه", "/shop/?filter_use-case=university"),
            ("نقاشی و هنر", "/shop/?filter_use-case=art"),
            ("دفتر کار", "/shop/?filter_use-case=office"),
            ("هدیه", "/shop/?filter_use-case=gift"),
        ]),
        has_products=False,
    ),
    dict(
        key="books", slug="books", title="کتاب و محصولات فرهنگی",
        tagline="مطالعه، رشد و لذت فرهنگی",
        banner={"id": 1209, "url": "https://organicjavaneh.ir/wp-content/uploads/2026/11/کتاب-و-محصولات-فرهنگی-برای-همه-1.png"},
        cat_slug="books-culture",
        subcats=[
            ("کتاب کودک و نوجوان", "kids-teen-books", "fas fa-child"),
            ("کتاب مذهبی", "religious-books", "fas fa-mosque"),
            ("روان‌شناسی", "psychology-books", "fas fa-brain"),
            ("کتاب آموزشی", "educational-books", "fas fa-graduation-cap"),
            ("داستان و رمان", "fiction", "fas fa-book-open"),
            ("تاریخی و اجتماعی", "history-society-books", "fas fa-landmark"),
            ("محصولات فرهنگی", "cultural-products", "fas fa-theater-masks"),
            ("هدایا و اقلام فرهنگی", "cultural-gifts", "fas fa-gift"),
        ],
        special=("بر اساس سن", "", [
            ("زیر ۳ سال", "/shop/?filter_age-group=under-3"),
            ("۳ تا ۶ سال", "/shop/?filter_age-group=3-6"),
            ("۷ تا ۱۰ سال", "/shop/?filter_age-group=7-10"),
            ("بیش از ۱۰ سال", "/shop/?filter_age-group=over-10"),
            ("بزرگسال", "/shop/?filter_age-group=adult"),
        ]),
        has_products=False,
    ),
    dict(
        key="games", slug="games", title="بازی‌های فکری و سرگرمی",
        tagline="فکر کن، بازی کن، لذت ببر",
        banner={"id": 1210, "url": "https://organicjavaneh.ir/wp-content/uploads/2026/11/بازی_های-فکری-و-سرگرمی-کودکانه.png"},
        cat_slug="games-hobbies",
        subcats=[
            ("بازی‌های رومیزی", "board-games", "fas fa-chess-board"),
            ("بازی‌های فکری", "brain-games", "fas fa-brain"),
            ("پازل و جورچین", "puzzles", "fas fa-puzzle-piece"),
            ("بازی‌های آموزشی", "educational-games", "fas fa-graduation-cap"),
            ("بازی‌های خلاقیت", "creative-games", "fas fa-paint-brush"),
            ("بازی‌های کودک", "kids-games", "fas fa-child"),
            ("اسباب‌بازی", "toys", "fas fa-robot"),
            ("بازی‌های دونفره", "two-player-games", "fas fa-user-friends"),
            ("سرگرمی‌های گروهی", "party-games", "fas fa-glass-cheers"),
        ],
        special=("بر اساس سن و تعداد بازیکن", "", [
            ("زیر ۳ سال", "/shop/?filter_age-group=under-3"),
            ("۳ تا ۶ سال", "/shop/?filter_age-group=3-6"),
            ("۷ تا ۱۰ سال", "/shop/?filter_age-group=7-10"),
            ("بیش از ۱۰ سال", "/shop/?filter_age-group=over-10"),
            ("یک نفره", "/shop/?filter_players=1-player"),
            ("دو نفره", "/shop/?filter_players=2-players"),
            ("۲ تا ۴ نفر", "/shop/?filter_players=2-4-players"),
            ("بیش از ۴ نفر", "/shop/?filter_players=4-plus-players"),
        ]),
        has_products=False,
    ),
]


def section(children, bg=None, padding=None):
    settings = {"content_width": "full"}
    if padding:
        settings["padding"] = padding
    if bg:
        settings.update({"background_background": "classic", "background_color": bg})
    return container(children, settings, is_inner=False)


def build_page(world):
    color = PALETTES[world["key"]][0][0]
    archive_link = f"/product-category/{world['cat_slug']}/"
    sections = []

    # 1. Hero — reuse the child theme's javaneh_hero widget (has hero_image, so
    # per the brief we reuse it rather than building a lookalike from scratch).
    hero = widget("javaneh_hero", {
        "badge_text": world["tagline"],
        "title_line_1": world["title"],
        "title_line_2": "در بازارچه جوانه",
        "description": world["tagline"],
        "btn_1_text": "مشاهده همه محصولات",
        "btn_2_text": "بازگشت به فروشگاه",
        "feature_1": "ضمانت اصالت", "feature_2": "ارسال سریع", "feature_3": "پشتیبانی پاسخگو",
        "hero_image": {"url": world["banner"]["url"], "id": world["banner"]["id"], "size": "", "alt": "", "source": "library"},
    })
    # javaneh_hero's own buttons render "#" on this site (no link control found in
    # page 22's settings) — add one real, working CTA under the hero so the page
    # always has a working link to the category archive regardless of that widget.
    cta = container([button("مشاهده همه‌ی محصولات ←", archive_link, "#f6c623", TEXT_DARK, "center", "lg")],
                     {"padding": dims(16, 20, 24, 20)})
    sections.append(section([hero, cta]))

    # 2. Subcategory cards — javaneh_categories, same widget/shape as page 22.
    items = []
    palette = PALETTES[world["key"]]
    for i, (name, slug, icon) in enumerate(world["subcats"]):
        c_start, c_end = palette[i % len(palette)]
        items.append(category_item(name, c_start, c_end, icon, "fa-solid", f"{archive_link}{slug}/"))
    cats_widget = widget("javaneh_categories", {
        "categories_list": items,
        "heading_title": f"زیرشاخه‌های {world['title']}",
        "heading_desc": world["tagline"],
        "view_all_text": "مشاهده همه",
        "view_all_btn_text": "مشاهده همه محصولات",
        "modal_title": f"زیرشاخه‌های {world['title']}",
        "modal_desc": world["tagline"],
    })
    sections.append(section([cats_widget]))

    # 3. Special filter block (card AAT-M4/3 original spec §۴؛ kept as an add-on —
    # the revised brief doesn't rule it out and the pa_* term slugs were already
    # confirmed live, so it's low-risk, real functionality, not a mock-up).
    sp_title, sp_desc, sp_links = world["special"]
    btn_row = container([button(label, url, "#f6c623", TEXT_DARK, "center", "sm") for label, url in sp_links],
                         {"flex_direction": "row", "flex_wrap": "wrap", "justify_content": "center",
                          "gap": {"column": "12", "row": "12", "unit": "px", "size": 12, "isLinked": True}})
    sp_children = [heading(sp_title, "h2", TEXT_DARK, "center", 28)]
    if sp_desc:
        sp_children.append(text(sp_desc, TEXT_DARK, "center"))
    sp_children.append(btn_row)
    sections.append(section(sp_children, bg="#eaf5e1", padding=dims(40, 20, 40, 20)))

    # 4. Products — only "organic" has any products today; the rest get a
    # "به‌زودی" block with a CTA back to the organic page (per brief).
    if world["has_products"]:
        prod_children = [
            heading("گزیده محصولات ارگانیک", "h2", TEXT_DARK, "center", 30),
            text("بخشی از محصولات این دسته — برای مشاهده‌ی همه به آرشیو دسته بروید.", TEXT_DARK, "center"),
            shortcode(f'[products category="{world["cat_slug"]}" limit="8" columns="4"]'),
        ]
    else:
        prod_children = [
            heading("به‌زودی", "h2", TEXT_DARK, "center", 30),
            text("محصولات این بخش در حال آماده‌سازی است — در همین حین از محصولات ارگانیک ما دیدن کنید.",
                 TEXT_DARK, "center"),
            container([button("مشاهده محصولات ارگانیک ←", "/organic/", "#f6c623", TEXT_DARK, "center", "md")], {}),
        ]
    sections.append(section(prod_children, padding=dims(50, 20, 50, 20)))

    # 5. Social-responsibility bar — javaneh theme's own widget, same settings as
    # page 22 (the brief asks for this verbatim, not the shared native charity_bar()).
    sections.append(section([widget("charity_section", CHARITY_SETTINGS)]))

    return sections


def apply_to_wp(world, data):
    JOURNAL_DIR.mkdir(parents=True, exist_ok=True)
    record = json.loads(PAGE_RECORD.read_text()) if PAGE_RECORD.exists() else {}
    page_id = record.get(world["slug"])

    body = {
        "title": world["title"],
        "slug": world["slug"],
        "status": "publish",
        "template": "elementor_header_footer",
        "meta": {
            "_elementor_edit_mode": "builder",
            "_elementor_template_type": "wp-page",
            "_elementor_page_settings": {"hide_title": "yes"},
            "_elementor_data": json.dumps(data, ensure_ascii=False),
        },
    }
    if page_id:
        resp = rest_put(f"/wp/v2/pages/{page_id}", body)
    else:
        resp = rest_post("/wp/v2/pages", body)
    record[world["slug"]] = resp["id"]
    PAGE_RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=2))
    print(f"{world['slug']}: page id {resp['id']} status={resp.get('status')} link={resp.get('link')}", file=sys.stderr)
    return resp["id"]


def main():
    apply = "--apply" in sys.argv
    out_dir = Path(__file__).resolve().parents[2] / "docs/aatilis-panel/organicjavaneh/elementor"
    out_dir.mkdir(parents=True, exist_ok=True)
    for world in WORLDS:
        data = build_page(world)
        (out_dir / f"landing-{world['slug']}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
        if apply:
            apply_to_wp(world, data)
    print("wrote JSON for all 5 landing pages", file=sys.stderr)


if __name__ == "__main__":
    main()
