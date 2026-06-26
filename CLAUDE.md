# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# About This Project

AI agent workspace for research, content creation, and productivity workflows. The owner creates content about technology and productivity for a no-nonsense, practical audience.

# Commands

```bash
npm start          # start the Express server on port 3000
node server.js     # same as above
```

No build step, no test suite. The app is live at `http://localhost:3000` and `http://localhost:3000/my-first-ai-agent`.

# Architecture

**`server.js`** — Express server with five endpoints:
- `POST /research` — runs a 3-search agentic loop then synthesises a report, streams SSE events
- `POST /blog` — converts a report into a blog post, streams SSE
- `POST /social` — converts a report into LinkedIn + tweet, streams SSE
- `POST /chat` — multi-turn chat with in-memory session history (keyed by `sessionId`)
- `POST /chat/reset` — clears a session

All Claude calls go through `callClaude(prompt, systemPrompt)` which spawns `claude -p "..."` as a subprocess running from `/tmp`. This uses the user's existing Claude Code SSO login — **no Anthropic API key is needed or used**. The subprocess runs from `/tmp` specifically to prevent the project's `CLAUDE.md` rules from being picked up by the spawned process.

**`public/index.html`** — Single-page app. Two-column layout: sticky activity sidebar (left) + main content (right). Uses SSE to stream agent activity into the sidebar in real time. Sections: research form → action buttons (blog/social) → secondary output → chat window. Uses `marked.js` (CDN) for markdown rendering.

**SSE event types** the frontend handles: `tool_call`, `tool_result`, `text`, `saved`, `done`, `error`.

**Auto-save**: after each endpoint completes, the result is written to `output/<slug>.md`, `output/<slug>-blog.md`, or `output/<slug>-social.md`. The `saved` SSE event carries the file path.

**Subagents** live in `~/.claude/agents/`:
- `content-writer.md` — converts research reports to ~500-word blog posts
- `social-posts.md` — converts reports/posts to LinkedIn + single tweet

These are invoked from the CLI workflow, not from the web app (the web app embeds the same prompts directly in `server.js`).

# Workflow Rules

- Always ask clarifying questions before starting a complex task.
- Before researching any topic, always read `workflows/research-report.md` and follow it exactly.
- To write a blog post from a research report, invoke the content-writer subagent and pass it the full report content.
- To write social posts (LinkedIn + tweet) from a blog post or research report, invoke the social-posts subagent and pass it the full content.
- After completing all three tasks (research report + blog post + social posts), send a Gmail notification to mani.sikka@gmail.com summarising what was produced and listing the output file paths.
- Show plans and steps before executing.
- Keep reports and summaries concise — bullet points over paragraphs.
- Save all output files to the `output/` folder.
- Cite sources when researching.

# Project Structure

```
workflows/   plain English workflow recipes the agent follows
output/      generated deliverables (gitignored)
resources/   reference docs and templates
public/      frontend (single index.html)
server.js    Express backend
```
