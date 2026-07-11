require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const JWT_SECRET = process.env.JWT_SECRET;

const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name ||!email ||!password) return res.status(400).json({ error: 'All fields required' });

  const { data: user, error } = await supabase.auth.signUp({ email, password });
  if (error) return res.status(400).json({ error: error.message });

  await supabase.from('profiles').insert([{ id: user.user.id, name, email }]);

  const token = jwt.sign({ id: user.user.id, email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.user.id, name, email } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return res.status(400).json({ error: error.message });

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
  const token = jwt.sign({ id: data.user.id, email }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: profile });
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  const { data } = await supabase.from('profiles').select('*').eq('id', req.user.id).single();
  if (!data) return res.status(404).json({ error: 'User not found' });
  res.json({ user: data });
});

async function analyzeWithGemini(text, senderName, subject) {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
You are an expert Customer Support AI for "Feedback Detector".
Analyze the following customer feedback and return ONLY a valid JSON object.

Feedback:
Sender: ${senderName}
Subject: ${subject}
Message: "${text}"

Return JSON with this exact structure:
{
  "sentiment": "Positive" | "Negative" | "Neutral",
  "urgency": "High" | "Medium" | "Low",
  "confidence": number between 0 and 100,
  "indicators": ["list", "of", "key", "phrases"],
  "suggestedAction": "1 sentence professional action",
  "shortReply": "A 2-3 line professional reply email",
  "detailedReply": "A 5-6 line detailed professional reply email"
}
`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  const jsonString = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
  return JSON.parse(jsonString);
}

app.post('/api/sentiment/full', authMiddleware, async (req, res) => {
  try {
    const { text, senderName, subject } = req.body;
    if (!text) return res.status(400).json({ error: 'Feedback text is required' });

    const analysis = await analyzeWithGemini(text, senderName, subject);

    const { error: dbError } = await supabase.from('analyses').insert([{
      user_id: req.user.id,
      sender_name: senderName,
      subject: subject,
      input_text: text,
      sentiment: analysis.sentiment,
      urgency: analysis.urgency,
      confidence: analysis.confidence,
      indicators: analysis.indicators,
      suggested_action: analysis.suggestedAction,
      short_reply: analysis.shortReply,
      detailed_reply: analysis.detailedReply
    }]);

    if (dbError) throw dbError;
    res.json(analysis);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI Analysis failed: ' + err.message });
  }
});

app.get('/api/sentiment/history', authMiddleware, async (req, res) => {
  const { data, error } = await supabase
.from('analyses')
.select('*')
.eq('user_id', req.user.id)
.order('created_at', { ascending: false })
.limit(50);

  if (error) return res.status(400).json({ error: error.message });

  const formatted = data.map(item => ({
    id: item.id,
    sender: item.sender_name,
    subject: item.subject,
    body: item.input_text,
    sentiment: item.sentiment,
    urgency: item.urgency,
    confidence: item.confidence,
    indicators: item.indicators,
    suggestedAction: item.suggested_action,
    shortReply: item.short_reply,
    detailedReply: item.detailed_reply,
    createdAt: item.created_at
  }));

  res.json(formatted);
});

app.get('/', (req, res) => res.json({ status: "Feedback Detector API Running" }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));