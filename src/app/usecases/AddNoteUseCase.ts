import { Note } from "../../domain/entities/Note";
import { NoteRepository } from "../../domain/repositories/NoteRepository";
import { AppError } from "../../shared/errors/AppError";
import { IndexNoteUseCase } from "./IndexNoteUseCase";

export interface AddNoteResult {
  note: Note;
  indexedChunks: number;
}

export class AddNoteUseCase {
  constructor(
    private readonly noteRepository: NoteRepository,
    private readonly indexNoteUseCase: IndexNoteUseCase
  ) {}

  async execute(input: { title: string; content: string }): Promise<AddNoteResult> {
    if (!input.title.trim()) {
      throw new AppError("Title cannot be empty", "VALIDATION_ERROR");
    }
    if (!input.content.trim()) {
      throw new AppError("Content cannot be empty", "VALIDATION_ERROR");
    }

    const note = await this.noteRepository.create({
      title: input.title.trim(),
      content: input.content.trim()
    });

    const indexResult = await this.indexNoteUseCase.execute(note);

    return {
      note,
      indexedChunks: indexResult.chunkCount
    };
  }
}
