import sqlite3 from "sqlite3";
import { Database, open } from "sqlite";

export type SqliteDb = Database<sqlite3.Database, sqlite3.Statement>;

export async function openDatabase(filename: string): Promise<SqliteDb> {
  return open({
    filename,
    driver: sqlite3.Database
  });
}
