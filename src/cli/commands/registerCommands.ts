import { Command } from "commander";
import { AddNoteUseCase } from "../../app/usecases/AddNoteUseCase";
import { DeleteNoteUseCase } from "../../app/usecases/DeleteNoteUseCase";
import { ListNotesUseCase } from "../../app/usecases/ListNotesUseCase";
import { ViewNoteUseCase } from "../../app/usecases/ViewNoteUseCase";
import { printNoteDetail, printNoteList } from "../ui/print";

export interface CliDeps {
  addNoteUseCase: AddNoteUseCase;
  listNotesUseCase: ListNotesUseCase;
  viewNoteUseCase: ViewNoteUseCase;
  deleteNoteUseCase: DeleteNoteUseCase;
}

export function buildProgram(deps: CliDeps): Command {
  const program = new Command();

  program
    .name("smart-notes")
    .description("Personal notes CLI")
    .version("0.1.0");

  program
    .command("add")
    .description("Add a new note")
    .requiredOption("-t, --title <title>", "Note title")
    .requiredOption("-c, --content <content>", "Note content")
    .action(async (opts: { title: string; content: string }) => {
      const note = await deps.addNoteUseCase.execute({
        title: opts.title,
        content: opts.content
      });
      console.log(`Created note #${note.id}`);
    });

  program
    .command("list")
    .description("List all notes")
    .action(async () => {
      const notes = await deps.listNotesUseCase.execute();
      printNoteList(notes);
    });

  program
    .command("view")
    .description("View one note by id")
    .argument("<id>", "Note id")
    .action(async (idRaw: string) => {
      const id = Number(idRaw);
      const note = await deps.viewNoteUseCase.execute(id);

      if (!note) {
        console.error(`Note #${id} not found.`);
        process.exitCode = 1;
        return;
      }

      printNoteDetail(note);
    });

  program
    .command("delete")
    .description("Delete one note by id")
    .argument("<id>", "Note id")
    .action(async (idRaw: string) => {
      const id = Number(idRaw);
      const deleted = await deps.deleteNoteUseCase.execute(id);

      if (!deleted) {
        console.error(`Note #${id} not found.`);
        process.exitCode = 1;
        return;
      }

      console.log(`Deleted note #${id}`);
    });

  return program;
}
