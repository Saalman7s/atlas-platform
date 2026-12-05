"""Run with bench execute exec(open(...).read()); retain only two sample tasks/sheets."""
import json
from pathlib import Path

import frappe
from smart_org import rollup
from smart_org.tenant import roles, validate_detail

assert frappe.local.site == 'erp-dev.localhost', 'Dev acceptance script only'
assert 'smart_org' in frappe.get_installed_apps()
report = {}
emails = [f"bot-{r['code'].lower()}@users.atlas.invalid" for r in roles()]
users = frappe.get_all('User', filters={'name': ['in', emails]}, fields=['name','enabled','user_type','send_welcome_email'])
employees = frappe.get_all('Employee', filters={'user_id': ['in', emails]}, fields=['name','user_id','company','status','date_of_joining','gender','date_of_birth'])
assert len(users) == len(employees) == 19
assert all(u.enabled and u.user_type == 'System User' and not u.send_welcome_email for u in users)
assert all(e.company == 'آتیلیس' and e.status == 'Active' and str(e.date_of_joining) == '2026-11-26' for e in employees)
report['bots'] = {'users': len(users), 'employees': len(employees)}
report['companies'] = frappe.get_all('Company', fields=['name','abbr','parent_company','is_group','default_currency','country','create_chart_of_accounts_based_on','existing_company'], order_by='abbr')
assert {c.name:c.abbr for c in report['companies']} == {'آتیلیس':'ATL','شبک':'SHB','یوزیفای':'UZF','آوین':'AVN'}
assert all(c.country == 'Iran' and c.default_currency == 'IRR' for c in report['companies'])
assert all(c.parent_company == 'آتیلیس' for c in report['companies'] if c.abbr != 'ATL')
for dt, n in [('Timesheet Detail',8),('Task',5)]:
    fs=frappe.get_all('Custom Field',filters={'dt':dt,'fieldname':['like','ai_%']},fields=['fieldname','fieldtype','no_copy','read_only','in_list_view','insert_after','options'])
    assert len(fs) == n and all(f.no_copy for f in fs)
    if dt == 'Task':
        assert all(f.read_only for f in fs if f.fieldtype != 'Section Break')
    else:
        assert {f.fieldname for f in fs if f.in_list_view} == {'ai_session_code','ai_cost'}
    assert all(f.options == 'IRR' for f in fs if f.fieldtype == 'Currency')
    from smart_org.setup import _anchor
    assert next(f for f in fs if f.fieldtype == 'Section Break').insert_after == _anchor(dt)
report['custom_fields'] = 13
report['activity_types'] = frappe.get_all('Activity Type',filters={'name':['in',['Agent Session','انتظار مشتری']]},fields=['name','billing_rate'])
assert len(report['activity_types']) == 2
assert frappe.db.get_value('Activity Type','انتظار مشتری','billing_rate') == 0

prefix='SMO-M71 0-3 acceptance'
assert not frappe.db.exists('Task', {'subject': prefix+' parent'}), 'Samples already exist; do not duplicate'
parent=frappe.get_doc({'doctype':'Task','subject':prefix+' parent','is_group':1}).insert(ignore_permissions=True)
child=frappe.get_doc({'doctype':'Task','subject':prefix+' child','is_group':1,'parent_task':parent.name}).insert(ignore_permissions=True)


def sheet(task, hour, session='SMO-M71-0-3-parent', role='SMO', activity='Agent Session', billable=0):
    return frappe.get_doc({'doctype':'Timesheet','company':'آتیلیس','currency':'IRR','exchange_rate':1,
        'time_logs':[{'task':task.name,'activity_type':activity,'from_time':f'2026-11-26 {hour:02}:00:00',
                      'to_time':f'2026-11-26 {hour:02}:30:00','is_billable':billable,
                      'ai_model':'acceptance-fixture','ai_session_code':session,'ai_agent_role':role,
                      'ai_input_tokens':1000,'ai_output_tokens':500,'ai_cost':1234}]}).insert(ignore_permissions=True)


def totals(task, expected):
    actual=frappe.db.get_value('Task',task.name,list(rollup.FIELDS),as_dict=True)
    assert list(actual.values()) == expected, (task.name, actual, expected)
    return dict(actual)

p_sheet=sheet(parent,1)
totals(parent,[0,0,0,0])
p_sheet.submit()
report['single_task']=totals(parent,[1500,1234,1,1])
c_sheet=sheet(child,2,session='SMO-M71-0-3-child')
c_sheet.submit()
report['child']=totals(child,[1500,1234,1,1])
report['parent']=totals(parent,[3000,2468,2,1])
report['samples']={'parent':parent.name,'child':child.name,'timesheets':[p_sheet.name,c_sheet.name]}
frappe.db.commit()

# Extra lifecycle checks are rolled back, leaving the visible fixtures intact.
frappe.db.savepoint('smart_org_acceptance')
try:
    grandchild=frappe.get_doc({'doctype':'Task','subject':prefix+' grandchild','parent_task':child.name}).insert(ignore_permissions=True)
    g_sheet=sheet(grandchild,3,session='SMO-M71-0-3-child')
    g_sheet.submit()
    totals(parent,[4500,3702,2,1])
    totals(child,[3000,2468,1,1])
    # Submission is included, deletion hook explicitly excludes its still-present rows.
    rollup.on_timesheet_change(g_sheet,'on_trash')
    totals(parent,[3000,2468,2,1])
    rollup.recompute_all()
    totals(parent,[4500,3702,2,1])
    g_sheet.cancel()
    totals(parent,[3000,2468,2,1])
    totals(grandchild,[0,0,0,0])
    frappe.delete_doc('Timesheet',g_sheet.name,ignore_permissions=True)
    totals(parent,[3000,2468,2,1])
    draft=sheet(child,4,session='ignored-draft')
    totals(parent,[3000,2468,2,1])
    frappe.delete_doc('Timesheet',draft.name,ignore_permissions=True)
    totals(parent,[3000,2468,2,1])
    blank=sheet(child,5,session='',role='')
    blank.submit()
    totals(parent,[4500,3702,2,1])
    blank.cancel()
    other=sheet(child,6,session='other-role',role='CORE')
    other.submit()
    totals(parent,[4500,3702,3,2])
    other.cancel()
    waiting=sheet(child,7,activity='انتظار مشتری',billable=1)
    assert waiting.time_logs[0].is_billable == 0
    assert waiting.total_billable_hours == waiting.total_billable_amount == 0
    waiting.submit()
    waiting.reload()
    assert waiting.time_logs[0].is_billable == 0
    waiting.cancel()
    ordinary=sheet(child,8,billable=1)
    assert ordinary.time_logs[0].is_billable == 1
    detail=frappe.get_doc({'doctype':'Timesheet Detail','activity_type':'انتظار مشتری','is_billable':1})
    detail.run_method('validate')
    assert detail.is_billable == 0
    report['waiting_is_billable']=waiting.time_logs[0].is_billable
    report['ordinary_is_billable']=ordinary.time_logs[0].is_billable
    report['edge_cases']=['draft excluded','grandchild included','distinct across subtree','cancel zeroes leaf',
                          'trash excludes before deletion','cancelled and draft delete','empty identities excluded','second role counted',
                          'waiting draft and submit non-billable','child validate dispatched','other activities unchanged']
finally:
    frappe.db.rollback(save_point='smart_org_acceptance')
    frappe.clear_cache(doctype='Task')

original_sql=frappe.db.sql
queries=[]
def counted(query,*args,**kwargs):
    queries.append(str(query))
    return original_sql(query,*args,**kwargs)
modified=frappe.db.get_value('Task',parent.name,'modified')
frappe.db.sql=counted
try:
    report['recompute_all']=rollup.recompute_all()
finally:
    frappe.db.sql=original_sql
assert sum('GROUP BY root.name' in q for q in queries) == 1
assert report['recompute_all']['updated'] == 0
assert frappe.db.get_value('Task',parent.name,'modified') == modified
report['rollup_group_queries']=1
report['installed_apps']=frappe.get_installed_apps()
Path('/tmp/smo-03-acceptance.json').write_text(json.dumps(report,ensure_ascii=False,default=str,indent=2))
print(json.dumps(report,ensure_ascii=False,default=str))
