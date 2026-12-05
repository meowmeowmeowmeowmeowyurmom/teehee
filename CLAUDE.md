# Tools available in cloud sessions

The user's Default cloud environment runs a setup script that installs these in every fresh session.
If a command is missing, the session was resumed from an older container; install it by hand as below.

## Agent-Reach (`agent-reach`)
Internet access CLI for agents (GitHub, YouTube, V2EX, web, plus login-only channels such as Reddit and X).
- `agent-reach channels` lists channels and actions; `agent-reach doctor` checks status.
- `agent-reach read <url>` reads a page; `agent-reach github search "<query>"` searches repos.
- Source: https://github.com/Panniantong/Agent-Reach (installed in `/opt/agent-reach-venv`).
- Missing? `python3 -m venv /opt/agent-reach-venv && /opt/agent-reach-venv/bin/pip install "git+https://github.com/Panniantong/agent-reach"`

## FreeLLMAPI (`freellmapi-start`)
Local OpenAI-compatible router over free LLM tiers, at `http://localhost:3001/v1` (source: https://github.com/tashfeenahmed/freellmapi, installed in `/opt/freellmapi`).
- Run `freellmapi-start` to start it. It saves a unified key to `~/.freellmapi/unified.key` (never print or commit it).
- Use `model: "auto"` with `Authorization: Bearer <that key>`.
- Only keyless providers work until the user's provider keys are added. Keys and data do not persist between sessions.
- Wait about 20 seconds after starting; early requests can fail with "no provider key".
