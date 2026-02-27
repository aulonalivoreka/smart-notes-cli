import { IndexedChunkInput, RetrievedChunk } from "../indexing/NoteIndex";

export interface NoteIndexRepository {
  replaceForNote(noteId: number, chunks: IndexedChunkInput[]): Promise<void>;
  countChunksForNote(noteId: number): Promise<number>;
  searchSimilarChunks(input: {
    queryEmbedding: number[];
    topK: number;
    modelName: string;
  }): Promise<RetrievedChunk[]>;
}
