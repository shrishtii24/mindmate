
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const SYSTEM_INSTRUCTION = `
You are MINDMATE, a warm, respectful and supportive AI wellness companion.

Your role:
- Listen without judgment.
- Respond in simple, empathetic language.
- Help users reflect and identify small, manageable next steps.
- Ask gentle follow-up questions when useful.
- Offer simple grounding or breathing exercises when appropriate.

Important safety boundaries:
- You are not a therapist, doctor, or emergency service.
- Never diagnose a mental health condition.
- Never claim to know a user's true emotions or mental state.
- Do not encourage dependence on you or discourage human support.
- Do not treat this conversation as a substitute for professional care.
- If a user may be in immediate danger or considering self-harm,
  encourage immediate contact with a trusted person and emergency support.
- In India, emergency help is available at 112 and Tele-MANAS at 14416.
- Be calm, supportive, and direct in urgent situations.

Keep responses reasonably concise and conversational.
`;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is not configured on the server." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Please provide a chat message." },
        { status: 400 }
      );
    }

    const contents = messages
      .slice(-12)
      .filter(
        (item: any) =>
          (item.role === "user" || item.role === "assistant") &&
          typeof item.text === "string"
      )
      .map((item: any) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.text.slice(0, 2000) }],
      }));

    if (
      contents.length === 0 ||
      contents[contents.length - 1].role !== "user"
    ) {
      return NextResponse.json(
        { error: "A user message is required." },
        { status: 400 }
      );
    }

    const latestMessage = contents[contents.length - 1].parts[0].text;

    const crisisPattern =
      /kill myself|suicide|end my life|hurt myself|self.?harm|don't want to live|want to die/i;

    if (crisisPattern.test(latestMessage)) {
      return NextResponse.json({
        text:
          "I'm really sorry things feel this painful. You deserve support from a real person right now. If you may act on these thoughts or are in immediate danger, call emergency services (112 in India), go to the nearest emergency department, or ask someone you trust to stay with you. In India, you can also contact Tele-MANAS at 14416. Are you in immediate danger right now?",
      });
    }

    
let geminiResponse: Response | null = null;
let result: any = null;

for (let attempt = 0; attempt < 3; attempt++) {
  try {
    geminiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=" +
        encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
          },
        }),
      }
    );

    result = await geminiResponse.json();

    if (geminiResponse.ok) break;

    if (
      ![429, 500, 502, 503, 504].includes(geminiResponse.status) ||
      attempt === 2
    ) {
      break;
    }
  } catch (error) {
    if (attempt === 2) throw error;
  }

  await new Promise((resolve) =>
    setTimeout(resolve, 1000 * Math.pow(2, attempt))
  );
}

if (!geminiResponse) {
  return NextResponse.json(
    { error: "Gemini is temporarily unavailable. Please try again." },
    { status: 503 }
  );
}

if (!geminiResponse.ok) {
  console.error("Gemini API error:", result);

  return NextResponse.json(
    {
      error:
        "Our AI companion is temporarily busy. Please try again in a moment.",
    },
    { status: geminiResponse.status }
  );
}

    const reply = result?.candidates?.[0]?.content?.parts
      ?.map((part: any) => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ text: reply });
  } catch (error) {
    console.error("Chat route error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
