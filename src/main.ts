import { AddNoteUseCase } from "./app/usecases/AddNoteUseCase";
import { DeleteNoteUseCase } from "./app/usecases/DeleteNoteUseCase";
import { ListNotesUseCase } from "./app/usecases/ListNotesUseCase";
import { ViewNoteUseCase } from "./app/usecases/ViewNoteUseCase";
import { buildProgram } from "./cli/commands/registerCommands";
import { openDatabase } from "./infra/db/sqlite";
import { SqliteNoteRepository } from "./infra/repositories/SqliteNoteRepository";
import { loadConfig } from "./shared/config/env";
import { AppError } from "./shared/errors/AppError";

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const db = await openDatabase(config.dbPath);
  const noteRepository = new SqliteNoteRepository(db);
  await noteRepository.init();

  const program = buildProgram({
    addNoteUseCase: new AddNoteUseCase(noteRepository),
    listNotesUseCase: new ListNotesUseCase(noteRepository),
    viewNoteUseCase: new ViewNoteUseCase(noteRepository),
    deleteNoteUseCase: new DeleteNoteUseCase(noteRepository)
  });

  await program.parseAsync(process.argv);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof AppError) {
    console.error(`Error [${error.code}]: ${error.message}`);
    process.exit(1);
  }

  console.error("Unexpected error:", error);
  process.exit(1);
});
