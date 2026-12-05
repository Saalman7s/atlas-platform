"""Submitted Timesheet usage, aggregated once across Task nested-set subtrees."""

import frappe

FIELDS = ("ai_total_tokens", "ai_total_cost", "ai_session_count", "ai_agent_count")


def on_timesheet_change(doc, method=None):
    tasks = sorted({row.task for row in doc.time_logs if row.task})
    if not tasks:
        return {"tasks": 0, "updated": 0}
    ancestors = frappe.db.sql("""
        SELECT DISTINCT ancestor.name
        FROM `tabTask` ancestor
        JOIN `tabTask` touched
          ON touched.lft >= ancestor.lft AND touched.rgt <= ancestor.rgt
        WHERE touched.name IN %(tasks)s
    """, {"tasks": tasks}, pluck=True)
    # on_trash runs before deletion; explicitly exclude this Timesheet.
    return _recompute(ancestors, doc.name if method == "on_trash" else None)


def recompute_all():
    return _recompute()


def _recompute(names=None, excluded_timesheet=None):
    if names is not None and not names:
        return {"tasks": 0, "updated": 0}
    where = "WHERE root.name IN %(names)s" if names is not None else ""
    rows = frappe.db.sql(f"""
        SELECT root.name,
            COALESCE(SUM(COALESCE(logged.ai_input_tokens, 0)
                + COALESCE(logged.ai_output_tokens, 0)), 0) AS ai_total_tokens,
            COALESCE(SUM(logged.ai_cost), 0) AS ai_total_cost,
            COUNT(DISTINCT NULLIF(logged.ai_session_code, '')) AS ai_session_count,
            COUNT(DISTINCT NULLIF(logged.ai_agent_role, '')) AS ai_agent_count,
            MAX(root.ai_total_tokens) AS old_tokens,
            MAX(root.ai_total_cost) AS old_cost,
            MAX(root.ai_session_count) AS old_sessions,
            MAX(root.ai_agent_count) AS old_agents
        FROM `tabTask` root
        LEFT JOIN `tabTask` leaf ON leaf.lft >= root.lft AND leaf.rgt <= root.rgt
        LEFT JOIN (
            SELECT detail.* FROM `tabTimesheet Detail` detail
            JOIN `tabTimesheet` sheet ON sheet.name = detail.parent
            WHERE sheet.docstatus = 1 AND detail.parenttype = 'Timesheet'
              AND detail.parentfield = 'time_logs'
              AND (%(excluded)s IS NULL OR sheet.name != %(excluded)s)
        ) logged ON logged.task = leaf.name
        {where}
        GROUP BY root.name
    """, {"names": names, "excluded": excluded_timesheet}, as_dict=True)
    updated = 0
    previous = frappe.flags.ignore_permissions
    try:
        # Database.set_value bypasses document permissions and has no
        # ignore_permissions keyword in Frappe 16; scope the explicit flag.
        frappe.flags.ignore_permissions = True
        for row in rows:
            before = [row[key] or 0 for key in ("old_tokens", "old_cost", "old_sessions", "old_agents")]
            values = {field: row[field] for field in FIELDS}
            if before != list(values.values()):
                frappe.db.set_value("Task", row.name, values, update_modified=False)
                updated += 1
    finally:
        frappe.flags.ignore_permissions = previous
    return {"tasks": len(rows), "updated": updated}
