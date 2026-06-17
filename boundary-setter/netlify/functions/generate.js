exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const { situation, relationship, goal, extra } = JSON.parse(event.body || "{}");

  if (!situation) {
    return { statusCode: 400, body: JSON.stringify({ error: "Situation is required." }) };
  }

  const prompt = `You are a warm, practical boundary-setting coach helping someone navigate a difficult interpersonal situation.

Situation: ${situation}
Relationship: ${relationship}
Goal: ${goal}
Extra context: ${extra || "none"}

Write 3 ready-to-say scripts the person can use word-for-word. Each script should feel natural to speak out loud — not like corporate HR speak. Keep each script to 2–4 sentences.

- Gentle: Acknowledges the other person's feelings, uses soft language, leaves room for dialogue. Good for preserving the relationship.
- Direct: Clear and confident, no filler or over-explaining. Respectful but unmistakable.
- Firm: Short, resolute, no apology. For when this boundary has been crossed before.

Return ONLY valid JSON, no markdown, no explanation, exactly this shape:
{
  "gentle": "...",
  "direct": "...",
  "firm": "..."
}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      }),
    }
  );

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

  let scripts;
  try {
    const clean = text.replace(/```json|```/g, "").trim();
    scripts = JSON.parse(clean);
  } catch {
    return { statusCode: 500, body: JSON.stringify({ error: "AI returned an unexpected format. Try again." }) };
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(scripts),
  };
};
