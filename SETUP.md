# Setup Guide

## Prerequisites

### 1. Install Claude Code
Download and install the Claude Code CLI from https://claude.ai/code.

Log in with your Anthropic account:
```bash
claude login
```

### 2. Install Node.js
Requires Node.js 18 or higher. Download from https://nodejs.org.

### 3. Install dependencies
```bash
npm install
```

---

## Configuration

### 4. Create your `.env` file
Copy the example and fill in your values:
```bash
cp .env.example .env
```

Open `.env` and set:
```
PORT=3000
```

> No Anthropic API key is needed. The app uses your Claude Code SSO login via the `claude` CLI.

---

## Running the app

```bash
npm start
```

The app will be available at:
- http://localhost:3000
- http://localhost:3000/my-first-ai-agent

---

## How it works

The app uses the `claude` CLI as a subprocess for all AI calls — it relies on your Claude Code login, not an API key. Make sure you're logged in (`claude login`) before starting the server.

### Agents
The `.claude/agents/` folder contains two subagents used in the CLI workflow:

- **content-writer** — converts a research report into a ~500-word blog post
- **social-posts** — converts a report or blog post into a LinkedIn post + tweet

These are picked up automatically by Claude Code when you work in this project directory. They are also used when running the full research workflow directly through Claude Code CLI (not the web UI).

### CLI workflow
When running research through Claude Code directly (not the web UI), the full pipeline is:
1. Research report → saved to `output/<topic>.md`
2. Blog post → saved to `output/<topic>-blog.md`
3. Social posts → saved to `output/<topic>-social.md`
4. Gmail notification sent to the configured email address

### Web UI
The web UI (`http://localhost:3000`) runs the same research and writing pipeline but through the browser. Research, blog, and social posts can each be triggered independently via the action buttons.

---

## Project structure

```
.claude/
  agents/
    content-writer.md   blog post writer subagent
    social-posts.md     LinkedIn + tweet writer subagent
  settings.local.json   local Claude Code permissions
public/
  index.html            single-page frontend
workflows/
  research-report.md    research workflow instructions
output/                 generated reports (gitignored)
resources/              reference docs and templates
server.js               Express backend
.env                    local environment variables (not committed)
.env.example            environment variable template
```
