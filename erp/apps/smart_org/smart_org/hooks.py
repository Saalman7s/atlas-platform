app_name = "smart_org"
app_title = "Smart Org"
app_publisher = "Aatilis"
app_description = "ERP tenant bootstrap and AI usage rollups"
app_email = "dev@aatilis.ir"
app_license = "MIT"
required_apps = ["erpnext", "hrms"]

after_install = "smart_org.setup.after_install"
after_migrate = "smart_org.setup.after_migrate"

fixtures = [{"dt": "Custom Field", "filters": [["name", "in", [
    "Timesheet Detail-ai_usage_section", "Timesheet Detail-ai_model",
    "Timesheet Detail-ai_agent_role", "Timesheet Detail-ai_session_code",
    "Timesheet Detail-ai_input_tokens", "Timesheet Detail-ai_output_tokens",
    "Timesheet Detail-ai_cost", "Timesheet Detail-ai_ctx_pct",
    "Task-ai_usage_section", "Task-ai_total_tokens", "Task-ai_total_cost",
    "Task-ai_session_count", "Task-ai_agent_count",
]]]}]

doc_events = {
    "Timesheet": {
        "before_validate": "smart_org.tenant.validate_timesheet",
        "validate": "smart_org.tenant.validate_timesheet",
        "on_submit": "smart_org.rollup.on_timesheet_change",
        "on_cancel": "smart_org.rollup.on_timesheet_change",
        "on_trash": "smart_org.rollup.on_timesheet_change",
    },
    "Timesheet Detail": {"validate": "smart_org.tenant.validate_detail"},
    "Custom Field": {"before_insert": "smart_org.setup.position_section"},
}
