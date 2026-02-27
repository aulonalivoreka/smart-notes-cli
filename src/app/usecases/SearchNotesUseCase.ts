import { RetrievedChunk } from "../../domain/indexing/NoteIndex";
import { NoteIndexRepository } from "../../domain/repositories/NoteIndexRepository";
import { AppError } from "../../shared/errors/AppError";
import { EmbeddingService } from "../services/EmbeddingService";

export interface SearchNotesResult {
  query: string;
  topK: number;
  minScore: number;
  dedupByNote: boolean;
  matches: RetrievedChunk[];
}

export class SearchNotesUseCase {
  constructor(
    private readonly embeddingService: EmbeddingService,
    private readonly noteIndexRepository: NoteIndexRepository
  ) {}

  async execute(input: {
    query: string;
    topK: number;
    minScore?: number;
    dedupByNote?: boolean;
  }): Promise<SearchNotesResult> {
    const query = input.query.trim();
    if (!query) {
      throw new AppError("Query cannot be empty", "VALIDATION_ERROR");
    }

    const topK = Number.isInteger(input.topK) && input.topK > 0 ? input.topK : 5;
    const minScore =
      typeof input.minScore === "number" && Number.isFinite(input.minScore) ? input.minScore : 0.15;
    const dedupByNote = input.dedupByNote ?? true;
    const candidateLimit = Math.min(Math.max(topK * 5, topK), 100);

    const queryEmbedding = await this.embeddingService.embed(query);
    const rawMatches = await this.noteIndexRepository.searchSimilarChunks({
      queryEmbedding,
      topK: candidateLimit,
      modelName: this.embeddingService.modelName
    });

    const filtered = rawMatches.filter((match) => match.score >= minScore);
    const matches = dedupByNote ? deduplicateByNote(filtered) : filtered;

    return {
      query,
      topK,
      minScore,
      dedupByNote,
      matches: matches.slice(0, topK)
    };
  }
}

function deduplicateByNote(matches: RetrievedChunk[]): RetrievedChunk[] {
  const seen = new Set<number>();
  const deduplicated: RetrievedChunk[] = [];

  for (const match of matches) {
    if (seen.has(match.noteId)) {
      continue;
    }

    seen.add(match.noteId);
    deduplicated.push(match);
  }

  return deduplicated;
}
