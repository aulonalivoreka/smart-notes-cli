import { EmbeddingService } from "../../app/services/EmbeddingService";

export class DeterministicEmbeddingService implements EmbeddingService {
  readonly modelName = "stub-hash-v1";

  constructor(private readonly dimensions = 64) {}

  async embed(text: string): Promise<number[]> {
    const vector = Array.from({ length: this.dimensions }, () => 0);
    const normalized = text.toLowerCase();

    for (let i = 0; i < normalized.length; i += 1) {
      const code = normalized.charCodeAt(i);
      const index = code % this.dimensions;
      vector[index] += 1;
    }

    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
    if (norm === 0) {
      return vector;
    }

    return vector.map((value) => Number((value / norm).toFixed(6)));
  }
}
