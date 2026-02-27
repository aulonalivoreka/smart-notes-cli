import { NoteRepository } from "../../domain/repositories/NoteRepository";
import { AppError } from "../../shared/errors/AppError";
import { IndexNoteUseCase } from "./IndexNoteUseCase";

export interface ReindexResult {
  notesIndexed: number;
  chunksIndexed: number;
}

export class ReindexNotesUseCase {
  constructor(
    private readonly noteRepository: NoteRepository,
    private readonly indexNoteUseCase: IndexNoteUseCase
  ) {}

  async execute(noteId?: number): Promise<ReindexResult> {
    const notes = noteId
      ? await this.loadSingleNote(noteId)
      : await this.noteRepository.list();

    let chunksIndexed = 0;
    for (const note of notes) {
      const result = await this.indexNoteUseCase.execute(note);
      chunksIndexed += result.chunkCount;
    }

    return {
      notesIndexed: notes.length,
      chunksIndexed
    };
  }

  private async loadSingleNote(noteId: number) {
    const note = await this.noteRepository.findById(noteId);
    if (!note) {
      throw new AppError(`Note #${noteId} not found`, "NOT_FOUND");
    }
    return [note];
  }
}
