import { Note } from "../../domain/entities/Note";
import { IndexedChunkInput } from "../../domain/indexing/NoteIndex";
import { NoteIndexRepository } from "../../domain/repositories/NoteIndexRepository";
import { Chunker } from "../services/Chunker";
import { EmbeddingService } from "../services/EmbeddingService";

export interface IndexNoteResult {
  noteId: number;
  chunkCount: number;
  embeddingModel: string;
}

export class IndexNoteUseCase {
  constructor(
    private readonly chunker: Chunker,
    private readonly embeddingService: EmbeddingService,
    private readonly noteIndexRepository: NoteIndexRepository
  ) {}

  async execute(note: Note): Promise<IndexNoteResult> {
    const chunks = this.chunker.chunk(note.content);

    const indexedChunks: IndexedChunkInput[] = [];
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex += 1) {
      const chunkText = chunks[chunkIndex];
      const embedding = await this.embeddingService.embed(chunkText);

      indexedChunks.push({
        chunkIndex,
        chunkText,
        charCount: chunkText.length,
        embedding,
        embeddingModel: this.embeddingService.modelName
      });
    }

    await this.noteIndexRepository.replaceForNote(note.id, indexedChunks);

    return {
      noteId: note.id,
      chunkCount: indexedChunks.length,
      embeddingModel: this.embeddingService.modelName
    };
  }
}
