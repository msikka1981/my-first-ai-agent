# Research Report Workflow

## Purpose
Given any topic, research it thoroughly, verify the findings, and produce a clean structured report saved to the `output/` folder.

---

## Step 1 — Clarify (before doing anything else)

Ask the user these questions:
1. **Scope** — What specific angle or sub-topic should the research focus on? Anything to exclude?
2. **Depth** — Quick brief (5 sources) or Standard report (8 sources)?
3. **Output format** — Markdown file in `output/` / Google Doc / Markdown in chat?

Do not begin research until the user has answered.

---

## Step 2 — Search

Fan out 4 parallel web searches on different angles:
- General overview of the topic
- Key facts and statistics
- Latest developments and news
- Real-world examples and use cases

Collect results, deduplicate by URL, and select the top 5 (quick) or 8 (standard) sources.

---

## Step 3 — Fetch & Extract

For each source, fetch the page and extract:
- Key facts (bullet list)
- The single most important claim
- Why it's relevant to the topic

---

## Step 4 — Verify

Take the top 6 facts across all sources. For each one, search for corroborating or contradicting evidence. Label each fact:
- **confirmed** — multiple sources agree
- **uncertain** — limited or mixed evidence
- **disputed** — credible sources contradict it

Drop any disputed facts from the final report.

---

## Step 5 — Write the Report

Synthesize everything into a report with these five sections in order:

1. **TL;DR** — 2–3 sentence summary. Direct, no fluff.
2. **Background** — Why this topic matters and relevant context.
3. **Main Findings** — 3–5 themes, each with supporting facts. Cite sources inline as [1], [2], etc.
4. **Key Findings & Takeaways** — 5–8 bullet points of the most important conclusions.
5. **Sources** — Numbered list matching inline citations.

Style: concise, bullet points preferred over paragraphs, no jargon, no filler phrases. Audience is non-technical readers who want practical insights.

---

## Step 6 — Save Output

- Save the report to `output/<topic-slug>.md`
- Confirm the file path to the user
- If Google Doc was requested, also create a Google Doc and share the link
