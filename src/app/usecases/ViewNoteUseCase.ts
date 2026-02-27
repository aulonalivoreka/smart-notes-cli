import { Note } from "../../domain/entities/Note";
import { NoteRepository } from "../../domain/repositories/NoteRepository";

export class ViewNoteUseCase {
  constructor(private readonly noteRepository: NoteRepository) {}

  async execute(id: number): Promise<Note | null> {
    return this.noteRepository.findById(id);
  }
}
