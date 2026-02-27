import { Note } from "../../domain/entities/Note";
import { NoteRepository } from "../../domain/repositories/NoteRepository";
import { AppError } from "../../shared/errors/AppError";

export class AddNoteUseCase {
  constructor(private readonly noteRepository: NoteRepository) {}

  async execute(input: { title: string; content: string }): Promise<Note> {
    if (!input.title.trim()) {
      throw new AppError("Title cannot be empty", "VALIDATION_ERROR");
    }
    if (!input.content.trim()) {
      throw new AppError("Content cannot be empty", "VALIDATION_ERROR");
    }

    return this.noteRepository.create({
      title: input.title.trim(),
      content: input.content.trim()
    });
  }
}
