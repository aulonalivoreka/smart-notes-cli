import { CreateNoteInput, Note } from "../../domain/entities/Note";
import { IndexedChunkInput, RetrievedChunk } from "../../domain/indexing/NoteIndex";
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

interface SearchRow {
  note_id: number;
  note_title: string;
  chunk_id: number;
  chunk_index: number;
  chunk_text: string;
  model: string;
  embedding: string;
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

  async searchSimilarChunks(input: {
    queryEmbedding: number[];
    topK: number;
    modelName: string;
  }): Promise<RetrievedChunk[]> {
    const rows = await this.db.all<SearchRow[]>(
      `SELECT
         nc.note_id,
         n.title as note_title,
         nc.id as chunk_id,
         nc.chunk_index,
         nc.chunk_text,
         ce.model,
         ce.embedding
       FROM note_chunks nc
       INNER JOIN notes n ON n.id = nc.note_id
       INNER JOIN chunk_embeddings ce ON ce.chunk_id = nc.id
       WHERE ce.model = ?`,
      input.modelName
    );

    const scored = rows
      .map((row) => {
        const chunkEmbedding = this.parseEmbedding(row.embedding);
        const score = cosineSimilarity(input.queryEmbedding, chunkEmbedding);

        return {
          noteId: row.note_id,
          noteTitle: row.note_title,
          chunkId: row.chunk_id,
          chunkIndex: row.chunk_index,
          chunkText: row.chunk_text,
          embeddingModel: row.model,
          score
        };
      })
      .filter((item) => Number.isFinite(item.score))
      .sort((a, b) => b.score - a.score)
      .slice(0, input.topK);

    return scored;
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

  private parseEmbedding(raw: string): number[] {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      return [];
    }
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value));
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return -1;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) {
    return -1;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
