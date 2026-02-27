import { Note } from "../../domain/entities/Note";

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
