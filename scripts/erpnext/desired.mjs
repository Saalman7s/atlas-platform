// scripts/erpnext/desired.mjs
//
// "Desired state" data for the ERPNext provisioner — kept separate from the
// executor (provision.mjs) so card 12 and future per-customer sites can reuse
// the same definitions without depending on the CLI.
//
// 13 OrgUnit enum values, copied from packages/core/database/prisma/smart-org/schema.prisma.
// Keep this list in sync by hand if the enum changes — there is no cross-package
// import here on purpose (this file has zero dependencies).
export const ORG_UNITS = [
  'MANAGEMENT',
  'MARKETING',
  'SALES',
  'LEGAL',
  'FINANCE',
  'HR',
  'CUSTOMER',
  'CONTENT',
  'TECH',
  'INFRASTRUCTURE',
  'PROCUREMENT',
  'INVENTORY',
  'PRODUCTION',
];

export const PROD_HOST_MARKER = 'erp.aatilis.ir';

// Each entry: identity = { dt, fieldname } (also the Frappe-computed name
// `${dt}-${fieldname}`); fields = everything we assert and keep in sync.
export function customFields() {
  return [
    {
      dt: 'Project',
      fieldname: 'atlas_workspace_id',
      fields: {
        fieldtype: 'Data',
        label: 'Workspace ID',
        in_standard_filter: 1,
        insert_after: 'project_name',
      },
    },
    {
      dt: 'Task',
      fieldname: 'atlas_target_value',
      fields: {
        fieldtype: 'Data',
        label: 'عدد هدف',
      },
    },
    {
      dt: 'Task',
      fieldname: 'atlas_expected_output',
      fields: {
        fieldtype: 'Small Text',
        label: 'خروجی مشخص',
      },
    },
    {
      dt: 'Task',
      fieldname: 'atlas_session_code',
      fields: {
        fieldtype: 'Data',
        label: 'کد نوبت',
        in_standard_filter: 1,
        insert_after: 'subject',
      },
    },
    {
      dt: 'Task',
      fieldname: 'atlas_unit',
      fields: {
        fieldtype: 'Select',
        label: 'واحد',
        options: ORG_UNITS.join('\n'),
      },
    },
    {
      // card 18 (SMO-M60): one ERP Project per Atlas app; `atlas_app` holds the
      // app's short code from `docs/core/ops/ledger/apps.tsv` (e.g. 'SMO', 'BZR').
      // In list view + standard filter so Saeed and employees can filter the
      // project list by app without opening each record.
      dt: 'Project',
      fieldname: 'atlas_app',
      fields: {
        fieldtype: 'Data',
        label: 'کد اپ اطلس',
        in_standard_filter: 1,
        in_list_view: 1,
        insert_after: 'atlas_workspace_id',
      },
    },
    {
      dt: 'Timesheet',
      fieldname: 'atlas_source',
      fields: {
        fieldtype: 'Select',
        label: 'منبع',
        options: 'manual\nledger',
        default: 'manual',
      },
    },
    {
      dt: 'User',
      fieldname: 'atlas_membership_id',
      fields: {
        fieldtype: 'Data',
        label: 'شناسه عضویت',
        read_only: 1,
      },
    },
  ];
}

export const ACTIVITY_TYPES = ['توسعه', 'طراحی', 'پشتیبانی', 'جلسه', 'agent'];

// Webhook docs — fixed names so inserts are idempotent (Frappe raises
// "Please set the document name" if `name` is missing on insert).
// Three webhooks, not four: Timesheet is deferred to phase 2 (no
// notification need in phase 1; card 9 architecture note).
// request_structure: 'JSON' + webhook_json (Jinja template) — 'Form' and
// 'Form URL-Encoded' are the only valid non-JSON values in Frappe v16; our
// earlier 'Form' value sent an empty body (no webhook_data/webhook_json).
export function webhookDocs({ webhookUrl, webhookSecret }) {
  return [
    {
      name: 'atlas-task-on-update',
      webhook_doctype: 'Task',
      webhook_docevent: 'on_update',
      request_url: webhookUrl,
      request_structure: 'JSON',
      request_method: 'POST',
      timeout: 5,
      enable_security: 1,
      webhook_secret: webhookSecret || '',
      webhook_json:
        '{\n "doctype": "{{ doc.doctype }}",\n "name": "{{ doc.name }}",\n "status": "{{ doc.status }}",\n "subject": {{ doc.subject | tojson }},\n "project": "{{ doc.project }}",\n "exp_end_date": "{{ doc.exp_end_date }}",\n "owner": "{{ doc.owner }}",\n "modified_by": "{{ doc.modified_by }}",\n "atlas_session_code": "{{ doc.atlas_session_code }}"\n}',
    },
    {
      name: 'atlas-todo-after-insert',
      webhook_doctype: 'ToDo',
      webhook_docevent: 'after_insert',
      condition: 'doc.reference_type == "Task"',
      request_url: webhookUrl,
      request_structure: 'JSON',
      request_method: 'POST',
      timeout: 5,
      enable_security: 1,
      webhook_secret: webhookSecret || '',
      webhook_json:
        '{\n "doctype": "ToDo",\n "name": "{{ doc.name }}",\n "reference_type": "{{ doc.reference_type }}",\n "reference_name": "{{ doc.reference_name }}",\n "allocated_to": "{{ doc.allocated_to }}",\n "assigned_by": "{{ doc.assigned_by }}",\n "status": "{{ doc.status }}",\n "date": "{{ doc.date }}"\n}',
    },
    {
      name: 'atlas-project-on-update',
      webhook_doctype: 'Project',
      webhook_docevent: 'on_update',
      request_url: webhookUrl,
      request_structure: 'JSON',
      request_method: 'POST',
      timeout: 5,
      enable_security: 1,
      webhook_secret: webhookSecret || '',
      webhook_json:
        '{\n "doctype": "Project",\n "name": "{{ doc.name }}",\n "project_name": {{ doc.project_name | tojson }},\n "status": "{{ doc.status }}",\n "atlas_workspace_id": "{{ doc.atlas_workspace_id }}"\n}',
    },
  ];
}

// Roles are only checked for existence, never created (card's explicit rule).
export const EXPECTED_ROLES = ['Projects User', 'Projects Manager'];

// Custom DocPerms (frappe → Role Permissions Manager → "Add a New Rule") —
// idempotent: located by (document_type, role, permlevel) match.
// card 16: Projects User needs read+select on Customer so the per-user ERP
// client can getList Customer directly (no provisioner fallback needed after this).
export function customDocPerms() {
  // `parent` is the Frappe field on Custom DocPerm that holds the target DocType name.
  return [
    {
      parent: 'Customer',
      role: 'Projects User',
      permlevel: 0,
      read: 1,
      select: 1,
    },
  ];
}
