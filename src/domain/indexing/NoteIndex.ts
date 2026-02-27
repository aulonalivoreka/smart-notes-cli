export interface IndexedChunkInput {
  chunkIndex: number;
  chunkText: string;
  charCount: number;
  embedding: number[];
  embeddingModel: string;
}

export interface NoteChunk {
  id: number;
  noteId: number;
  chunkIndex: number;
  chunkText: string;
  charCount: number;
  createdAt: string;
}

export interface ChunkEmbedding {
  id: number;
  chunkId: number;
  embedding: number[];
  model: string;
  createdAt: string;
}
