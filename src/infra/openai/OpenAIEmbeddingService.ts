import OpenAI from "openai";
import { EmbeddingService } from "../../app/services/EmbeddingService";

export class OpenAIEmbeddingService implements EmbeddingService {
  readonly modelName: string;

  constructor(
    private readonly client: OpenAI,
    modelName = "text-embedding-3-small"
  ) {
    this.modelName = modelName;
  }

  async embed(text: string): Promise<number[]> {
    const response = await this.client.embeddings.create({
      model: this.modelName,
      input: text
    });

    return response.data[0]?.embedding ?? [];
  }
}
