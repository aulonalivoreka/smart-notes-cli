import { NoteRepository } from "../../domain/repositories/NoteRepository";

export class DeleteNoteUseCase {
  constructor(private readonly noteRepository: NoteRepository) {}

  async execute(id: number): Promise<boolean> {
    return this.noteRepository.deleteById(id);
  }
}
