"""Repeatable bootstrap using standard ERPNext records only."""

import json
from pathlib import Path

import frappe

COMPANIES = (("آتیلیس", "ATL"), ("شبک", "SHB"), ("یوزیفای", "UZF"), ("آوین", "AVN"))
JOINING_DATE = "2026-11-26"


def validate_detail(doc, method=None):
    if doc.activity_type == "انتظار مشتری":
        doc.is_billable = 0
        doc.billing_hours = 0
        doc.billing_amount = 0
        doc.base_billing_amount = 0


def validate_timesheet(doc, method=None):
    # Child validate events are not dispatched by a parent save in Frappe.
    # before_validate sets the flag before ERPNext calculates billing totals.
    for row in doc.time_logs:
        validate_detail(row)


def roles():
    # Packaged projection of docs/core/ops/ledger/roles.json; no bench-to-host dependency.
    return json.loads((Path(__file__).parent / "data" / "roles.json").read_text())["roles"]


def _insert(doctype, identity, values, created):
    if frappe.db.exists(doctype, identity):
        return None
    doc = frappe.get_doc({"doctype": doctype, **values})
    doc.insert(ignore_permissions=True)
    created[doctype] = created.get(doctype, 0) + 1
    return doc


def _companies(created):
    _insert("Country", "Iran", {"country_name": "Iran", "code": "ir"}, created)
    # A fresh site without the setup wizard lacks this standard warehouse type.
    _insert("Warehouse Type", "Transit", {"name": "Transit"}, created)
    for name, abbr in COMPANIES:
        _insert("Company", name, {
            "company_name": name, "abbr": abbr, "country": "Iran",
            "default_currency": "IRR", "is_group": int(abbr == "ATL"),
            "parent_company": None if abbr == "ATL" else "آتیلیس",
            "create_chart_of_accounts_based_on": "Standard Template",
        }, created)


def _activity_types(created):
    meta = frappe.get_meta("Activity Type")
    billable = next((field for field in ("is_billable", "billing")
                     if meta.has_field(field) and meta.get_field(field).fieldtype == "Check"), None)
    for name in ("Agent Session", "انتظار مشتری"):
        values = {"activity_type": name, "billing_rate": 0, "costing_rate": 0}
        if billable and name == "انتظار مشتری":
            values[billable] = 0
        _insert("Activity Type", name, values, created)
    return billable


def _employee_defaults(values, created):
    for field in frappe.get_meta("Employee").fields:
        if not field.reqd or values.get(field.fieldname) not in (None, ""):
            continue
        if field.fieldname == "gender":
            _insert("Gender", "Not Applicable", {"gender": "Not Applicable"}, created)
            values[field.fieldname] = "Not Applicable"
        elif field.fieldname == "date_of_birth":
            # A synthetic robot date, not personal data; valid before joining.
            values[field.fieldname] = "2000-01-01"
        elif field.default and not str(field.default).startswith(":"):
            values[field.fieldname] = field.default
        elif field.fieldtype == "Select":
            values[field.fieldname] = next(option for option in field.options.splitlines() if option)
        else:
            frappe.throw(f"Employee requires an explicit bootstrap value: {field.fieldname}")


def _bots(created):
    for role in roles():
        email = f"bot-{role['code'].lower()}@users.atlas.invalid"
        label = f"ربات {role['label']}"
        _insert("User", email, {
            "email": email, "first_name": label, "user_type": "System User",
            "enabled": 1, "send_welcome_email": 0,
            # Frappe derives System User from a role with desk_access.
            "roles": [{"role": "Employee"}],
        }, created)
        if frappe.db.exists("Employee", {"user_id": email}):
            continue
        designation = f"ربات {role['code']}"
        _insert("Designation", designation, {"designation_name": designation}, created)
        values = {
            "first_name": label, "employee_name": label, "user_id": email,
            "company": "آتیلیس", "status": "Active", "date_of_joining": JOINING_DATE,
            "designation": designation, "create_user_permission": 0,
        }
        _employee_defaults(values, created)
        _insert("Employee", {"user_id": email}, values, created)


def apply(companies=True, bots=True, activity_types=True):
    created = {}
    if companies:
        _companies(created)
    if activity_types:
        _activity_types(created)
    if bots:
        _bots(created)
    return {"created": created, "total_created": sum(created.values())}
