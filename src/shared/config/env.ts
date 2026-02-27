import "dotenv/config";
import path from "node:path";
import { AppError } from "../errors/AppError";

type Provider = "openai" | "local";

export interface AppConfig {
  dbPath: string;
  provider: Provider;
  openaiApiKey?: string;
  openaiEmbeddingModel: string;
  openaiChatModel: string;
}

export function loadConfig(): AppConfig {
  const provider = (process.env.SMART_NOTES_PROVIDER ?? "openai") as Provider;
  if (provider !== "openai" && provider !== "local") {
    throw new AppError(
      `Invalid SMART_NOTES_PROVIDER: ${provider}. Use 'openai' or 'local'.`,
      "CONFIG_ERROR"
    );
  }

  const openaiApiKey = process.env.OPENAI_API_KEY;
  if (provider === "openai" && !openaiApiKey) {
    throw new AppError(
      "OPENAI_API_KEY is required when SMART_NOTES_PROVIDER=openai",
      "CONFIG_ERROR"
    );
  }

  return {
    dbPath: process.env.SMART_NOTES_DB_PATH ?? path.resolve(process.cwd(), "smart-notes.db"),
    provider,
    openaiApiKey,
    openaiEmbeddingModel: process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small",
    openaiChatModel: process.env.OPENAI_CHAT_MODEL ?? "gpt-4.1-mini"
  };
}
