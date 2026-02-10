import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";
import Debug from "debug";

const log = Debug("app:llm");

export function createLLM(model?: string): ChatOpenAI {
  const modelName = model || process.env.DEFAULT_MODEL || "openai/gpt-4o";
  log("Creating LLM instance: model=%s, baseURL=%s", modelName, "https://openrouter.ai/api/v1");

  return new ChatOpenAI({
    model: modelName,
    apiKey: process.env.OPENROUTER_API_KEY,
    temperature: 0.3,
    streaming: true,
    configuration: {
      baseURL: "https://openrouter.ai/api/v1",
      defaultHeaders: {
        "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
        "X-Title": "Chat with Files Agent",
      },
    },
  });
}

export function createEmbeddings(): OpenAIEmbeddings {
  const apiKey =
    process.env.EMBEDDING_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.OPENROUTER_API_KEY;

  const baseURL =
    process.env.EMBEDDING_BASE_URL || "https://api.openai.com/v1";

  const modelName = process.env.EMBEDDING_MODEL || "text-embedding-3-small";
  log("Creating Embeddings instance: model=%s, baseURL=%s", modelName, baseURL);

  return new OpenAIEmbeddings({
    model: modelName,
    apiKey,
    configuration: {
      baseURL,
    },
  });
}
