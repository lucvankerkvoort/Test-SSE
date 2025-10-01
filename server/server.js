import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import { randomUUID } from "crypto";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// in-memory session store
const sessions = new Map();

// Step 1: POST prompt → return an id
app.post("/chat", (req, res) => {
  const id = randomUUID();
  const { prompt } = req.body;
  sessions.set(id, prompt);
  res.json({ id });
});

// Step 2: GET /events/:id → stream response
app.get("/events/:id", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const prompt = sessions.get(req.params.id);
  if (!prompt) {
    res.write("event: error\ndata: Session not found\n\n");
    return res.end();
  }

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || "";
      if (delta) {
        res.write(`data: ${delta}\n\n`);
      }
    }
    res.write("event: done\ndata: end\n\n");
    res.end();
  } catch (err) {
    console.error("Streaming error:", err);
    res.write("event: error\ndata: Streaming failed\n\n");
    res.end();
  }
});

app.listen(4000, () =>
  console.log("🚀 Hybrid SSE server running at http://localhost:4000")
);