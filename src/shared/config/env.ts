import path from "node:path";

export interface AppConfig {
  dbPath: string;
}

export function loadConfig(): AppConfig {
  return {
    dbPath: process.env.SMART_NOTES_DB_PATH ?? path.resolve(process.cwd(), "smart-notes.db")
  };
}
