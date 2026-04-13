/*
══════════════════════════════════════════════════════════════
PLANTDOC AI — PHASE 3: BACKEND + ANTHROPIC CHATBOT
File: server.js

Stack: Node.js + Express
Connects:
  → POST /api/chat    → Anthropic Claude API (chatbot)
  → POST /api/analyze → Anthropic Claude Vision (leaf analysis)

SETUP:
  1. npm init -y
  2. npm install express cors @anthropic-ai/sdk dotenv multer
  3. Create a .env file with: ANTHROPIC_API_KEY=your_key_here
  4. node server.js
  5. Open http://localhost:3000
══════════════════════════════════════════════════════════════
*/

require('dotenv').config();
const express   = require('express');
const cors      = require('cors');
const multer    = require('multer');
const Anthropic = require('@anthropic-ai/sdk');
const path      = require('path');
const fs        = require('fs');

const app    = express();
const port   = process.env.PORT || 3000;
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Middleware ──
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));  // serve frontend

// ── File upload config (stores in memory as buffer) ──
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files allowed'), false);
  }
});

// ────────────────────────────────────────────────────────────
//  ROUTE 1: POST /api/analyze
//  Accepts: multipart image upload
//  Returns: { disease, confidence, description, treatments }
// ────────────────────────────────────────────────────────────
app.post('/api/analyze', upload.single('leaf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Convert image buffer to base64
    const imageBase64  = req.file.buffer.toString('base64');
    const imageMimeType = req.file.mimetype; // e.g. "image/jpeg"

    // Send image to Claude Vision
    const response = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: imageMimeType,
                data: imageBase64,
              }
            },
            {
              type: 'text',
              text: `You are an expert plant pathologist AI. Analyze this leaf image and respond ONLY in valid JSON with this exact structure:
{
  "disease": "disease name or Healthy",
  "type": "danger | warning | success",
  "confidence": 85,
  "description": "1–2 sentence explanation of what you see",
  "treatments": ["step 1", "step 2", "step 3", "step 4"]
}
Rules:
- type is "danger" for serious disease, "warning" for mild/early, "success" if healthy
- confidence is a number 0–100
- treatments is an array of 3–5 actionable steps
- If not a plant leaf, return { "error": "Not a plant leaf image" }
Do not include any text outside the JSON.`
            }
          ]
        }
      ]
    });

    // Parse Claude's JSON response
    const raw  = response.content[0].text.trim();
    const data = JSON.parse(raw);

    if (data.error) {
      return res.status(400).json({ error: data.error });
    }

    res.json(data);

  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: 'Analysis failed: ' + err.message });
  }
});

// ────────────────────────────────────────────────────────────
//  ROUTE 2: POST /api/chat
//  Body: { message: string, context?: string, history?: [] }
//  Returns: { reply: string }
// ────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  try {
    const { message, context, history = [] } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'No message provided' });
    }

    // Build system prompt — inject disease context if available
    const systemPrompt = `You are PlantDoc AI, a friendly and expert plant pathologist assistant. 
You help users understand plant diseases, prevention, treatment, and general plant care.
${context ? `\nThe user has just had a leaf analyzed. Result: ${context}` : ''}
Keep answers practical, concise (2–4 sentences), and encouraging.
Never suggest dangerous chemicals without safety warnings.
If unsure, recommend consulting a local agricultural extension service.`;

    // Build conversation history for multi-turn memory
    const messages = [
      ...history.map(h => ({ role: h.role, content: h.content })),
      { role: 'user', content: message }
    ];

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: systemPrompt,
      messages: messages
    });

    res.json({ reply: response.content[0].text });

  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'Chat failed: ' + err.message });
  }
});

// ────────────────────────────────────────────────────────────
//  ROUTE 3: POST /api/chat/stream  (streaming version)
//  Same as /api/chat but streams tokens as SSE
// ────────────────────────────────────────────────────────────
app.post('/api/chat/stream', async (req, res) => {
  const { message, context, history = [] } = req.body;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const systemPrompt = `You are PlantDoc AI, a friendly plant pathologist assistant.
${context ? `Leaf analysis context: ${context}` : ''}
Keep answers concise and practical.`;

  const messages = [
    ...history.map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: message }
  ];

  try {
    const stream = await client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: systemPrompt,
      messages
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ token: event.delta.text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();

  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    res.end();
  }
});

// ── Health check ──
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', model: 'claude-sonnet-4-6' });
});

// ── Start server ──
app.listen(port, () => {
  console.log(`\n✅ PlantDoc AI server running at http://localhost:${port}`);
  console.log(`   /api/analyze → leaf disease detection (Claude Vision)`);
  console.log(`   /api/chat    → plant assistant (Claude Chat)\n`);
});
