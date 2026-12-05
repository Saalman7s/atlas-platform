"""Site lifecycle hooks; keep the AI section after the site's existing fields."""

import json
from pathlib import Path

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields


def _definitions():
    return json.loads((Path(__file__).parent / "fixtures" / "custom_field.json").read_text())


def _anchor(doctype):
    owned = {row["fieldname"] for row in _definitions() if row["dt"] == doctype}
    fields = [f.fieldname for f in frappe.get_meta(doctype).fields if f.fieldname not in owned]
    return fields[-1] if fields else ""


def position_section(doc, method=None):
    if doc.dt in ("Timesheet Detail", "Task") and doc.fieldname == "ai_usage_section":
        doc.insert_after = _anchor(doc.dt)


def _apply():
    definitions = {}
    for row in _definitions():
        field = {k: v for k, v in row.items() if k not in (
            "doctype", "name", "creation", "modified", "owner", "modified_by",
        )}
        doctype = field.pop("dt")
        if field["fieldname"] == "ai_usage_section":
            field["insert_after"] = _anchor(doctype)
        definitions.setdefault(doctype, []).append(field)
    create_custom_fields(definitions)
    from smart_org.tenant import apply
    return apply()


def after_install():
    return _apply()


def after_migrate():
    return _apply()
