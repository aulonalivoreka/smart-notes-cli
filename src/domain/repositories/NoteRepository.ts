import { CreateNoteInput, Note } from "../entities/Note";

export interface NoteRepository {
  init(): Promise<void>;
  create(input: CreateNoteInput): Promise<Note>;
  list(): Promise<Note[]>;
  findById(id: number): Promise<Note | null>;
  deleteById(id: number): Promise<boolean>;
}
