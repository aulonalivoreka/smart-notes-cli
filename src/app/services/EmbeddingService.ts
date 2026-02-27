export interface EmbeddingService {
  readonly modelName: string;
  embed(text: string): Promise<number[]>;
}
