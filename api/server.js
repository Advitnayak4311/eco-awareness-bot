import express from "express";
import fetch from "node-fetch";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const API_KEY = "AIzaSyBY7cihwevapMIywqwgUN5KvXmPQTZw-7Q";
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

// 🌱 Keywords for eco topics
const ECO_KEYWORDS = [
  "recycle", "recycling", "waste", "pollution", "climate", "sustain", "eco",
  "environment", "green", "plastic", "compost", "energy", "carbon", "renewable",
  "clean", "water", "soil", "air", "trees", "biodiversity", "nature", "planet",
  "earth", "forest", "global warming", "tyre", "rubber", "decompose",
  "save earth", "save planet", "clean environment", "cleanliness"
];

const GREETINGS = ["hi", "hello", "hey", "namaste", "hii", "yo", "hola"];
const FOLLOW_UPS = [
  "yes", "no", "ok", "okay", "continue", "more", "info", "explain", "tell",
  "share", "next", "go on", "now", "please", "show", "teach", "how", "elaborate"
];

let lastTopic = "";
let topicMemoryCount = 0;

app.post("/chat", async (req, res) => {
  try {
    const userMessage = req.body.message?.trim().toLowerCase() || "";

    // Greeting
    if (GREETINGS.some((g) => userMessage === g)) {
      return res.json({
        text: "Hi there 👋 I’m EcoBot! Ask me about recycling, waste management, or green living 🌿",
      });
    }

    const isEco = ECO_KEYWORDS.some((w) => userMessage.includes(w));
    const isFollowUp = FOLLOW_UPS.some((w) => userMessage.includes(w));

    if (isEco) {
      lastTopic = userMessage;
      topicMemoryCount = 0;
    } else if (isFollowUp && lastTopic) {
      topicMemoryCount++;
    } else {
      lastTopic = "";
      return res.json({
        text: "❌ Sorry, I only talk about eco-awareness and the environment 🌱",
      });
    }

    if (topicMemoryCount > 5) {
      lastTopic = "";
      topicMemoryCount = 0;
    }

    const query =
      isFollowUp && lastTopic
        ? `Give more details about ${lastTopic}. Focus on short, helpful, eco-friendly facts.`
        : userMessage;

    // ✅ FIXED GEMINI API CALL
    const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `You are EcoBot 🌿. Give a clear, student-friendly, short answer (2–3 sentences max) about "${query}". Be positive and factual.`,
            },
          ],
        },
      ],
    }),
  }
);


    if (!response.ok) {
      const errText = await response.text();
      console.error("Gemini API error:", errText);
      return res.json({ text: "⚠️ Gemini API connection failed. Please try again later." });
    }

    const data = await response.json();
    let text = "";

    if (data?.candidates?.[0]?.content?.parts?.length) {
      text = data.candidates[0].content.parts.map((p) => p.text || "").join(" ").trim();
    }

    if (!text || text.length < 3) {
      text =
        "♻️ Recycling reduces waste and saves resources. Small eco-friendly actions make a big difference to our planet 🌍.";
    }

    text = text.split(/[.?!]/).slice(0, 3).join(". ") + ".";

    return res.json({ text });
  } catch (err) {
    console.error("Server error:", err);
    res.status(500).json({ text: "⚠️ Server error. Please try again later." });
  }
});

if (process.env.NODE_ENV !== "production") {
  app.listen(3000, "0.0.0.0", () =>
    console.log("✅ EcoBot running on all network interfaces!")
  );
}

export default app;
