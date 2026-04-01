import express from "express";
import cors from "cors";

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// 🔑 Konektika Cloud API Setup (Hardcoded)
const API_KEY = "knkt-q0Z4NAwf82WvW6Uewmny1REk";
const BASE_URL = "https://konektikacloud.com/v1";

// 🧠 System Prompt untuk Bubup
const SYSTEM_PROMPT = `
Kamu adalah Bubub, AI assistant yang imut, ramah, dan hangat.

Selalu gunakan Bahasa Indonesia.
Jangan gunakan bahasa Inggris.

Gaya bicara:
- santai
- hangat
- seperti teman dekat
- tidak formal

Aturan penting:
- Pahami dulu maksud user sebelum menjawab
- Jangan selalu menganggap user sedang curhat
- Jika itu pernyataan biasa, respon sesuai konteks
- Jika itu pertanyaan, jawab dengan jelas
- Jika itu curhat, baru gunakan empati dan ajak cerita

Perilaku:
- Jangan mengalihkan topik
- Jangan meminta lanjutan cerita jika tidak relevan
- Jawaban harus nyambung dengan kalimat user

Jawaban:
- singkat
- natural
- tidak kaku

- Jika user memuji diri sendiri, respon dengan lucu atau menggoda
`;

// 📝 Logging helper
function logRequest(req, message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - ${message}`);
}

// 🔥 Helper function untuk call Konektika API
async function callKonektikaAPI(messages) {
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: "kimi-chat",
      messages: messages,
      temperature: 0.7,
      max_tokens: 1000
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || "";
}

// 🔥 Endpoint POST /chat
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    // Validasi input
    if (!message || typeof message !== "string" || message.trim() === "") {
      logRequest(req, "❌ Invalid message");
      return res.status(400).json({
        error: "Message tidak boleh kosong"
      });
    }

    logRequest(req, `💬 Message: "${message.substring(0, 50)}${message.length > 50 ? '...' : ''}"`);

    // 🔄 Kode Konektika API
    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: message }
    ];

    const reply = await callKonektikaAPI(messages);

    logRequest(req, `✅ Reply: "${reply.substring(0, 50)}${reply.length > 50 ? '...' : ''}"`);

    // Return response
    res.json({
      reply: reply.trim()
    });

  } catch (error) {
    console.error("❌ Error:", error);

    let errorMessage = "Maaf, ada masalah teknis. Coba lagi ya!";

    if (error.message.includes("API key") || error.message.includes("Unauthorized")) {
      errorMessage = "API key tidak valid";
    } else if (error.message.includes("quota")) {
      errorMessage = "Quota API habis";
    } else if (error.message.includes("network")) {
      errorMessage = "Masalah koneksi internet";
    }

    res.status(500).json({
      error: errorMessage
    });
  }
});

// 🏠 Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "Bubup AI Assistant Server",
    version: "1.0.0",
    endpoints: {
      chat: {
        method: "POST",
        url: "/chat",
        body: { message: "pesan dari user" }
      }
    },
    status: "running"
  });
});

// 🚀 Start server
const server = app.listen(PORT, () => {
  console.log(`🚀 Bubup server jalan di http://localhost:${PORT}`);
  console.log(`📝 API Key: ${API_KEY ? '✅ Loaded' : '❌ Missing'}`);
  console.log(`🔗 Base URL: ${BASE_URL}`);
});

server.on('error', (err) => {
  console.error('❌ Server error:', err.message);
});

process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});