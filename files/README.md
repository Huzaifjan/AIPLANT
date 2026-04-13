# PlantDoc AI — Complete Build Guide

A full-stack AI web app for plant disease detection using Claude Vision + chatbot.

---

## Project Structure

```
plantdoc-ai/
├── phase1-frontend/     ← Pure HTML/CSS/JS app (no server needed)
│   └── index.html
├── phase2-ai-model/     ← TensorFlow.js in-browser model
│   └── index.html
├── phase3-backend/      ← Node.js + Express + Anthropic API
│   ├── server.js
│   └── package.json
└── phase4-integrated/   ← Final complete app (frontend + backend)
    └── index.html       ← Put this in phase3-backend/public/
```

---

## Phase 1 — Run the Frontend (No server needed)

Just open `phase1-frontend/index.html` in your browser. Done!
- Upload any leaf image
- See mock disease detection (simulated AI)
- Chat with mock plant assistant

---

## Phase 2 — Add Real AI Model (Browser-based)

### Step 1: Get the PlantVillage dataset
- Go to: https://www.kaggle.com/datasets/emmarex/plantdisease
- Download and unzip

### Step 2: Train a model on Teachable Machine
1. Open https://teachablemachine.withgoogle.com/train/image
2. Create these 4 classes:
   - `Early Blight` → upload 80+ blight leaf images
   - `Powdery Mildew` → upload 80+ mildew images
   - `Leaf Spot` → upload 80+ leaf spot images
   - `Healthy` → upload 80+ healthy leaf images
3. Click **Train Model** (takes ~5 minutes)
4. Click **Export Model** → choose **TensorFlow.js**
5. Click **Upload my model** → copy the shareable URL

### Step 3: Plug in the URL
Open `phase2-ai-model/index.html` and replace:
```js
const MODEL_URL = "YOUR_MODEL_URL_HERE/";
```
With your URL, e.g.:
```js
const MODEL_URL = "https://teachablemachine.withgoogle.com/models/ABC123/";
```

---

## Phase 3 — Real Chatbot with Anthropic API

### Step 1: Get your Anthropic API key
1. Go to https://console.anthropic.com
2. Sign up → Dashboard → API Keys → Create Key
3. Copy the key (starts with `sk-ant-...`)

### Step 2: Install Node.js
- Download from https://nodejs.org (choose LTS version)

### Step 3: Set up the project
```bash
# Navigate to the backend folder
cd phase3-backend

# Install dependencies
npm install

# Create a .env file
echo "ANTHROPIC_API_KEY=your_key_here" > .env
```

### Step 4: Run the server
```bash
node server.js
# OR for auto-restart on changes:
npm run dev
```

Visit http://localhost:3000 — you should see: ✅ PlantDoc AI server running

---

## Phase 4 — Integrated Full App

### Step 1: Copy frontend into backend
```bash
# Create public folder inside phase3-backend
mkdir phase3-backend/public

# Copy the integrated frontend
cp phase4-integrated/index.html phase3-backend/public/index.html
```

### Step 2: Run the server
```bash
cd phase3-backend
node server.js
```

Open http://localhost:3000 — full app is live!

---

## Phase 5 — Deploy to the Internet (Free)

### Option A: Vercel (Recommended, easiest)

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Create `vercel.json` in your project root:
```json
{
  "version": 2,
  "builds": [{ "src": "server.js", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "server.js" }]
}
```

3. Deploy:
```bash
cd phase3-backend
vercel
# Follow prompts to log in and deploy
```

4. Add your API key as an environment variable in Vercel dashboard:
   - Project Settings → Environment Variables
   - Name: `ANTHROPIC_API_KEY`
   - Value: your key

### Option B: Railway.app

1. Go to https://railway.app
2. New Project → Deploy from GitHub
3. Add variable: `ANTHROPIC_API_KEY = your_key`
4. Railway auto-detects Node.js and deploys

---

## API Reference

### POST /api/analyze
Upload a leaf image for disease detection.

**Request:** `multipart/form-data` with field `leaf` (image file)

**Response:**
```json
{
  "disease": "Early Blight",
  "type": "danger",
  "confidence": 91,
  "description": "Dark circular spots with concentric rings on lower leaves.",
  "treatments": ["Remove infected leaves", "Apply copper fungicide", "..."]
}
```

### POST /api/chat
Chat with the plant assistant.

**Request:**
```json
{
  "message": "How do I treat powdery mildew?",
  "context": "Early Blight detected at 91% confidence",
  "history": [
    { "role": "user", "content": "previous message" },
    { "role": "assistant", "content": "previous reply" }
  ]
}
```

**Response:**
```json
{
  "reply": "Powdery mildew can be treated with neem oil..."
}
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot find module '@anthropic-ai/sdk'` | Run `npm install` in phase3-backend/ |
| `ANTHROPIC_API_KEY is not set` | Check your .env file exists and has the key |
| Chat returns "server offline" | Make sure `node server.js` is running |
| Image upload fails | Check file is JPG/PNG and under 10MB |
| Teachable Machine model error | Make sure MODEL_URL ends with `/` |

---

## Technologies Used

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| AI Vision | Anthropic Claude (claude-opus-4-5) |
| AI Chat | Anthropic Claude (claude-sonnet-4-6) |
| In-browser ML | TensorFlow.js + Teachable Machine |
| Backend | Node.js + Express |
| Deploy | Vercel or Railway |
