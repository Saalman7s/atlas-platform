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

// Webhook docs have no deterministic name in Frappe (naming_series: hash), so
// they are located by filter (doctype + event + url), not by name.
export function webhookDocs({ webhookUrl, webhookSecret }) {
  return ['Project', 'Task', 'Timesheet'].map((doctype) => ({
    webhook_doctype: doctype,
    webhook_docevent: 'on_update',
    request_url: webhookUrl,
    // Form posts the full doc as form fields (incl. name/doctype/modified) —
    // simpler than JSON's webhook_data row mapping for what card 9 needs.
    request_structure: 'Form',
    enable_security: 1,
    webhook_secret: webhookSecret || '',
  }));
}

// Roles are only checked for existence, never created (card's explicit rule).
export const EXPECTED_ROLES = ['Projects User', 'Projects Manager'];
