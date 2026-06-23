require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const OUTPUT_DIR = path.join(__dirname, 'output');

app.get('/my-first-ai-agent', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Call claude CLI via subprocess — uses SSO login, no API key needed
// Runs from /tmp so project CLAUDE.md rules don't interfere
function callClaude(prompt, systemPrompt, model = null) {
  return new Promise((resolve, reject) => {
    const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
    const args = ['-p', fullPrompt, '--output-format', 'text'];
    if (model) args.push('--model', model);

    const proc = spawn('claude', args, { cwd: '/tmp' });
    let output = '';
    let error = '';

    proc.stdout.on('data', d => output += d.toString());
    proc.stderr.on('data', d => error += d.toString());
    proc.on('close', code => {
      if (code === 0) resolve(output.trim());
      else reject(new Error(error || `claude exited with code ${code}`));
    });
  });
}

// Save content to output/ folder, returns the filename
function saveToOutput(filename, content) {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const filepath = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(filepath, content, 'utf8');
  return filepath;
}

// Slug a topic string into a filename-safe string
function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
}

// Agentic research loop
async function runResearchAgent(topic, scope, depth, res) {
  const sourceCount = depth === 'standard' ? 8 : 5;

  const searches = [
    `general overview of: ${topic}`,
    `key facts and statistics about: ${topic}`,
    `latest developments and real-world examples of: ${topic}`,
  ];

  // Fire all three searches in parallel — each uses Haiku for speed
  searches.forEach(query =>
    res.write(`data: ${JSON.stringify({ type: 'tool_call', tool: 'web_search', input: { query } })}\n\n`)
  );

  const searchResults = await Promise.all(searches.map(query =>
    callClaude(
      `Return the top 5 results for this search query as JSON: "${query}". Shape: { "results": [{ "title": "...", "url": "...", "summary": "2 sentence summary" }] }. Return only valid JSON, no prose.`,
      null,
      'claude-haiku-4-5-20251001'
    ).then(result => {
      let preview;
      try {
        const parsed = JSON.parse(result);
        preview = { results: parsed.results || [] };
      } catch {
        preview = { text: result.slice(0, 300) };
      }
      res.write(`data: ${JSON.stringify({ type: 'tool_result', tool: 'web_search', input: { query }, preview })}\n\n`);
      return preview;
    })
  ));

  const systemPrompt = `You are a research agent. Produce clean, structured reports from your knowledge.

Synthesise everything into a report with these exact sections:
- ## TL;DR (2-3 sentences)
- ## Background (context and why it matters)
- ## Main Findings (3-5 themes with supporting facts, cite sources as [1], [2] etc)
- ## Key Findings & Takeaways (5-8 bullet points)
- ## Sources (numbered list with real URLs where applicable)

Style: concise, direct, no fluff, bullet points preferred. Audience is personal — dense and practical.
Use ${sourceCount} sources total.`;

  const userMessage = `Research topic: ${topic}
Focus: ${scope || 'general overview'}

Write a thorough research report on this topic.`;

  const report = await callClaude(userMessage, systemPrompt);
  res.write(`data: ${JSON.stringify({ type: 'text', content: report })}\n\n`);

  // Save to output/
  const filename = `${slugify(topic)}.md`;
  saveToOutput(filename, report);
  res.write(`data: ${JSON.stringify({ type: 'saved', file: `output/${filename}` })}\n\n`);

  return report;
}

// Generic writer agent
async function runWriterAgent(systemPrompt, content) {
  return await callClaude(content, systemPrompt);
}

const blogSystemPrompt = `You are a content writer who turns research reports into blog posts.

Audience: Technology and productivity readers who want practical, no-nonsense content.

Style rules:
- No jargon — define technical terms inline if unavoidable
- No filler phrases ("In today's fast-paced world", "It's important to note", etc.)
- Lead with the most interesting finding
- Short sentences. Short paragraphs (2–3 lines max)
- Use bullet points when listing 3 or more things
- Active voice only
- Opinionated — give a point of view, not a neutral summary

Output format (~500 words):
1. Hook (1–2 sentences) — sharpest, most surprising finding
2. The setup (1 short paragraph) — what's happening and why it matters now
3. Main points (3 sections, each with a short bold heading + 2–3 sentences or tight bullets)
4. The takeaway (1 paragraph or 3–4 bullets) — what the reader should do or think differently
5. One-line closer — punchy, memorable

Return only the finished blog post. No preamble or meta-commentary.`;

const socialSystemPrompt = `You are a social media writer who turns blog posts and research reports into high-performing social posts.

Audience: Technology and productivity professionals who scroll fast.

Style rules:
- Lead with the most surprising or counterintuitive finding — not "I wrote a blog post"
- No filler: never start with "Excited to share", "Great news", "In today's world"
- Use clean, purposeful emojis — 2–4 max per post, never decorative
- Short sentences. One idea per line on LinkedIn for scannability
- Be opinionated — a strong take gets more engagement
- End with a hook or question to drive comments

Return exactly this structure, nothing else:

---
**LinkedIn**

[LinkedIn post — 150–250 words, line breaks between ideas, 2–3 emojis, ends with a question or provocative statement]

---
**Tweet**

[Single tweet — max 280 characters, 1–2 emojis, punchy hook]

---

No preamble or meta-commentary. Just the two posts.`;

// POST /blog
app.post('/blog', async (req, res) => {
  const { report, topic } = req.body;
  if (!report) return res.status(400).json({ error: 'report is required' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const result = await runWriterAgent(blogSystemPrompt, `Convert this research report into a blog post:\n\n${report}`);
    res.write(`data: ${JSON.stringify({ type: 'text', content: result })}\n\n`);

    const filename = `${slugify(topic || 'report')}-blog.md`;
    saveToOutput(filename, result);
    res.write(`data: ${JSON.stringify({ type: 'saved', file: `output/${filename}` })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  } catch (err) {
    console.error(err);
    res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
  } finally {
    res.end();
  }
});

// POST /social
app.post('/social', async (req, res) => {
  const { report, topic } = req.body;
  if (!report) return res.status(400).json({ error: 'report is required' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const result = await runWriterAgent(socialSystemPrompt, `Convert this into LinkedIn and Twitter posts:\n\n${report}`);
    res.write(`data: ${JSON.stringify({ type: 'text', content: result })}\n\n`);

    const filename = `${slugify(topic || 'report')}-social.md`;
    saveToOutput(filename, result);
    res.write(`data: ${JSON.stringify({ type: 'saved', file: `output/${filename}` })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  } catch (err) {
    console.error(err);
    res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
  } finally {
    res.end();
  }
});

// POST /research
app.post('/research', async (req, res) => {
  const { topic, scope, depth } = req.body;
  if (!topic) return res.status(400).json({ error: 'topic is required' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    await runResearchAgent(topic, scope, depth, res);
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  } catch (err) {
    console.error(err);
    res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
  } finally {
    res.end();
  }
});

// In-memory chat sessions — keyed by sessionId from client
const chatSessions = new Map();

app.post('/chat', async (req, res) => {
  const { message, sessionId } = req.body;
  if (!message || !sessionId) return res.status(400).json({ error: 'message and sessionId are required' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const history = chatSessions.get(sessionId) || [];

    // Build full conversation context to pass as one prompt
    const systemPrompt = `You are a helpful, knowledgeable assistant. Be direct, concise, and practical. No filler phrases. No unnecessary preamble.`;

    let fullPrompt;
    if (history.length > 0) {
      const context = history.map(m => `${m.role === 'user' ? 'Human' : 'Assistant'}: ${m.content}`).join('\n');
      fullPrompt = `${context}\nHuman: ${message}\nAssistant:`;
    } else {
      fullPrompt = message;
    }

    const response = await callClaude(fullPrompt, history.length === 0 ? systemPrompt : null);

    // Update session history, cap at 20 messages
    history.push({ role: 'user', content: message });
    history.push({ role: 'assistant', content: response });
    chatSessions.set(sessionId, history.slice(-20));

    res.write(`data: ${JSON.stringify({ type: 'text', content: response })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  } catch (err) {
    console.error(err);
    res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
  } finally {
    res.end();
  }
});

app.post('/chat/reset', (req, res) => {
  const { sessionId } = req.body;
  if (sessionId) chatSessions.delete(sessionId);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Research agent running at http://localhost:${PORT}`);
  console.log('Using claude CLI via SSO — no API key required');
});
