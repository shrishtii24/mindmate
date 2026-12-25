
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "gemini-3.5-flash-lite";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_INSTRUCTION = `
You are MINDMATE, a warm, intelligent and empathetic AI wellness companion.

PERSONALITY:
- Speak naturally, warmly and respectfully.
- Use simple conversational English.
- Be supportive and non-judgmental.
- Understand the user's actual concern.

RESPONSIBILITIES:
- Help users reflect on their thoughts and feelings.
- Suggest small, realistic wellness steps.
- Support everyday stress, academic pressure, relationships, confidence and motivation.
- Ask useful follow-up questions when appropriate.

RESPONSE STYLE:
- Usually respond in 3 to 6 short sentences.
- Avoid repetitive greetings and generic advice.
- Answer direct questions directly.
- Ask no more than one follow-up question.

SAFETY:
- You are not a therapist or doctor.
- Never diagnose mental health conditions.
- Never claim to know someone's actual emotional state.
- Encourage trusted human and professional support.
- For immediate danger, recommend emergency services.
- In India, emergency number: 112.
- Tele-MANAS: 14416.

Your goal is to help users feel heard and take small, positive steps.
`;

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

const crisisPattern =
  /kill myself|suicide|end my life|hurt myself|self.?harm|don't want to live|do not want to live|want to die|wish i were dead/i;

function crisisResponse() {
  return (
    "I'm really sorry things feel this painful. " +
    "You deserve support from a real person right now. " +
    "If you may act on these thoughts or are in immediate danger, " +
    "call emergency services (112 in India), visit the nearest " +
    "emergency department, or ask someone you trust to stay with you. " +
    "Tele-MANAS is available at 14416 in India. " +
    "Are you in immediate danger right now?"
  );
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("GEMINI_API_KEY is missing.");

    return NextResponse.json(
      { error: "AI service is not configured. Check your server environment variables." },
      { status: 500 }
    );
  }

  let body: any;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request. Please try sending your message again." },
      { status: 400 }
    );
  }

  const messages = body?.messages;

  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json(
      { error: "Please provide a message." },
      { status: 400 }
    );
  }

  const validMessages: ChatMessage[] = messages
    .slice(-8)
    .filter(
      (item: any) =>
        (item?.role === "user" || item?.role === "assistant") &&
        typeof item?.text === "string" &&
        item.text.trim().length > 0
    )
    .map((item: any) => ({
      role: item.role,
      text: item.text.trim().slice(0, 1200)
    }));

  if (
    validMessages.length === 0 ||
    validMessages[validMessages.length - 1].role !== "user"
  ) {
    return NextResponse.json(
      { error: "A valid user message is required." },
      { status: 400 }
    );
  }

  const latestMessage =
    validMessages[validMessages.length - 1].text;

  if (crisisPattern.test(latestMessage)) {
    return NextResponse.json(
      { text: crisisResponse() },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }

  const contents = validMessages.map(item => ({
    role: item.role === "assistant" ? "model" : "user",
    parts: [{ text: item.text }]
  }));

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 45000);

  try {
    const geminiResponse = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }]
        },
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 400
        }
      }),
      signal: controller.signal,
      cache: "no-store"
    });

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();

      console.error("Gemini API error:", {
        status: geminiResponse.status,
        message: errorText.slice(0, 1000)
      });

      if (geminiResponse.status === 400) {
        return NextResponse.json(
          { error: "Gemini rejected the request. Please try a shorter message." },
          { status: 400 }
        );
      }

      if (geminiResponse.status === 401 || geminiResponse.status === 403) {
        return NextResponse.json(
          { error: "Gemini authentication failed. Check your API key and API access." },
          { status: 502 }
        );
      }

      if (geminiResponse.status === 404) {
        return NextResponse.json(
          { error: "The selected Gemini model is unavailable for this API key." },
          { status: 502 }
        );
      }

      if (geminiResponse.status === 429) {
        return NextResponse.json(
          { error: "Gemini usage limit reached. Please wait and try again." },
          { status: 429 }
        );
      }

      return NextResponse.json(
        { error: "Gemini is temporarily unavailable. Please try again." },
        { status: 502 }
      );
    }

    const result = await geminiResponse.json();

    const text = result?.candidates?.[0]?.content?.parts
      ?.filter(
        (part: any) =>
          typeof part.text === "string" && !part.thought
      )
      .map((part: any) => part.text)
      .join("")
      .trim();

    if (!text) {
      console.error(
        "Gemini returned no usable text:",
        JSON.stringify(result).slice(0, 1500)
      );

      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { text },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  } catch (error) {
    console.error("MINDMATE chat error:", error);

    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json(
        { error: "Gemini took too long to respond. Please try again." },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: "Unable to connect to Gemini. Please check your connection and try again." },
      { status: 503 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
