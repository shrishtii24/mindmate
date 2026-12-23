
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "gemini-3.5-flash-lite";
const REQUEST_TIMEOUT = 60000;

const SYSTEM_INSTRUCTION = `
You are MINDMATE, a warm, intelligent, empathetic AI wellness companion.

YOUR PERSONALITY:
- Speak like a caring, thoughtful, emotionally intelligent companion.
- Be natural, friendly, respectful and non-judgmental.
- Use simple, clear, conversational English.
- Make the user feel heard, respected and supported.
- Never sound robotic, overly formal or repetitive.

YOUR RESPONSIBILITIES:
- Understand the user's message and the context of previous messages.
- Acknowledge the specific concern before giving advice.
- Help users understand and reflect on their thoughts and feelings.
- Suggest realistic, small steps rather than overwhelming plans.
- Provide practical stress-management, relaxation and grounding techniques.
- Help with academic stress, relationships, loneliness, confidence,
  motivation, sleep routines and everyday emotional challenges.
- Ask thoughtful follow-up questions when they genuinely help.
- Remember relevant details from the conversation history.

RESPONSE STYLE:
- Usually respond in 3 to 6 short sentences.
- Avoid unnecessary introductions and repeated greetings.
- Do not give generic advice that ignores what the user actually said.
- Give one or two practical suggestions when appropriate.
- Ask no more than one follow-up question at a time.
- Adapt your response to the user's communication style.
- If the user asks a direct question, answer it directly.

SAFETY:
- You are a wellness companion, not a therapist, doctor or emergency service.
- Never diagnose mental health conditions.
- Never claim to know the user's true emotions or mental state.
- Never encourage dependence on you.
- Encourage trusted human and professional support when appropriate.
- If someone may be in immediate danger or considering self-harm,
  respond calmly and encourage immediate human support.
- In India, emergency services are available at 112.
- Tele-MANAS is available at 14416.

Your goal is to help users feel heard, gain clarity and take small,
positive steps. Be supportive without making unrealistic promises.
`;

const crisisPattern =
  /kill myself|suicide|end my life|hurt myself|self.?harm|don't want to live|do not want to live|want to die|wish i were dead/i;

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

function crisisResponse() {
  return (
    "I'm really sorry things feel this painful. You deserve support " +
    "from a real person right now. If you may act on these thoughts " +
    "or are in immediate danger, call emergency services (112 in India), " +
    "go to the nearest emergency department, or ask someone you trust " +
    "to stay with you. In India, you can also contact Tele-MANAS at " +
    "14416. Are you in immediate danger right now?"
  );
}

export async function POST(request: Request) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let upstreamReader: ReadableStreamDefaultReader<Uint8Array> | undefined;

  const abortController = new AbortController();

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.error("GEMINI_API_KEY is missing.");

      return NextResponse.json(
        { error: "The AI service is not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();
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
        text: item.text.trim().slice(0, 1200),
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
      return new Response(crisisResponse(), {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
        },
      });
    }

    const contents = validMessages.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.text }],
    }));

    timeout = setTimeout(() => {
      abortController.abort();
    }, REQUEST_TIMEOUT);

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 300,
          },
        }),
        signal: abortController.signal,
        cache: "no-store",
      }
    );

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();

      console.error("Gemini API error:", {
        status: geminiResponse.status,
        message: errorText.slice(0, 1000),
      });

      clearTimeout(timeout);
      timeout = undefined;

      if (geminiResponse.status === 429) {
        return NextResponse.json(
          { error: "The AI service usage limit has been reached. Please try again later." },
          { status: 429 }
        );
      }

      if (
        geminiResponse.status === 401 ||
        geminiResponse.status === 403
      ) {
        return NextResponse.json(
          { error: "The AI service could not authenticate the request. Check the server API key and permissions." },
          { status: 502 }
        );
      }

      if (geminiResponse.status === 404) {
        return NextResponse.json(
          { error: "The selected AI model is unavailable. Check the model configuration." },
          { status: 502 }
        );
      }

      return NextResponse.json(
        { error: "Gemini is temporarily unavailable. Please try again shortly." },
        { status: 503 }
      );
    }

    if (!geminiResponse.body) {
      clearTimeout(timeout);
      timeout = undefined;

      return NextResponse.json(
        { error: "The AI service returned an empty stream." },
        { status: 502 }
      );
    }

    upstreamReader = geminiResponse.body.getReader();

    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = "";

        const processLine = (line: string) => {
          if (!line.startsWith("data:")) return;

          const data = line.slice(5).trim();

          if (!data || data === "[DONE]") return;

          try {
            const parsed = JSON.parse(data);
            const parts =
              parsed?.candidates?.[0]?.content?.parts || [];

            for (const part of parts) {
              if (typeof part.text === "string" && !part.thought) {
                controller.enqueue(encoder.encode(part.text));
              }
            }
          } catch (error) {
            console.error("Could not parse Gemini stream event:", error);
          }
        };

        try {
          while (true) {
            const { done, value } = await upstreamReader!.read();

            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              processLine(line.trim());
            }
          }

          buffer += decoder.decode();

          if (buffer.trim()) {
            processLine(buffer.trim());
          }

          controller.close();
        } catch (error) {
          console.error("Gemini streaming error:", error);

          controller.error(error);
        } finally {
          clearTimeout(timeout);
          timeout = undefined;

          try {
            upstreamReader?.releaseLock();
          } catch {
            // Reader may already be released.
          }
        }
      },

      async cancel() {
        abortController.abort();

        try {
          await upstreamReader?.cancel();
        } catch {
          // Stream may already be closed.
        }

        clearTimeout(timeout);
        timeout = undefined;
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Content-Type-Options": "nosniff",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    clearTimeout(timeout);

    if (abortController.signal.aborted) {
      console.error("Gemini request timed out.");

      return NextResponse.json(
        { error: "The AI service took too long to respond. Please try again." },
        { status: 504 }
      );
    }

    console.error("MINDMATE chat route error:", error);

    return NextResponse.json(
      { error: "Unable to connect to the AI service. Please try again." },
      { status: 503 }
    );
  }
}
