import { Note } from "../../domain/entities/Note";
import { RetrievedChunk } from "../../domain/indexing/NoteIndex";

export function printNoteList(notes: Note[]): void {
  if (notes.length === 0) {
    console.log("No notes found.");
    return;
  }

  for (const note of notes) {
    console.log(`#${note.id} | ${note.title} | ${new Date(note.createdAt).toLocaleString()}`);
  }
}

export function printNoteDetail(note: Note): void {
  console.log(`ID: ${note.id}`);
  console.log(`Title: ${note.title}`);
  console.log(`Created: ${new Date(note.createdAt).toLocaleString()}`);
  console.log("---");
  console.log(note.content);
}

export function printSearchResults(query: string, matches: RetrievedChunk[]): void {
  console.log(`Query: ${query}`);

  if (matches.length === 0) {
    console.log("No indexed chunks found. Add/reindex notes first.");
    return;
  }

  for (const match of matches) {
    const preview =
      match.chunkText.length > 180 ? `${match.chunkText.slice(0, 177)}...` : match.chunkText;
    console.log(
      `[score=${match.score.toFixed(4)}] note#${match.noteId} (${match.noteTitle}) chunk#${match.chunkIndex}`
    );
    console.log(`  ${preview}`);
  }
}

export function printSources(matches: RetrievedChunk[]): void {
  console.log("");
  console.log("Sources:");

  if (matches.length === 0) {
    console.log("- none");
    return;
  }

  for (const match of matches) {
    console.log(
      `- note#${match.noteId} (${match.noteTitle}) chunk#${match.chunkIndex} score=${match.score.toFixed(4)}`
    );
  }
}

export function printContext(matches: RetrievedChunk[]): void {
  console.log("Context:");

  if (matches.length === 0) {
    console.log("- none");
    return;
  }

  for (const match of matches) {
    console.log(
      `- note#${match.noteId} (${match.noteTitle}) chunk#${match.chunkIndex} score=${match.score.toFixed(4)}`
    );
    console.log(`  ${match.chunkText}`);
  }

  console.log("");
}
