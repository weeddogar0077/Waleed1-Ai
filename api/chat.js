
module.exports = async (req, res) => {
  const origin = req.headers.origin || "";

  const allowedOrigins = [
    "https://weeddogar0077.github.io",
    "https://waleed1-ai-9u9w.vercel.app"
  ];

  if (allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Only POST requests are allowed"
    });
  }

  try {
    const { message, provider } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Please enter a message"
      });
    }

    if (message.length > 10000) {
      return res.status(400).json({
        error: "Message is too long"
      });
    }

    let answer;

    if (provider === "gemini") {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: "Gemini API key is not configured"
        });
      }

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": process.env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: message }]
            }]
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error("Gemini request failed");
      }

      answer =
        data.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("") || "No response from Gemini";

    } else if (provider === "chatgpt") {
      if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({
          error: "ChatGPT API key is not configured"
        });
      }

      const response = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
          },
          body: JSON.stringify({
            model: "gpt-4.1-mini",
            input: message
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error("OpenAI request failed");
      }

      answer = data.output_text || "No response from ChatGPT";

    } else {
      return res.status(400).json({
        error: "Choose gemini or chatgpt"
      });
    }

    return res.status(200).json({
      success: true,
      provider,
      answer
    });

  } catch (error) {
    return res.status(500).json({
      error: "AI service error. Please try again."
    });
  }
};
