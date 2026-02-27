import { CreateNoteInput, Note } from "../../domain/entities/Note";
import { IndexedChunkInput } from "../../domain/indexing/NoteIndex";
import { NoteIndexRepository } from "../../domain/repositories/NoteIndexRepository";
import { NoteRepository } from "../../domain/repositories/NoteRepository";
import { SqliteDb } from "../db/sqlite";

interface NoteRow {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

interface ChunkCountRow {
  count: number;
}

export class SqliteNoteRepository implements NoteRepository, NoteIndexRepository {
  constructor(private readonly db: SqliteDb) {}

  async init(): Promise<void> {
    await this.db.exec("PRAGMA foreign_keys = ON;");

    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS note_chunks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        note_id INTEGER NOT NULL,
        chunk_index INTEGER NOT NULL,
        chunk_text TEXT NOT NULL,
        char_count INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
        UNIQUE(note_id, chunk_index)
      );

      CREATE TABLE IF NOT EXISTS chunk_embeddings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        chunk_id INTEGER NOT NULL UNIQUE,
        embedding TEXT NOT NULL,
        model TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (chunk_id) REFERENCES note_chunks(id) ON DELETE CASCADE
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
    return (result.changes ?? 0) > 0;
  }

  async replaceForNote(noteId: number, chunks: IndexedChunkInput[]): Promise<void> {
    await this.db.exec("BEGIN TRANSACTION;");

    try {
      await this.db.run(
        `DELETE FROM chunk_embeddings WHERE chunk_id IN (SELECT id FROM note_chunks WHERE note_id = ?)` ,
        noteId
      );
      await this.db.run(`DELETE FROM note_chunks WHERE note_id = ?`, noteId);

      const now = new Date().toISOString();
      for (const chunk of chunks) {
        const chunkInsert = await this.db.run(
          `INSERT INTO note_chunks (note_id, chunk_index, chunk_text, char_count, created_at)
           VALUES (?, ?, ?, ?, ?)`,
          noteId,
          chunk.chunkIndex,
          chunk.chunkText,
          chunk.charCount,
          now
        );

        await this.db.run(
          `INSERT INTO chunk_embeddings (chunk_id, embedding, model, created_at)
           VALUES (?, ?, ?, ?)`,
          chunkInsert.lastID,
          JSON.stringify(chunk.embedding),
          chunk.embeddingModel,
          now
        );
      }

      await this.db.exec("COMMIT;");
    } catch (error) {
      await this.db.exec("ROLLBACK;");
      throw error;
    }
  }

  async countChunksForNote(noteId: number): Promise<number> {
    const row = await this.db.get<ChunkCountRow>(
      `SELECT COUNT(*) as count FROM note_chunks WHERE note_id = ?`,
      noteId
    );

    return row?.count ?? 0;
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
