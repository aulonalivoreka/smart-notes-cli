import { IndexedChunkInput } from "../indexing/NoteIndex";

export interface NoteIndexRepository {
  replaceForNote(noteId: number, chunks: IndexedChunkInput[]): Promise<void>;
  countChunksForNote(noteId: number): Promise<number>;
}
