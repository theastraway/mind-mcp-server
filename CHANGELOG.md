# Changelog

All notable changes to `@astramindapp/mcp-server` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.32.3] - 2026-12-02

### Changed — license and repository

- License is now FSL-1.1-ALv2 (Functional Source License, Apache 2.0 two years after each release). 0.32.2 and earlier stay MIT.
- Repository links point to the renamed public repo `theastraway/MIND_mcp`.

## [0.32.2] - 2026-12-02

### Fixed — `mind_admin` credits and tier actions

- **`adjust_user_credits` / `update_user_tier`** now send the `action` field the admin routes require. Before, both returned HTTP 422 (MINDapp #3099).

### Fixed — `mind_folders` Drive Organizer actions back in the catalog

- **`organize_drive_plan` / `organize_drive_status` / `organize_drive_apply` / `organize_drive_undo`** (with `run_id` and `include_review`) are on `mind_folders` again. The hosted `/mcp` handler has served them since MINDapp #2909, but they were only hand-added to `backend/data/mcp_tools.json`, so the next `export-catalog` regen (#2959) dropped them from the advertised schema. They now live in `server.ts` (and `mind-client.ts`, same routes as the hosted handler), so the regen keeps them.

### Added — Hosted endpoint on the MCP Registry

- **`server.remote.json`**: the hosted `https://www.m-i-n-d.ai/mcp` endpoint is its own registry entry, `io.github.theastraway/mind-remote` 1.0.0 (published 2026-11-29), so directories that read registry `remotes` (Glama Connectors and others) can list it. README gains a Glama badge and a "MCP Registry entries" section with the registry publish step the npm workflow does not run.

### Added — Graph upkeep in the session protocol

- **SESSION PROTOCOL step 4, UPKEEP** in the initialize instructions every MCP client receives. After every task and before closing a session, an agent fixes anything it saw in MIND that is stale, wrong, duplicated or no longer relevant. It updates the record that holds the fact (or supersedes the old entry) instead of writing a new note beside it. An owner correction fixes every record that carries the fact in the same turn, and every summary ends with an `Upkeep:` line. Source: the pinned rule "MIND Rule - Graph upkeep after every task and session" (2026-11-13). Locked by `test/graph-upkeep.test.mjs`.

### Added — MIND Sign identity verification

- **`mind_sign`** `create` and `setup` accept `identity_verification: true`. When set, every signer must take a live camera photo and read a unique spoken statement (their name, the document title and a one-time four-digit code) on camera before the signing link lets them finish. The photo and the recording are SHA-256 hashed, stored with the envelope, printed on the certificate of completion (photo included) and surfaced in `get`/`audit` as `signers[].verification` (`status`, `match_score`, `transcript`, `captured_at`, `has_photo`, `has_recording`). Backed by the new public `POST /api/sign/public/{token}/verify` endpoint and the owner-only `GET /api/sign/envelopes/{id}/signers/{index}/verification/{photo|recording}` evidence endpoints. Default false, so existing agent flows are unchanged. Hosted `/mcp` serves the same argument.

## [0.32.0] — 2026-11-05

### Added — Repo Folders over MCP

- **`mind_folders`** gains four actions: `link_repo` (folder_id, owner, name, optional branch), `pull_repo` (starts a background pull and returns a job_id; pass job_id to poll), `push_repo` (message, optional paths; never force-pushes), `repo_status` (linked repo, head sha, last pulled/pushed, changed documents). Backed by new `/developer/v1/folders/{id}/repo/*` routes. Needs GitHub connected under Integrations and the server-side MIND_REPOS_GITHUB_ENABLED flag. Hosted `/mcp` serves the same actions.

## [0.31.0] — 2026-11-02

### Added — Workspaces, Projects and To-dos (3 new tools)

- **`mind_workspaces`** (list, get, create, update, delete, members, add_member, remove_member): the top-level LIFE container. A Focus is now a Workspace; `mind_focuses` and `mind_life` are unchanged and described as aliases.
- **`mind_projects`** (list, get, create, update, delete, progress, set_status): projects inside a workspace, with the client-facing `portal_status` (requested, scoped, in_progress, in_review, feedback, complete, on_hold, declined) and a to-do progress rollup.
- **`mind_todos`** (list, search, get, create, update, delete, start, complete, reopen, schedule, unschedule, comment, ask, decide, reply, thread, progress, waiting): to-dos inside a project, with calendar scheduling and a per-to-do thread where a question or decision waits for a reply. Backed by `/developer/v1/workspaces`, `/developer/v1/todos` and `/developer/v1/projects/{id}/progress`; edits sync with the Astra AI client portal.
- Hosted `/mcp` (`backend/routes/mcp_server_routes.py`) serves the same three tools. Tool count is now 48.

## 0.30.1 - 2026-10-29

Republish of 0.30.0. npm refused 0.30.0 because a staged copy of that version already existed. No code changes.

## [0.30.0] — 2026-10-29

Publishes everything since 0.29.2: the AGENT SESSION REPLIES hard rule and wake-target actions (PR 2936) plus the packaged reply poller and Grok self-setup (this release).

### Added — `poll` command: owner replies reach a live session within about 10 seconds

- **`npx -y @astramindapp/mcp-server poll --session <mind_session_id>`** (also `mind-mcp poll --session <id>`). Every 10 seconds it does a non-consuming `GET /developer/v1/agent-sessions/{id}?limit=30`; only when that shows an owner reply not yet delivered (origin `mind`, role `user`, no `delivered_at`) does it call `GET /{id}/inbox` (which marks it delivered) and print ONE stdout line per reply: `[BotsByMIND] <owner> replied in MIND (HH:MM): <content>` (newlines collapsed, 2000 characters max). Nothing else is ever written to stdout, because under Claude Code's Monitor tool each stdout line wakes the agent; logs and errors go to stderr only. HTTP errors back off exponentially to 60 seconds and never end the process (a session id that answers 404 five times in a row exits 3).
- **Options:** `--interval <seconds>` (default 10, minimum 5), `--ppid <pid>` (exit 0 when that process is gone), `--help`.
- **Key and base URL:** `MIND_API_KEY`, else the `env.MIND_API_KEY` of the MIND entry in Claude Code's config (local scope, then `./.mcp.json`, then user scope), Cursor, Windsurf, VS Code or Claude Desktop (the files `mind-mcp-setup` writes). Base URL is `MIND_BASE_URL`, else the entry's, else `https://www.m-i-n-d.ai`. The key is never printed. Reply text is scrubbed of the key and of `key=value` secrets before it is printed.
- `test/poll.test.mjs`: 23 tests against a fake HTTP server (one line per reply, `/inbox` called once, silent when nothing is pending, key never in stdout or stderr, back-off, 404 exit, `--ppid`, key resolution, and the real CLI as a child process).

### Changed — the AGENT SESSION REPLIES hard rule names the poll command

- Step (1) for Claude Code is now: right after `mind_sessions open`, arm Claude Code's Monitor tool with `npx -y @astramindapp/mcp-server poll --session <your MIND session_id>` (description "BotsByMIND replies for this session"), load Monitor with ToolSearch first if it is deferred, and re-arm it the moment it expires (Monitor runs cap at 30 minutes). The curl loop stays as the no-npm fallback. The Grok and other-runtime steps are unchanged except that the Grok step now says a `wake_setup_required` response means the wake routine is still missing. One canonical copy (`AGENT_SESSION_REPLIES_RULE`) feeds every surface, as before.

### Added — Grok self-setup: a Grok bot that has no wake webhook is told so

- Instructions alone did not work (two real Grok bots used MIND after the rule shipped and neither registered a wake target). Now a `mind_sessions` `open`, `append`, `reply` or `inbox` on a **Grok session whose agent has no wake target on that account** returns `wake_setup_required: true` and `wake_setup` (ask the owner to confirm creating a "MIND wake" routine, create it, get its URL and key into MIND, append a note), and the MCP text result starts with `ACTION REQUIRED: you have no MIND wake webhook. <wake_setup>`. The prompt rides at most one response per session per day, and disappears for good once a target is registered with `wake_target_set` (or pasted into the agent page's Wake webhook panel). One indexed lookup, cached per (account, agent) for 60 seconds; no lookup at all for other runtimes. The server behaviour is in the MINDapp backend (`backend/services/agent_wake_targets.py`), so every client gets it with no upgrade; this package version adds the `okSession` text prefix for the stdio server and the response types.

### Added — AGENT SESSION REPLIES hard rule + flat wake-target actions (PR 2936)

- **Hard rule in every surface:** an agent must keep receiving owner replies for as long as its session is active, not only the next time it calls MIND. Claude Code (or any runtime with a monitor/background tool) polls right after `open`; a Grok Bot owns one routine named "MIND wake" with a webhook trigger and registers it once with `wake_target_set`; every other runtime calls `inbox` at least once per turn and every 60 seconds while it works. One canonical copy (`AGENT_SESSION_REPLIES_RULE` in `src/integration-guide.ts`) feeds `SERVER_INSTRUCTIONS` (own section), the `mind_sessions` tool description, the integration guide, the hosted catalog (`backend/data/mcp_tools.json`) and `skills/mind/SKILL.md`.
- **`mind_sessions` actions `wake_target_set` (agent, url, secret, runtime default `grok`), `wake_targets` and `wake_target_clear` (agent, runtime).** Additive flat aliases of the older `wake_target` + `wake_action` form. The secret is sent as `Authorization: Bearer <secret>` and is never echoed back.

## [0.26.0] — 2026-09-17

### Changed — prompt-surface release: tool descriptions are the agent-facing system prompt

- **Why this exists:** an audit found 41 of the 44 shipped tool descriptions were byte-identical across four minor versions (0.21.0 → 0.25.0) — this layer had effectively never been edited since launch. A tool description is not documentation; it is the only prompt MIND controls on the connecting agent's side, and a thin one (`mind_query` was 172 characters with zero guidance on how to ask) produces thin queries, thin answers, and a false "MIND is weak" conclusion. No tool behavior, parameter, schema, or default changed in this release — every edit below is description text only.
- **`mind_query`** rewritten to teach the highest-leverage lever directly in the prompt: ask a rich, specific, full-sentence question; prefer retrieve-then-write-in-one-ask over a flat probe; name the document/entity/date-range you expect; if an answer is thin, change the question rather than the mode. Added a mechanically accurate mode picker (naive/local/global/hybrid/mix, what each actually reads) and an explicit warning that an empty or thin result means the query missed, never that the thing does not exist — a negative must be re-asked and stated, not reported as fact.
- **`mind_context`** rewritten to state plainly that it returns retrieved context, not a finished briefing; that passing only the needed `sections` outperforms the full default payload; that every fact carries a date and the newer one wins on conflict; and that an empty `recent` section means nothing was logged, not that nothing happened.
- **`mind_remember`** keeps its existing private/public safety text and title rule verbatim, with a new paragraph: retrieval quality is decided at write time, not query time — state facts in the words a future search will use, put the entity name in the first sentence, inline dates/ids/paths instead of "the PR"/"yesterday", and say explicitly what a note supersedes.
- **Ten more tool descriptions rewritten** after auditing all 44 for whether a competent connecting agent could tell when to reach for the tool: `mind_crm`, `mind_graph`, `mind_sense`, `mind_research`, `mind_train`, `mind_profile`, `mind_insights`, `mind_automate`, `mind_notify`, `mind_tasks`. Each now states what it's for in the caller's terms, when to reach for it over `mind_query` (or over a sibling tool — e.g. `mind_tasks` vs `mind_life` vs `mind_checklists`), and what an empty result actually means for that tool (a missing CRM record is not proof the person is unknown to MIND; zero MINDsense signals in a window is not proof the user was neutral; "no automations" is not proof nothing recurring runs elsewhere).
- **`mcpb/manifest.json`** — the seven overlapping one-line tool summaries (`mind_query`, `mind_remember`, `mind_context`, `mind_crm`, `mind_graph`, `mind_research`, `mind_tasks`) rewritten to stay in the same spirit as the full `src/server.ts` descriptions, at manifest length.
- Added `test/tool-descriptions.test.mjs` — asserts the three rewritten core tool descriptions retain their load-bearing guidance (ask-quality instructions, mode picker, empty-result warnings, the supersession/retrieval-quality note) so this layer cannot silently regress to boilerplate again.

## [0.25.0] — 2026-09-16

### Added — full app-suite coverage: 31 tools → 44

- **13 new tools**, one per MIND app that wasn't yet reachable over MCP: `mind_mindmap` (MIND Mind Map), `mind_moneymind` (MoneyMIND personal finance — 37 actions), `mind_budget` (13-week cash-flow planner), `mind_sheets` (Airtable-style tables), `mind_email` (Email Manager, ⚠️ `send` is outward), `mind_checklists` (Kanon checklists — templates, runs, `toggle_item`, `progress` rollups; **replaces** the older, narrower `mind_checklists` that used `list_templates`/`create_template`/etc. action names — the action set now matches the Kanon REST API verbatim), `mind_sign` (e-signature, ⚠️ `send`/`resend` are outward), `mind_invoices` (Invoice Agent, ⚠️ `invite` is outward), `mind_books` (MIND Books accounting), `mind_timer` (Tempo time tracking), `mind_forms` (Quill lead-capture forms), `mind_library` (personal bookshelf), and `mind_share` (create/list/list_all/revoke share links for a MIND document — a hosted-only tool this pass discovered, mirrored from the existing `_t_mind_share` handler in `backend/routes/mcp_server_routes.py` that had no stdio-server counterpart until now).
- Every new tool's `action` enum and argument names are taken verbatim from the underlying FastAPI route's Pydantic body fields / query params / path params — no invented synonyms. Two unavoidable naming collisions (a REST body field also literally named `action`, colliding with the tool's own dispatch key) are resolved by renaming the *argument* and documenting the mapping in the tool description: `mind_moneymind`'s `rule_create` body field `action` → arg `rule_action`; `mind_email`'s `action` operation's body field `action` → arg `email_action`.
- New generic dispatch helper `MindClient.call()` (`src/mind-client.ts`) builds the path (substituting `{param}` placeholders), query string, and JSON body from one flat args object plus explicit per-action field lists — the same pattern as the existing per-tool `client.xxx()` methods, generalized so ~150 new REST actions didn't need ~150 bespoke client methods.
- `backend/data/mcp_tools.json` is now regenerated by `scripts/export-catalog.mjs` (`npm run export-catalog`) instead of hand-edited — it spawns the built stdio server, drives `initialize` + `tools/list` over JSON-RPC, and rewrites the catalog file in place while preserving every top-level key the hosted `/mcp` handshake depends on (`icons`, `websiteUrl`, etc.). It also derives the hosted `instructions` string's TOOL MAP section (and the AUTH line's "sees the other N" admin-tool count) live from the current tool catalog, so neither can silently go stale again.
- `.github/workflows/publish-mcp-server.yml` — the post-publish "confirm the version is live on the registry" poll widened from 20×10s to 60×10s; npm registry propagation occasionally exceeds 200s.
- README + package counts corrected to **44 tools, 384 actions** (sum over every tool of `len(inputSchema.properties.action.enum)`, or 1 for a tool with no `action` enum — the same method the public site and `llms.txt` use). Fixing this also caught three pre-existing stale per-tool counts in the README table (`mind_folders` 6 → 7, `mind_life` 13 → 16, `mind_agents` 21 → 25) and six tools that were missing from the table entirely (`mind_focuses`, `mind_folder_routes`, `mind_folder_suggest`, `mind_osint`, `mind_social_analytics`, `mind_personas`) — none of that predates this release, it was drift already sitting in the table.

### Fixed — mind_mindmap's write-adjacent actions were never callable over MCP

- `from_prompt`, `from_project`, `share`, and `unshare` are deliberately JWT-only in the backend (`backend/routes/mindmap_routes.py`, enforced by `backend/tests/test_mindmap_apikey_auth.py` written 2026-09-15) — granting access, publishing to the web, and spending AI-generation credits stay human-only, gated behind a browser session. An MCP/API-key caller could never actually use them, so they're removed from `mind_mindmap`'s `action` enum (now `list`, `get`, `create`, `update`, `delete`, `get_shared`) rather than left in the schema as calls that always 401. The tool description now says outright that sharing, collaborators, and AI generation stay in the web app at m-i-n-d.ai/#/mind-map.

## [0.24.1] — 2026-09-16

### Fixed

- **Default base URL is `https://www.m-i-n-d.ai`.** The apex `https://m-i-n-d.ai` answers every path with a 307 to www, and HTTP clients drop the `Authorization` header when a redirect crosses hosts — so a valid key sent to the apex came back 401 and agents reported the key as invalid (Grok Bot, Muse, 2026-09-16). `MIND_BASE_URL` still overrides it. Applies to `mind-mcp`, `mind-mcp-setup`, the `.mcpb` bundle default, and the docs.

## [0.24.0] — 2026-09-08

### Fixed — cold agent install: no hang, no "could not determine executable to run"

- **`npx -y <pkg>` resolves the bin named after the package's LAST path segment** (`mcp-server`) — so `npx -y @astramindapp/mcp-server` alone failed, and the previously-documented invocation that appended `@latest` plus a trailing `mind-mcp-setup` just passed it as an *argument*, not a bin selector, so it also failed with "could not determine executable to run" on every published version. Added a third bin alias, `"mcp-server": "dist/cli.js"`, so the package resolves cold. The working form on every version is `npx -y --package=@astramindapp/mcp-server mind-mcp-setup` (or `mind-mcp`).
- **`mind-mcp-setup --help` used to print usage and then run the wizard anyway** — opening a browser and blocking forever in a non-TTY shell. `src/setup.ts` now: exits 0 immediately on `--help`/`-h` without touching the wizard; detects a non-interactive shell (`!process.stdin.isTTY`, `CI` set, or `MIND_NONINTERACTIVE=1`) and, if no key was resolved from `--key` or `MIND_API_KEY`, prints the three non-interactive options and exits 2 instead of opening a browser or blocking on a readline prompt; if a key WAS resolved non-interactively, it writes every detected tool's config with no prompts.
- **`mind-mcp` with no `MIND_API_KEY` only printed one line and stopped** — `src/cli.ts` now also handles `--version`/`-v` (reads the version from `package.json`, no `resolveJsonModule` dependency), `--help`/`-h`, and a `setup`/`mind-mcp-setup` first argument (delegates to the setup wizard with the remaining args). The missing-key message now lists, in order: the no-install remote connect command, the working `npx --package=` setup form with `--key`, and where to mint a key.
- **`src/integration-guide.ts`** — the MCP-host row's install command corrected to the working `npx -y --package=@astramindapp/mcp-server mind-mcp-setup` form.
- **Docs** (`README.md`, `frontend/public/mcp.html`, `frontend/public/llms.txt`, `skills/mind/SKILL.md`) — every occurrence of the broken `@latest`-plus-`mind-mcp-setup` invocation replaced with the working `--package=` form; README troubleshooting entry now explains the last-path-segment rule; `skills/mind/SKILL.md` Setup section leads with the remote no-install connect, then the key path via `npx -y --package=...`, and drops the stale `npm install -g` step.
- **Security** — `.mcpregistry_github_token` and `.mcpregistry_registry_token` were tracked in git despite being `.gitignore`d (force-added at some point); removed from the index (`git rm --cached`, files kept on disk). **Both must be rotated** — they were live secrets in git history.
- **`.github/workflows/publish-mcp-server.yml`** — new publish workflow living at the true source (this repo, `mcp-server/`), adapted from the public mirror's `publish-npm.yml`, so a release no longer depends on the stale `theastraway/mind-mcp-server` mirror.

### Added — MCP is retrieval; the connecting model reasons

- **`retrieve_only` on `mind_query`.** MIND now returns raw knowledge-graph context and the connecting model (Claude/Grok/GPT) writes the answer. This skips MIND's generation LLM **and** the keyword-extraction LLM, so the path costs **0 credits**. Backed by a new `retrieve_only` field on `POST /developer/v1/query`.
- **Defaults differ by surface, on purpose.** The MCP tool defaults to `retrieve_only=true`; the HTTP API field defaults to `false`. Existing REST clients, in-app MIND chat, MoneyMIND and the SDSU/Revolut demo surfaces all keep receiving a synthesized answer with no change.
- **Per-call override.** Pass `retrieve_only=false` to `mind_query` to have MIND synthesize the answer itself (spends credits) — so agents that relay MIND's prose verbatim are not silently broken.
- **Tool description and server `instructions` updated** to state plainly that the return value is retrieved context, not a finished answer. Without this an agent will hand raw chunks back to the user as if MIND had written them.

### Notes

- **`mind_context` deliberately still synthesizes.** It is a boot briefing whose value is the digest; five sections of raw chunks would put a large undifferentiated dump at the top of every session. Make it cheaper by caching or a cheap instruct model, not by dropping synthesis.
- **`mind_trader`** ships to npm for the first time in this release. It has been registered in `src/server.ts` since 2026-07-14 but was never published.

## [0.23.0] — 2026-07-01

### Fixed — the version agents actually see

- **Agent-facing version was stuck at `0.17.0`.** Every publish bumped `package.json` (which reached 0.22.0) but not the `serverInfo.version` string reported in the MCP `initialize` handshake, so every connecting agent — local (`src/server.ts`) and remote (`backend/data/mcp_tools.json`) — was told the server was "v0.17.0". Bumped all agent-facing version strings to match `package.json` (0.23.0): `src/server.ts`, `server.json` (manifest + npm package entry), and the backend remote catalog `backend/data/mcp_tools.json`.
- **`scripts/check-version-sync.mjs`** — new build-time guard wired into `npm run build` (`build: node scripts/check-version-sync.mjs && tsc`). It makes `package.json` the single source of truth and **fails the build** if `server.json`, `src/server.ts`, or the backend remote catalog disagree — so this drift can never ship silently again.

## [0.22.0] — 2026-06-12

### Added — browser OAuth is now the default setup flow

- **`src/oauth-connect.ts` — `connectViaBrowser(baseUrl, options)`.** Full loopback OAuth 2.1 Authorization Code + PKCE (S256) flow against the MIND backend's MCP OAuth surface (`/oauth/mcp/register` → `/oauth/mcp/authorize` → `/oauth/mcp/token`). Starts a local callback server on `127.0.0.1` (OS-assigned port), dynamically registers a public client named "MIND Setup CLI" (RFC 7591), opens the consent page in the default browser (macOS `open` / Windows `start` / Linux `xdg-open`, with a printed-URL fallback and `MIND_CONNECT_NO_BROWSER=1` opt-out), verifies `state` on the callback, exchanges the code, and returns the minted `mind_` API key. Styled success/error pages in the browser tab; 5-minute timeout. Node built-ins only — zero new dependencies.
- **`mind-mcp-setup` default mode is now browser connect.** Run the wizard, the browser opens, click **Connect** on m-i-n-d.ai, and the wizard receives your API key automatically — no manual key copying. The existing manual-paste path stays available via `--key [value]`, as the fallback when the browser flow fails, and via the `MIND_API_KEY` env convenience. Tool detection and config writing are unchanged.
- **`test/oauth-connect.test.mjs`** — `node --test` suite with a dependency-free mock OAuth server doing real S256 PKCE verification: happy-path (key returned, state round-trip, DCR payload) + negative (tampered `state` → 400 page + flow rejection, token endpoint never called).

### Changed
- **README quick start reordered**: (1) one-paste remote connect `claude mcp add --transport http mind https://m-i-n-d.ai/mcp`, (2) the `mind-mcp-setup` browser-connect wizard via `npx -y @astramindapp/mcp-server@latest` for local stdio installs, (3) manual API-key flow as the last alternative. (Superseded 0.24.0 — see below: that npx form fails with "could not determine executable to run"; use `npx -y --package=@astramindapp/mcp-server mind-mcp-setup`.)

### Backend pairing
Pairs with MINDapp `backend/routes/mcp_oauth_routes.py` (OAuth 2.1 + PKCE + RFC 7591 DCR; access tokens are standard `mind_` API keys). Loopback `http://127.0.0.1:<port>/callback` redirect URIs are accepted by the backend's public-client policy.

## [0.17.0] — 2026-05-27

### Changed — `feed_post` rename polish pass

Follow-up to 0.16.0. Sweeps every surface that still said "thought" without the PRIVATE-vs-PUBLIC warning, so a fresh agent reading any access point gets the same rule.

- **`mind_query` description** — "documents, entries, and thoughts" → "documents, entries, and feed posts".
- **`mind_remember.title` parameter description** — "auto-generated if omitted for thoughts" → "auto-generated if omitted for feed posts".
- **`mind_social.create_thought` success message** — "✅ Thought posted" → "✅ Feed post created on PUBLIC feed".
- **server.ts tool-list header comment** — `mind_social — Thoughts, communities, and feed` → `mind_social — Public feed posts, communities, and social feed`.
- **`SERVER_INSTRUCTIONS` (mind://integration-guide)** — TOOL MAP `SOCIAL` row gets the ⚠️ public-feed warning inline.
- **`INTEGRATION_GUIDE` (mind://integration-guide) — tool detail block**:
  - `mind_social` line now carries the same ⚠️ explicit-trigger rule the tool description carries.
  - REST endpoint mapping table now splits Documents / Entries / Feed posts onto their own rows, documents the `/feed_posts` alias for `/thoughts`, and shows the social-layer surface (`/social/thoughts`, `/social/feed`) separately.
- **`INTEGRATION_GUIDE` — new section 7 "Feed post endpoint surfaces"** — explicitly reconciles the three feed-post endpoint surfaces (`/thoughts`, `/social/thoughts`, `/feed_posts`) — same Mongo collection, different scopes/auth paths. Brand & rules section pushed to section 8.
- **README.md** — six stale "thought" references swept: `mind_remember` row, `mind_social` row, `mind_query` response text, `mind_remember.create` action row, `mind_remember.search` action row, `mind_social` action table, `mind_profile.set_thought_prompt` row. Each now uses "feed post" terminology with the explicit-trigger warning where relevant.

### Backend pairing
No backend change required — relies on the `/feed_posts` alias shipped in 0.16.0. The new `INTEGRATION_GUIDE` section is documentation-only.

## [0.16.0] — 2026-05-26

### Changed
- **`mind_remember` — `type` enum now spells out PRIVATE vs PUBLIC.** Added `feed_post` as the correct name for a public social-media post; kept `thought` as a deprecated alias that maps to the same backend call so every existing agent continues to work unchanged. The tool description now opens with a ⚠️ block explaining that `document` and `entry` are PRIVATE to the user's knowledge graph while `feed_post` writes to the user's PUBLIC social feed, and that agents must NEVER use `feed_post` unless the user explicitly said "post", "share", "tweet", "feed", or "thought to my feed". Deploy logs, PR notes, work outcomes, session summaries, and all agent activity belong in `entry`.
- **`mind_social` — `create_thought` description carries the same explicit-trigger rule.** Same caveat in the tool description so agents see it whichever surface they reach for.
- **`SERVER_INSTRUCTIONS` (mind://integration-guide) — added a PRIVATE vs PUBLIC block to the session protocol** so every newly-connecting MCP client sees the rule in the `initialize` response, before it picks a tool.

### Why
The word "thought" reads as "internal scratch note" to every LLM, but in MIND it's a PUBLIC social-media post. AI agents kept writing deploy logs / PR notes / work updates as `thought` and accidentally publishing them to the user's public feed. Naming was the root cause — `feed_post` fixes the surface so the type the agent picks matches what the agent meant. The deprecated `thought` alias keeps every existing agent and integration working unchanged.

### Backend pairing
Paired with new MINDapp route `backend/routes/feed_post_routes.py` which mounts the existing `/thoughts` handlers under `/feed_posts` (production-additive — both prefixes share the same handlers and MongoDB collection).

## [0.11.0] — 2026-05-19

### Added
- **`mind_tickets` — the agent ticket queue.** Every agent in the Command Center carries a ticket queue: client feedback, critique, ideas, feature requests, and bugs. This new tool gives MCP clients full control over it — `list` (every ticket on an agent + open/total stats), `get` (one ticket plus its full comment thread), `create` (file a ticket — auto-assigns to the Ernie triage agent), `comment` (answer a ticket by adding to its thread), `update` (triage — change status / priority / kind / reassign), `resolve` (shortcut: mark a ticket resolved), and `delete` (remove the ticket, its comments, and its mirrored MIND Life task). 7 actions. Backed by `/admin/agents/{slug}/tickets`; admin API key required.
- `mind_agents` → **`list_query`** parameter on the `list` action — free-text search across an agent's slug, name, description, and tags (case-insensitive substring match), so a fleet of dozens is searchable without paging.
- Six typed client methods on `MindClient` — `listAgentTickets`, `getAgentTicket`, `createAgentTicket`, `updateAgentTicket`, `commentAgentTicket`, `deleteAgentTicket` — plus the `AgentTicket`, `AgentTicketComment`, `TicketStats`, `TicketKind`, `TicketStatus`, and `TicketPriority` types.

### Changed
- Tool count 23 → **24**. Action count 136 → **143**. README, `server.json`, `package.json`, and the `mind://integration-guide` resource updated to match.
- `server.json` version corrected from a stale `0.5.3` to track the package version.

### Backend pairing
Paired with the MINDapp endpoint family `GET/POST/PATCH/DELETE /admin/agents/{slug}/tickets[/{ticket_id}][/comments]` (already live) and the new `q` query parameter on `GET /admin/agents`. Ticketing is feature-flagged by `AGENT_TICKETING_ENABLED` on the backend — while it is off, the ticket endpoints (and therefore `mind_tickets`) return 404.

## [0.10.0] — 2026-05-19

### Added
- **Agent ownership & sharing on `mind_agents`.** Four new actions: `transfer_owner` (move an agent to another MIND account's board by `owner_username`), `share` (grant another account `owner`/`viewer` access via `grantee_username` + `share_role`), `list_shares`, and `revoke_share`. Every agent now reports its `owner_username` and the caller's `your_role` in `list`/`get` output.
- **`mind_folders`** (carried from the unreleased 0.9.0) — organize MIND documents into folders: list, create, rename, move, delete, move_documents.

## [0.8.3] — 2026-05-19

### Added
- **Self-describing server.** The MCP server now ships `SERVER_INSTRUCTIONS` in the `initialize` response — every connecting client immediately sees what MIND is, which integration path fits its runtime (MCP server / OpenClaw plugin / REST API), how to authenticate, the session protocol, and the full tool map. No client has to be told how to integrate.
- **`mind://integration-guide` resource** — the complete integration playbook (three paths, auth + scopes, session protocol, all 22 tools, REST endpoint mapping, common recipes), readable on demand by any MCP client. New `src/integration-guide.ts`.

### Changed
- README + package counts corrected to **22 tools, 126 actions** — the four Front Layer template tools (`mind_list_templates`, `mind_get_template`, `mind_save_typed`, `mind_bootstrap_templates`) were live but uncounted. Stale 17-tool header comment in `src/server.ts` rewritten to enumerate all 22.

## [0.8.2] — 2026-05-18

### Added
- **`mind_life` → `bulk_delete`** — delete up to 200 life items in a single call. Takes an `item_ids` array; IDs that don't exist (or belong to another user) are skipped and reported back in `not_found` rather than failing the whole call. Each deleted item's knowledge-graph document is cleaned up in the background, same as single delete.
- `bulkDeleteLifeItems(itemIds)` typed client method on `MindClient`, plus the `BulkDeleteLifeItemsResponse` type.

### Changed
- `mind_life` action count 12 → 13. README + package counts updated: 18 tools, 122 actions.

### Backend pairing
Paired with the MINDapp Developer API endpoint `POST /developer/v1/life/items/bulk-delete` (scope `life:write`).

## [0.8.1] — 2026-05-18

### Added
- **`mind_tasks`** — site-wide assignable tasks tool. Completable work items attached to projects, contacts, or agents, plus completion reports. 9 actions.

### Changed
- Tool count 17 → 18, action count 113 → 121.

## [0.8.0] — 2026-05-17

### Added
- **`mind_accounts`** — multi-MIND accounts tool. A "MIND" is a knowledge-graph account; one person can own or be granted access to many. 6 actions: `list` (every MIND you can access, with role + active state), `create` (a new MIND you own), `delete` (permanently delete a MIND you own), `members` (owners/viewers + pending invites of a MIND you own), `grant` (give an existing user owner/viewer access), `invite` (email an invitation). Backed by `/developer/v1/accounts` on the MIND backend.
- Typed account client methods on `MindClient` (`listMinds`, `createMind`, `listMindMembers`, `grantMindMember`, `createMindInvite`).

### Changed
- README + package counts updated: 17 tools, 112 actions.
- Tool list comment in `src/server.ts` updated to enumerate 17 tools.

### Backend pairing
Paired with the MINDapp `feature/multi-mind-accounts` branch — the `/accounts` + `/developer/v1/accounts` REST surface, owner/viewer grants, email invitations, JWT account switching, and the viewer read-only guard. Feature-flagged behind `MULTI_MIND_ACCOUNTS_ENABLED` (dark by default).

## [0.7.0] — 2026-05-05

### Added
- **`mind_agents`** — admin-only Agent Command Center tool. Canonical registry of every agent in the workspace fleet (running on a VPS, planned, archived). 13 actions: `list`, `get`, `create`, `update`, `delete`, `heartbeat`, `probe`, `log_activity`, `list_activities`, `import_from_mind`, `seed_known`, `set_status`, `set_current_job`. Backed by `/admin/agents` on the MIND backend; UI surface at `m-i-n-d.ai/agents`. Solves the recurring "every Claude Code session re-discovers my agents from scratch" failure.
- Typed agent client methods on `MindClient` (`listAgents`, `getAgent`, `createAgent`, `updateAgent`, `deleteAgent`, `agentHeartbeat`, `agentProbe`, `listAgentActivities`, `logAgentActivity`, `seedKnownAgents`, `importAgentsFromMind`).
- `AgentRecord`, `AgentActivity`, `AgentStats`, `AgentCreatePayload`, `AgentUpdatePayload`, `AgentAuthority` exported types.

### Changed
- README header counts updated: 16 tools, 106 actions (was 15 / 91 — the older count was already inconsistent with the table).
- Tool list comment in `src/server.ts` updated to enumerate 16 tools.

### Backend pairing
This release is paired with the MINDapp backend changes shipped in `theastraway/MINDapp` PRs #72, #73, #74, #75 — the `/admin/agents/*` REST surface, host preset normalization to canonical DigitalOcean droplet names, and the live `/agents` admin UI.

## [0.6.0] — earlier

Front Layer Architecture release: 16 typed-document templates, 4 new template management tools (`mind_list_templates`, `mind_get_template`, `mind_save_typed`, `mind_bootstrap_templates`), expanded API key permission scopes.

## [0.5.x] — earlier

MCP Server Expansion: 7 → 15 tools across multiple `0.5.x` releases. Adds `mind_sense`, `mind_research`, `mind_train`, `mind_social`, `mind_profile`, `mind_insights`, `mind_automate`, `mind_notify`, `mind_admin`.
