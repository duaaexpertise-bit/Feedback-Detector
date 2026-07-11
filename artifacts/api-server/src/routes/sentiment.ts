import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { db, analyses } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { optionalAuth, AuthenticatedRequest } from "../middlewares/auth";
import { validateBody, analyzeSchema, replySchema, fullAnalysisSchema } from "../middlewares/validation";

const router = Router();
router.use(optionalAuth);

const client = new GoogleGenerativeAI(process.env["GEMINI_API_KEY"] || "");
const model = client.getGenerativeModel({ model: "gemini-2.0-flash" });

function handleGeminiError(err: unknown): never {
  if (err instanceof Error) {
    if (err.message.includes('API key')) {
      throw new Error('Invalid or missing Gemini API key');
    }
    if (err.message.includes('quota') || err.message.includes('rate limit')) {
      throw new Error('Rate limit exceeded. Please try again later.');
    }
    if (err.message.includes('network') || err.message.includes('fetch')) {
      throw new Error('Network error. Please check your connection.');
    }
  }
  throw new Error('AI service temporarily unavailable');
}

router.get("/history", async (req, res) => {
  const userId = (req as AuthenticatedRequest).userId;
  try {
    const query = db.select().from(analyses);
    const history = userId
      ? await query.where(eq(analyses.userId, userId)).orderBy(desc(analyses.createdAt)).limit(10)
      : await query.orderBy(desc(analyses.createdAt)).limit(10);

    res.json(history);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch history");
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

router.post("/analyze", validateBody(analyzeSchema), async (req, res) => {
  const { text, senderName, subject } = req.body as {
    text: string;
    senderName?: string;
    subject?: string;
  };

  try {
    const prompt = `Analyze the sentiment of this client email and respond with JSON only.

From: ${senderName || "Unknown"}
Subject: ${subject || "No subject"}
Body: ${text}

Respond with exactly this JSON structure:
{
  "sentiment": "positive" | "neutral" | "negative",
  "confidence": number (0-100),
  "indicators": ["string", "string", "string", "string"]
}

Rules:
- sentiment: positive = happy/approving/thankful, negative = angry/complaining/threatening, neutral = informational/questions
- confidence: how confident you are (70-99)
- indicators: 4 specific phrases or patterns that explain why you chose that sentiment`;

    const response = await model.generateContent(prompt);
    const content = response.response.text();
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned) as unknown;

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !["positive", "neutral", "negative"].includes(((parsed as unknown) as { sentiment?: unknown }).sentiment as string) ||
      typeof (((parsed as unknown) as { confidence?: unknown }).confidence as unknown) !== "number" ||
      !Array.isArray(((parsed as unknown) as { indicators?: unknown }).indicators) ||
      (((parsed as unknown) as { indicators?: unknown[] }).indicators ?? []).some((item: unknown) => typeof item !== "string")
    ) {
      throw new Error("Invalid AI response format");
    }

    res.json({
      sentiment: (((parsed as unknown) as { sentiment: string }).sentiment as string),
      confidence: (((parsed as unknown) as { confidence: number }).confidence as number),
      indicators: (((parsed as unknown) as { indicators: string[] }).indicators as string[]),
    });
  } catch (err) {
    req.log.error({ err }, "Sentiment analysis failed");
    try {
      handleGeminiError(err);
    } catch (handledErr) {
      res.status(500).json({ error: handledErr instanceof Error ? handledErr.message : "Analysis failed" });
      return;
    }
    res.status(500).json({ error: "Analysis failed" });
  }
});

router.post("/reply", validateBody(replySchema), async (req, res) => {
  const { emailBody, emailSubject, senderName, sentiment, tone, length } = req.body as {
    emailBody: string;
    emailSubject?: string;
    senderName?: string;
    sentiment?: string;
    tone?: string;
    length?: string;
  };

  try {
    const toneDescriptions: Record<string, string> = {
      professional: "formal, business-appropriate, and polished",
      friendly: "warm, approachable, and conversational",
      apologetic: "empathetic, understanding, and sincerely apologetic",
      sales: "persuasive, opportunity-focused, and enthusiastic",
      confident: "direct, authoritative, and solution-oriented",
    };

    const isShort = (length ?? "short") === "short";

    const prompt = isShort
      ? `Write a SHORT email reply. STRICT RULE: Maximum 2-3 sentences only. Do NOT write paragraphs. Do NOT include a long greeting paragraph. Be direct and concise.

Tone: ${toneDescriptions[tone ?? "professional"] ?? "professional"}
Original email from ${senderName}: "${emailSubject}" — ${emailBody.slice(0, 300)}
Email sentiment: ${sentiment}

Output: 2-3 sentences maximum. Start with a brief greeting on the same line as the first sentence. End with a one-line sign-off.`
      : `Write a DETAILED email reply with 3 complete paragraphs.

Tone: ${toneDescriptions[tone ?? "professional"] ?? "professional"}
Original email from ${senderName}: "${emailSubject}"
Body: ${emailBody}
Email sentiment: ${sentiment}

Structure:
- Paragraph 1: Personalized greeting + acknowledge the email content specifically
- Paragraph 2: Address the main points in detail with context and explanation
- Paragraph 3: Next steps, offer further help, and a professional closing

Write a thorough, context-aware response. Include proper greeting (Dear/Hi ${senderName?.split(" ")[0] ?? "there"},) and sign-off. Do NOT write a short reply.`;

    const response = await model.generateContent(prompt);
    const reply = response.response.text();
    res.json({ reply });
  } catch (err) {
    req.log.error({ err }, "Reply generation failed");
    try {
      handleGeminiError(err);
    } catch (handledErr) {
      res.status(500).json({ error: handledErr instanceof Error ? handledErr.message : "Reply generation failed" });
      return;
    }
    res.status(500).json({ error: "Reply generation failed" });
  }
});

router.post("/full", validateBody(fullAnalysisSchema), async (req, res) => {
  const { text, senderName, subject } = req.body as {
    text: string;
    senderName?: string;
    subject?: string;
  };

  const firstName = (senderName ?? "").split(" ")[0] || "there";

  try {
    const analysisPromise = model.generateContent(
      `Analyze this client message and return JSON only. No markdown.

${subject ? `Subject: ${subject}` : ""}
${senderName ? `From: ${senderName}` : ""}
Message: ${text.slice(0, 500)}

Return exactly:
{
  "sentiment": "positive"|"neutral"|"negative",
  "confidence": number 70-99,
  "urgency": "low"|"medium"|"high",
  "indicators": ["phrase1","phrase2","phrase3","phrase4"],
  "suggestedAction": "one actionable sentence under 15 words"
}

Rules:
- urgency high = threats/refunds/angry, medium = complaints/concerns, low = positive/neutral
- indicators: 4 specific quoted phrases or patterns that explain the sentiment
- suggestedAction: concrete next step for the recipient`
    );

    const shortReplyPromise = model.generateContent(
      `Write a SHORT professional email reply. STRICT: 2-3 sentences ONLY. No extra paragraphs.

Message from ${senderName ?? "client"}: "${text.slice(0, 300)}"

Reply directly and professionally. Start with "Hi ${firstName}," on the same line as the first sentence. End with a one-line sign-off.`
    );

    const detailedReplyPromise = model.generateContent(
      `Write a DETAILED professional email reply with exactly 3 paragraphs.

Message from ${senderName ?? "client"}${subject ? ` re: ${subject}` : ""}: "${text.slice(0, 400)}"

Paragraph 1: Greeting ("Dear ${firstName},") + acknowledge the specific content of their message
Paragraph 2: Address the main points in full detail with context and explanation
Paragraph 3: Next steps + offer further help + professional sign-off ("Best regards,")

Write 3 complete paragraphs. Do NOT write a short reply.`
    );

    const [analysisRes, shortRes, detailedRes] = await Promise.all([
      analysisPromise,
      shortReplyPromise,
      detailedReplyPromise,
    ]);

    const analysisRaw = (analysisRes.response.text() ?? "{}").replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const analysis = JSON.parse(analysisRaw) as {
      sentiment: "positive" | "neutral" | "negative";
      confidence: number;
      urgency: "low" | "medium" | "high";
      indicators: string[];
      suggestedAction: string;
    };

    const finalResult = {
      sentiment: analysis.sentiment ?? "neutral",
      confidence: analysis.confidence ?? 75,
      urgency: analysis.urgency ?? "low",
      indicators: analysis.indicators ?? [],
      suggestedAction: analysis.suggestedAction ?? "Review and respond promptly.",
      shortReply: shortRes.response.text().trim() ?? "",
      detailedReply: detailedRes.response.text().trim() ?? "",
    };

    try {
      await db.insert(analyses).values({
        userId: (req as AuthenticatedRequest).userId ?? null,
        subject: subject ?? null,
        body: text,
        sender: senderName ?? null,
        sentiment: finalResult.sentiment,
        confidence: finalResult.confidence,
        urgency: finalResult.urgency,
        indicators: finalResult.indicators,
        suggestedAction: finalResult.suggestedAction,
        shortReply: finalResult.shortReply,
        detailedReply: finalResult.detailedReply,
      });
    } catch (dbErr) {
      req.log.error({ dbErr }, "Failed to save analysis to database");
    }

    res.json(finalResult);
  } catch (err) {
    req.log.error({ err }, "Full analysis failed");
    try {
      handleGeminiError(err);
    } catch (handledErr) {
      res.status(500).json({ error: handledErr instanceof Error ? handledErr.message : "Analysis failed" });
      return;
    }
    res.status(500).json({ error: "Analysis failed" });
  }
});

export default router;
