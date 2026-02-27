import { RetrievedChunk } from "../../domain/indexing/NoteIndex";

export function buildGroundedMessages(input: {
  question: string;
  matches: RetrievedChunk[];
}): { systemPrompt: string; userPrompt: string } {
  const context = input.matches
    .map((match, index) => {
      return [
        `[${index + 1}] note_id=${match.noteId} title="${match.noteTitle}" chunk_index=${match.chunkIndex}`,
        match.chunkText
      ].join("\n");
    })
    .join("\n\n");

  const systemPrompt =
    "You are a grounded notes assistant. Use only the provided context. " +
    "If the context is insufficient, say you do not know. " +
    "Keep the answer concise and factual.";

  const userPrompt = [
    `Question: ${input.question}`,
    "",
    "Context:",
    context || "(no context retrieved)",
    "",
    "Instructions:",
    "- Answer using only the context.",
    "- If uncertain, explicitly say so.",
    "- Do not invent details."
  ].join("\n");

  return { systemPrompt, userPrompt };
}
