import { Chunker } from "../../app/services/Chunker";

export class SimpleChunker implements Chunker {
  constructor(
    private readonly maxChunkChars = 500,
    private readonly overlapChars = 80
  ) {}

  chunk(text: string): string[] {
    const normalized = text.replace(/\s+/g, " ").trim();
    if (!normalized) {
      return [];
    }

    const chunks: string[] = [];
    let start = 0;

    while (start < normalized.length) {
      const idealEnd = Math.min(start + this.maxChunkChars, normalized.length);
      let end = idealEnd;

      if (idealEnd < normalized.length) {
        const lastBoundary = normalized.lastIndexOf(" ", idealEnd);
        if (lastBoundary > start + Math.floor(this.maxChunkChars * 0.6)) {
          end = lastBoundary;
        }
      }

      const chunk = normalized.slice(start, end).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }

      if (end >= normalized.length) {
        break;
      }

      start = Math.max(end - this.overlapChars, start + 1);
    }

    return chunks;
  }
}
