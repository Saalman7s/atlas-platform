#!/usr/bin/env python3
"""organicjavaneh_elementor.py — shared Elementor-JSON builder helpers and REST
wrappers for organicjavaneh.ir ("بازارچه جوانه"), used by both
organicjavaneh-home.py (card AAT-M4/2) and organicjavaneh-landing.py
(card AAT-M4/3). Extracted so the two page builders don't retype the same
native-Elementor-widget plumbing (AAT-M4/3 card instruction: "تکرار نکن").

Pure data-in/data-out: no module here talks to the network directly except
via scripts/aatilis/wp-rest.mjs subprocess calls, same as the rest of the
organicjavaneh-* tooling.
"""
import json
import random
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SITE = "organicjavaneh.ir"
WP_REST = REPO / "scripts/aatilis/wp-rest.mjs"

# ---- colours (five colour worlds, see docs/aatilis-panel/plans/ORGANICJAVANEH_SITE.md §6ب) ----
DARK_GREEN = "#1f5f2a"
YELLOW = "#f6c623"
LIGHT_GREEN_BG = "#eaf5e1"
WHITE = "#ffffff"
TEXT_DARK = "#20331f"

WORLD_COLORS = {
    "organic": "#768951",
    "fresh": "#e4923c",
    "stationery": "#5c86b0",
    "books": "#9d7349",
    "games": "#8b74ac",
}

CHARITY_TEXT = (
    "با خرید از بازارچه جوانه در رشد و تربیت نسل آینده سهیم باشیم؛ "
    "هر خرید شما، یک آجر برای رشد، آموزش و تحصیل کودکان است."
)

TRUST = [
    dict(text="ارسال سریع به سراسر کشور", icon="fas fa-truck"),
    dict(text="ضمانت کیفیت", icon="fas fa-award"),
    dict(text="پرداخت امن و مطمئن", icon="fas fa-shield-alt"),
    dict(text="پشتیبانی پاسخگو و همراه شما", icon="fas fa-headset"),
]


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
    """Card with a real image — use when a category/product photo exists."""
    return widget("image-box", {
        "image": {"url": media["url"], "id": media["id"]},
        "title_text": title_text, "description_text": description_text,
        "link": {"url": link_url}, "position": position, "title_size": "h3",
    })


def icon_box(title_text, link_url, icon="fas fa-leaf", color=TEXT_DARK, description_text=""):
    """Card with an icon instead of a photo — use for subcategories with no
    category image and no product photo yet (most of worlds 2-5 today), so we
    never ship a broken <img> or a borrowed, mismatched product photo."""
    return widget("icon-box", {
        "selected_icon": {"value": icon, "library": "fa-solid"},
        "title_text": title_text, "description_text": description_text,
        "link": {"url": link_url}, "title_size": "h4", "primary_color": color,
    })


def icon_list(items):
    return widget("icon-list", {
        "icon_list": [
            {"_id": eid(), "text": it["text"], "selected_icon": {"value": it["icon"], "library": "fa-solid"}}
            for it in items
        ],
    })


def shortcode(code):
    return widget("shortcode", {"shortcode": code})


def category_item(cat_name, color_start=None, color_end=None, icon="fas fa-leaf",
                   icon_library="fa-solid", link_url=None):
    """One row of the child theme's `javaneh_categories` widget `categories_list`
    repeater (shape confirmed from page 22's live `_elementor_data`, card AAT-M4/3)."""
    item = {"cat_name": cat_name, "cat_icon": {"value": icon, "library": icon_library}, "_id": eid()}
    if color_start:
        item["color_start"] = color_start
    if color_end:
        item["color_end"] = color_end
    if link_url:
        item["cat_link"] = {"url": link_url, "is_external": "", "nofollow": "", "custom_attributes": ""}
    return item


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


def section(children, bg=None, padding=None):
    settings = {"content_width": "full"}
    if padding:
        settings["padding"] = padding
    if bg:
        settings.update({"background_background": "classic", "background_color": bg})
    return container(children, settings, is_inner=False)


def charity_bar(cta_label="مشاهده فروشگاه", cta_url="/shop/"):
    """The social-responsibility strip repeated on the homepage and every
    landing page (card AAT-M4/3 §۵: "همان پیام صفحه‌ی اصلی")."""
    trust_col = container([icon_list(TRUST)], {"width": pct(55), "width_mobile": pct(100)})
    charity_col = container([
        text(CHARITY_TEXT, WHITE, "center"),
        button(cta_label, cta_url, YELLOW, TEXT_DARK, "center", "md"),
    ], {
        "width": pct(45), "width_mobile": pct(100),
        "background_background": "classic", "background_color": DARK_GREEN,
        "padding": dims(24, 24, 24, 24),
    })
    return container(
        [trust_col, charity_col],
        {"flex_direction": "row", "flex_direction_mobile": "column", "align_items": "center",
         "content_width": "full", "padding": dims(40, 20, 40, 20)},
        is_inner=False,
    )


# ---- REST wrappers (all shell out to wp-rest.mjs — never print credentials) ----

def rest(method, path, body=None):
    args = ["node", str(WP_REST), SITE, method, path]
    tmp = None
    if body is not None:
        tmp = REPO / ".tmp-organicjavaneh-rest-body.json"
        tmp.write_text(json.dumps(body, ensure_ascii=False))
        args.append(str(tmp))
    try:
        r = subprocess.run(args, capture_output=True, text=True)
    finally:
        if tmp and tmp.exists():
            tmp.unlink()
    if r.returncode != 0:
        raise RuntimeError(f"{method} {path} failed: {r.stderr}\n{r.stdout}")
    return json.loads(r.stdout.strip().splitlines()[-1])


def rest_get(path):
    return rest("GET", path)


def rest_post(path, body):
    return rest("POST", path, body)


def rest_put(path, body):
    return rest("PUT", path, body)
