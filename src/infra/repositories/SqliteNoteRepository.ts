import { CreateNoteInput, Note } from "../../domain/entities/Note";
import { NoteRepository } from "../../domain/repositories/NoteRepository";
import { SqliteDb } from "../db/sqlite";

interface NoteRow {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export class SqliteNoteRepository implements NoteRepository {
  constructor(private readonly db: SqliteDb) {}

  async init(): Promise<void> {
    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  }

  async create(input: CreateNoteInput): Promise<Note> {
    const now = new Date().toISOString();
    const result = await this.db.run(
      `INSERT INTO notes (title, content, created_at, updated_at) VALUES (?, ?, ?, ?)`,
      input.title,
      input.content,
      now,
      now
    );

    const row = await this.db.get<NoteRow>(`SELECT * FROM notes WHERE id = ?`, result.lastID);
    if (!row) {
      throw new Error("Failed to load created note");
    }

    return this.toDomain(row);
  }

  async list(): Promise<Note[]> {
    const rows = await this.db.all<NoteRow[]>(`SELECT * FROM notes ORDER BY created_at DESC`);
    return rows.map((row) => this.toDomain(row));
  }

  async findById(id: number): Promise<Note | null> {
    const row = await this.db.get<NoteRow>(`SELECT * FROM notes WHERE id = ?`, id);
    return row ? this.toDomain(row) : null;
  }

  async deleteById(id: number): Promise<boolean> {
    const result = await this.db.run(`DELETE FROM notes WHERE id = ?`, id);
    return result.changes > 0;
  }

  private toDomain(row: NoteRow): Note {
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}
