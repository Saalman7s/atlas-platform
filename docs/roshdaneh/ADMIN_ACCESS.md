# App administration

Open /dashboard/admin/users from the management navigation. Account review and blocking are global. Identity review, club management and attendance use the selected active organization. Confirm the organization before a mutation. The picker reloads the document on switch. Close other open tabs before switching to avoid stale forms. Attendance list subjects and the operators who may view, edit, export or manage results are separate controls.

## Offline owner setup

Deploy the social migration before serving the new application. Use a trusted operator environment with both database URLs and inject ROSHDANEH_ADMIN_PHONE (local mobile format), ROSHDANEH_ADMIN_USER_ID and ROSHDANEH_ADMIN_ORG_ID from private configuration. Confirm the immutable ID and organization through independent identity review. Never supply these via a browser, repository file or command line.

From the app directory, run `node scripts/provision-app-admin.mjs` to validate, then only with explicit environment approval run `node scripts/provision-app-admin.mjs --apply`. The latter grants foundation SUPER_ADMIN and social admin with isSuperuser. It requires a matching active identity, approved account, independent level-two evidence and active membership. No number automatically confers privileges at sign-in.

The two databases commit separately. If interrupted, inspect APP_ADMIN_PROVISION in both audit logs and both role records. Revalidate before retrying. To roll back, restore the recorded previous roles and social isSuperuser=false for the affected grants through a trusted operator, preserve audit history and verify revocation in a fresh session. Retain another eligible administrator.

## Limits

The global role grants administration, not private conversation membership or access to arbitrary private files. Tab restrictions remove access from signed-in accounts. The catalog in lib/governance/tabs.ts maps dashboard paths and associated API families. Add new aliases there and test direct navigation. Public resources remain public. The shell refreshes restrictions on focus and every 30 seconds. Already downloaded content cannot be recalled. Restore a tab to resume normal domain authorization.

## Browser regression

Use a disposable app on loopback with external providers disabled and freshly migrated test databases. Set MESSAGING_E2E_URL to the local app origin, PLAYWRIGHT_MODULE and CHROMIUM_PATH to the test tools. Set ROSHDANEH_DATABASE_URL and BONYAD_ROSHD_DATABASE_URL to the corresponding ROSHDANEH_TEST_DATABASE_URL and BONYAD_ROSHD_TEST_DATABASE_URL. Both databases must be on 127.0.0.1 with names ending in _test. Run `node scripts/admin-browser.mjs` from the app directory. The script creates synthetic accounts including a privileged fixture. Discard the isolated databases after testing. Never expose the fixture server publicly.
