#!/usr/bin/env python3
"""organicjavaneh-home-draft.py — copy the LIVE homepage (page 22) into a new
DRAFT page, changing only the `javaneh_categories` widget (element path [1][0])
to show the 5 colour-worlds instead of the current ad-hoc category list.

Card AAT-M4/3, Saeed's revised brief via PMO (1405-08-21): "Leave every other
element byte-identical... Do NOT publish this draft and do NOT change
page_on_front... Saeed must approve the swap."

Run with:  python3 -I scripts/aatilis/organicjavaneh-home-draft.py [--apply]
Idempotent: the draft page id is cached in
~/داده/organicjavaneh/journal/home-draft.json (re-run updates the same draft).
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from organicjavaneh_elementor import category_item, rest_get, rest_post, rest_put  # noqa: E402

HOME = Path.home()
JOURNAL_DIR = HOME / "داده/organicjavaneh/journal"
RECORD = JOURNAL_DIR / "home-draft.json"
SOURCE_PAGE_ID = 22
DRAFT_TITLE = "صفحه اصلی — نسخه دسته‌بندی جدید (پیش‌نویس)"

# 5 colour worlds, in the order Saeed specified, each linking to its published
# landing page (card AAT-M4/3 step 2).
WORLDS = [
    ("خوراکی‌های ارگانیک و محلی", "#86a35e", "#5c7a3b", "fas fa-leaf", "/organic/"),
    ("میوه و محصولات تازه", "#f0a85e", "#d97b1f", "fas fa-apple-whole", "/fresh/"),
    ("لوازم‌تحریر و نوشت‌افزار", "#5c86b0", "#375877", "fas fa-pencil", "/stationery-shop/"),
    ("کتاب و محصولات فرهنگی", "#9d7349", "#6e4f30", "fas fa-book", "/books/"),
    ("بازی‌های فکری و سرگرمی", "#8b74ac", "#5e4b7c", "fas fa-puzzle-piece", "/games/"),
]


def main():
    apply = "--apply" in sys.argv
    src = rest_get(f"/wp/v2/pages/{SOURCE_PAGE_ID}?context=edit")
    meta = src["meta"]
    data = json.loads(meta["_elementor_data"])

    categories_container = data[1]
    cats_widget = categories_container["elements"][0]
    assert cats_widget["widgetType"] == "javaneh_categories", (
        f"page {SOURCE_PAGE_ID} element [1][0] is {cats_widget.get('widgetType')!r}, "
        "not javaneh_categories — site structure changed, aborting rather than "
        "writing to the wrong widget."
    )

    new_items = [category_item(name, c_start, c_end, icon, "fa-solid", link)
                 for name, c_start, c_end, icon, link in WORLDS]
    cats_widget["settings"]["categories_list"] = new_items
    cats_widget["settings"]["heading_title"] = "دنیاهای جوانه"
    cats_widget["settings"]["heading_desc"] = "پنج دنیای رنگی بازارچه جوانه — از خوراکی ارگانیک تا بازی و سرگرمی"

    body = {
        "title": DRAFT_TITLE,
        "status": "draft",
        "template": src.get("template", ""),
        "meta": {
            "_elementor_edit_mode": meta["_elementor_edit_mode"],
            "_elementor_template_type": meta["_elementor_template_type"],
            "_elementor_page_settings": meta["_elementor_page_settings"],
            "_elementor_data": json.dumps(data, ensure_ascii=False),
        },
    }

    out_dir = Path(__file__).resolve().parents[2] / "docs/aatilis-panel/organicjavaneh/elementor"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "home-draft.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
    print("wrote docs/aatilis-panel/organicjavaneh/elementor/home-draft.json", file=sys.stderr)

    if not apply:
        return

    JOURNAL_DIR.mkdir(parents=True, exist_ok=True)
    record = json.loads(RECORD.read_text()) if RECORD.exists() else {}
    page_id = record.get("id")
    resp = rest_put(f"/wp/v2/pages/{page_id}", body) if page_id else rest_post("/wp/v2/pages", body)
    record = {"id": resp["id"], "link": resp.get("link")}
    RECORD.write_text(json.dumps(record, ensure_ascii=False, indent=2))
    print(f"draft page id {resp['id']} status={resp.get('status')}", file=sys.stderr)
    print(f"edit: https://organicjavaneh.ir/wp-admin/post.php?post={resp['id']}&action=elementor", file=sys.stderr)
    print(f"preview: https://organicjavaneh.ir/?page_id={resp['id']}&preview=true", file=sys.stderr)


if __name__ == "__main__":
    main()
