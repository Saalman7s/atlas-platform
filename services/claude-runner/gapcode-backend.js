'use strict';

/**
 * Optional backend: `CLAUDE_RUNNER_BACKEND=gapcode` makes this runner spawn
 * `gapcode exec --json` instead of `claude -p`, and rewrites GapCode's JSONL
 * events into the same `claude --output-format stream-json` lines the
 * gateway adapter (`ai-print-api/.../claude-runner/stream-json.ts`) already
 * parses. The station keeps its id, port and token; only the engine changes.
 */

function buildGapcodeArgs({ prompt, sessionId, profile }) {
  const common = ['--json', '--skip-git-repo-check'];
  if (profile === 'bypass') {
    common.push('--dangerously-bypass-approvals-and-sandbox');
  } else {
    common.push('-c', 'approval_policy="never"', '-c', 'sandbox_mode="read-only"');
  }
  if (sessionId) {
    return ['exec', 'resume', ...common, sessionId, prompt];
  }
  return ['exec', ...common, prompt];
}

function createGapcodeTranslator(write) {
  let sessionId;
  let lastText = '';
  let finished = false;
  const usage = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0 };

  const emit = (obj) => write(JSON.stringify(obj) + '\n');
  const finish = (isError, message) => {
    if (finished) return;
    finished = true;
    emit({
      type: 'result',
      subtype: isError ? 'error' : 'success',
      is_error: isError,
      result: isError ? message : lastText,
      session_id: sessionId,
      usage,
    });
  };

  function handle(event) {
    const item = event.item || {};
    switch (event.type) {
      case 'thread.started':
        sessionId = event.thread_id;
        emit({ type: 'system', subtype: 'init', session_id: sessionId, backend: 'gapcode' });
        return;
      case 'item.started':
        if (item.type === 'command_execution') {
          emit({
            type: 'assistant',
            session_id: sessionId,
            message: {
              role: 'assistant',
              content: [{ type: 'tool_use', id: item.id, name: 'Bash', input: { command: item.command } }],
            },
          });
        }
        return;
      case 'item.completed':
        if (item.type === 'agent_message' && item.text) {
          const text = lastText ? `\n\n${item.text}` : item.text;
          lastText += text;
          emit({
            type: 'stream_event',
            session_id: sessionId,
            event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
          });
        } else if (item.type === 'command_execution') {
          emit({
            type: 'user',
            session_id: sessionId,
            message: {
              role: 'user',
              content: [
                {
                  type: 'tool_result',
                  tool_use_id: item.id,
                  content: item.aggregated_output || '',
                  is_error: typeof item.exit_code === 'number' && item.exit_code !== 0,
                },
              ],
            },
          });
        }
        return;
      case 'turn.completed': {
        const u = event.usage || {};
        usage.input_tokens += u.input_tokens || 0;
        usage.output_tokens += (u.output_tokens || 0) + (u.reasoning_output_tokens || 0);
        usage.cache_read_input_tokens += u.cached_input_tokens || 0;
        finish(false);
        return;
      }
      case 'turn.failed':
        finish(true, (event.error && event.error.message) || 'gapcode turn failed');
        return;
      case 'error':
        finish(true, event.message || 'gapcode error');
        return;
      default:
        return;
    }
  }

  let buffer = '';
  const api = {
    push(chunk) {
      buffer += chunk.toString('utf8');
      let nl;
      while ((nl = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        try {
          handle(JSON.parse(line));
        } catch {
          // non-JSON noise from the CLI is ignored
        }
      }
    },
    end(exitCode, stderrText) {
      if (buffer.trim()) api.push('\n');
      if (!finished && exitCode !== 0) {
        finish(true, (stderrText || '').trim() || `gapcode exited with code ${exitCode}`);
      } else if (!finished) {
        finish(false);
      }
    },
  };
  return api;
}

module.exports = { buildGapcodeArgs, createGapcodeTranslator };
