'use strict';

const path = require('node:path');

/**
 * Route 1's `cwd`, tool allow-list and `--permission-mode` are open question 3
 * in docs/smart-org/tasks/chat/PACK.md ("route 1's tool allow-list, cwd and
 * --permission-mode") — unanswered by Saeed as of this card. CHAT_GATEWAY_PLAN.md
 * §1 only says this is "a full agent in real repositories, not a chat" (decision
 * چ‌ت۳), it does not say which repositories or which tools.
 *
 * So this file ships the most conservative default that still lets the card's
 * acceptance tests pass, not a guess at the real policy:
 *   - cwd is this service's OWN directory, not a real repository. An agent
 *     spawned with no further configuration can only see/touch this small,
 *     disposable directory.
 *   - permissionMode is Claude Code's own most conservative value ('default':
 *     asks for approval, nothing pre-granted).
 *   - allowedTools is empty, i.e. the --allowedTools flag is omitted entirely
 *     and permissionMode alone governs what the agent may do.
 *
 * When Saeed answers question 3, edit the values below — server.js should not
 * need to change. A real deployment will likely want `cwd` to be a list of
 * allowed repo roots (plural, per the plan) rather than one path; that is a
 * reason to keep this as its own module, not a reason to guess the shape now.
 */
module.exports = {
  cwd: path.resolve(__dirname),
  permissionMode: 'default',
  allowedTools: [],
};
