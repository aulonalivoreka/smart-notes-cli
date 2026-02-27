import { RetrievedChunk } from "../../domain/indexing/NoteIndex";
import { NoteIndexRepository } from "../../domain/repositories/NoteIndexRepository";
import { AppError } from "../../shared/errors/AppError";
import { EmbeddingService } from "../services/EmbeddingService";

export interface SearchNotesResult {
  query: string;
  topK: number;
  matches: RetrievedChunk[];
}

export class SearchNotesUseCase {
  constructor(
    private readonly embeddingService: EmbeddingService,
    private readonly noteIndexRepository: NoteIndexRepository
  ) {}

  async execute(input: { query: string; topK: number }): Promise<SearchNotesResult> {
    const query = input.query.trim();
    if (!query) {
      throw new AppError("Query cannot be empty", "VALIDATION_ERROR");
    }

    const topK = Number.isInteger(input.topK) && input.topK > 0 ? input.topK : 5;

    const queryEmbedding = await this.embeddingService.embed(query);
    const matches = await this.noteIndexRepository.searchSimilarChunks({
      queryEmbedding,
      topK,
      modelName: this.embeddingService.modelName
    });

    return {
      query,
      topK,
      matches
    };
  }
}
