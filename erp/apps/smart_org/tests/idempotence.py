"""SMO_VERIFY_MODE=save before migrate; default compare after migrate."""
import hashlib
import json
import os
from pathlib import Path

import frappe
from smart_org.tenant import apply

assert frappe.local.site == 'erp-dev.localhost'
path=Path('/tmp/smo-03-idempotence-baseline.json')

def snapshot():
    tables={}
    for dt in ['Company','User','Has Role','Employee','Designation','Activity Type','Gender',
               'Warehouse Type','Account','Warehouse','Cost Center','Department','Task','Timesheet','Timesheet Detail','Custom Field']:
        filters={'dt':['in',['Task','Timesheet Detail']],'fieldname':['like','ai_%']} if dt == 'Custom Field' else {}
        if dt == 'Has Role':
            # Frappe recreates Flow Workspace's role rows during migrate;
            # those are unrelated to the tenant's User role assignments.
            filters={'parenttype':'User'}
        rows=frappe.get_all(dt,filters=filters,fields=['*'],order_by='name')
        tables[dt]={row.name:hashlib.sha256(json.dumps(row,sort_keys=True,default=str).encode()).hexdigest() for row in rows}
    return tables

before=snapshot()
result=apply()
after=snapshot()
assert result['total_created'] == 0, result
assert before == after, 'tenant.apply changed persisted records'
if os.environ.get('SMO_VERIFY_MODE') == 'save':
    path.write_text(json.dumps(after))
    print(json.dumps({'tenant_apply':result,'baseline_records':sum(len(v) for v in after.values())}))
else:
    baseline=json.loads(path.read_text())
    delta={dt:{'added':len(set(after[dt])-set(old)),
               'removed':len(set(old)-set(after[dt])),
               'changed':sum(old[k]!=after[dt][k] for k in old.keys() & after[dt].keys())}
           for dt,old in baseline.items()}
    print(json.dumps({'tenant_apply':result,'migration_delta':delta}))
    assert all(not any(d.values()) for d in delta.values()), delta
