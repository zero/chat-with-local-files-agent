import { NextRequest } from "next/server";
import { runAgent } from "@/lib/agent";
import { initDatabase } from "@/lib/db";
import Debug from "debug";

const log = Debug("app:api:chat");

export async function POST(req: NextRequest) {
  const reqStart = Date.now();
  log("POST /api/chat received");

  try {
    await initDatabase();

    const { messages } = (await req.json()) as {
      messages: Array<{ role: string; content: string }>;
    };

    if (!messages || messages.length === 0) {
      log("Bad request: no messages");
      return new Response(
        JSON.stringify({ error: "Messages are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    log("Chat request: message_count=%d, last_role=%s", messages.length, messages[messages.length - 1]?.role);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of runAgent(messages)) {
            const data = JSON.stringify(event) + "\n";
            controller.enqueue(encoder.encode(data));
          }
        } catch (error) {
          const errMsg = error instanceof Error ? error.message : "Unknown error occurred";
          log("Stream error: %s", errMsg);
          const errorEvent = JSON.stringify({
            type: "error",
            content: errMsg,
          });
          controller.enqueue(encoder.encode(errorEvent + "\n"));
        } finally {
          log("Chat stream completed, total_elapsed=%dms", Date.now() - reqStart);
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Internal server error";
    log("Chat route error: %s", errMsg);
    return new Response(
      JSON.stringify({ error: errMsg }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
