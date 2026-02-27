import { readFile } from "node:fs/promises";
import path from "node:path";
import { Command } from "commander";
import { AddNoteUseCase } from "../../app/usecases/AddNoteUseCase";
import { AskQuestionUseCase } from "../../app/usecases/AskQuestionUseCase";
import {
  EvalCaseInput,
  EvaluateRetrievalUseCase
} from "../../app/usecases/EvaluateRetrievalUseCase";
import { DeleteNoteUseCase } from "../../app/usecases/DeleteNoteUseCase";
import { ListNotesUseCase } from "../../app/usecases/ListNotesUseCase";
import { ReindexNotesUseCase } from "../../app/usecases/ReindexNotesUseCase";
import { SearchNotesUseCase } from "../../app/usecases/SearchNotesUseCase";
import { ViewNoteUseCase } from "../../app/usecases/ViewNoteUseCase";
import {
  printContext,
  printNoteDetail,
  printNoteList,
  printSearchResults,
  printSources
} from "../ui/print";

export interface CliDeps {
  addNoteUseCase: AddNoteUseCase;
  askQuestionUseCase: AskQuestionUseCase;
  evaluateRetrievalUseCase: EvaluateRetrievalUseCase;
  listNotesUseCase: ListNotesUseCase;
  viewNoteUseCase: ViewNoteUseCase;
  deleteNoteUseCase: DeleteNoteUseCase;
  reindexNotesUseCase: ReindexNotesUseCase;
  searchNotesUseCase: SearchNotesUseCase;
}

export function buildProgram(deps: CliDeps): Command {
  const program = new Command();

  program.name("smart-notes").description("Personal notes CLI").version("0.5.0");

  program
    .command("add")
    .description("Add a new note")
    .requiredOption("-t, --title <title>", "Note title")
    .requiredOption("-c, --content <content>", "Note content")
    .action(async (opts: { title: string; content: string }) => {
      const result = await deps.addNoteUseCase.execute({
        title: opts.title,
        content: opts.content
      });

      console.log(`Created note #${result.note.id} (${result.indexedChunks} chunks indexed)`);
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
      const id = parseNoteId(idRaw);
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
      const id = parseNoteId(idRaw);
      const deleted = await deps.deleteNoteUseCase.execute(id);

      if (!deleted) {
        console.error(`Note #${id} not found.`);
        process.exitCode = 1;
        return;
      }

      console.log(`Deleted note #${id}`);
    });

  program
    .command("reindex")
    .description("Rebuild chunk + embedding index for notes")
    .option("--note-id <id>", "Reindex only one note by id")
    .action(async (opts: { noteId?: string }) => {
      const targetId = opts.noteId ? parseNoteId(opts.noteId) : undefined;
      const result = await deps.reindexNotesUseCase.execute(targetId);
      console.log(`Reindexed ${result.notesIndexed} note(s), ${result.chunksIndexed} chunk(s)`);
    });

  program
    .command("search")
    .description("Semantic search over indexed note chunks")
    .argument("<query>", "Natural language query")
    .option("-k, --top-k <number>", "How many results to return", "5")
    .option("--min-score <number>", "Minimum cosine similarity score", "0.15")
    .option("--no-dedup-by-note", "Disable one-result-per-note deduplication")
    .option("--json", "Output JSON", false)
    .action(
      async (
        query: string,
        opts: { topK: string; minScore: string; dedupByNote: boolean; json: boolean }
      ) => {
        const topK = parsePositiveInt(opts.topK, "top-k");
        const minScore = parseScore(opts.minScore, "min-score");
        const result = await deps.searchNotesUseCase.execute({
          query,
          topK,
          minScore,
          dedupByNote: opts.dedupByNote
        });

        if (opts.json) {
          console.log(
            JSON.stringify(
              {
                type: "search_result",
                ...result
              },
              null,
              2
            )
          );
          return;
        }

        printSearchResults(result.query, result.matches);
      }
    );

  program
    .command("ask")
    .description("Ask a grounded question over your notes")
    .argument("<question>", "Natural language question")
    .option("-k, --top-k <number>", "How many chunks to retrieve", "5")
    .option("--min-score <number>", "Minimum cosine similarity score", "0.15")
    .option("--no-dedup-by-note", "Disable one-result-per-note deduplication")
    .option("--show-context", "Print retrieved context before generating answer", false)
    .option("--json", "Output JSON", false)
    .action(
      async (
        question: string,
        opts: {
          topK: string;
          minScore: string;
          dedupByNote: boolean;
          showContext: boolean;
          json: boolean;
        }
      ) => {
        const topK = parsePositiveInt(opts.topK, "top-k");
        const minScore = parseScore(opts.minScore, "min-score");
        let answerText = "";

        const result = await deps.askQuestionUseCase.execute({
          question,
          topK,
          minScore,
          dedupByNote: opts.dedupByNote,
          onRetrieved: (sources) => {
            if (opts.showContext && !opts.json) {
              printContext(sources);
            }
          },
          onToken: (token) => {
            answerText += token;
            if (!opts.json) {
              process.stdout.write(token);
            }
          }
        });

        if (opts.json) {
          console.log(
            JSON.stringify(
              {
                type: "ask_result",
                question: result.question,
                answer: answerText,
                topK,
                minScore,
                dedupByNote: opts.dedupByNote,
                sources: result.sources
              },
              null,
              2
            )
          );
          return;
        }

        process.stdout.write("\n");
        printSources(result.sources);
      }
    );

  program
    .command("eval")
    .description("Evaluate retrieval quality from a JSON dataset")
    .option("-f, --file <path>", "Eval dataset path", "eval/eval-set.json")
    .option("-k, --top-k <number>", "Top-k retrieval depth", "5")
    .option("--min-score <number>", "Minimum cosine similarity score", "0.15")
    .option("--no-dedup-by-note", "Disable one-result-per-note deduplication")
    .option("--json", "Output JSON", false)
    .action(
      async (opts: {
        file: string;
        topK: string;
        minScore: string;
        dedupByNote: boolean;
        json: boolean;
      }) => {
        const topK = parsePositiveInt(opts.topK, "top-k");
        const minScore = parseScore(opts.minScore, "min-score");
        const cases = await loadEvalCases(opts.file);
        const result = await deps.evaluateRetrievalUseCase.execute({
          cases,
          topK,
          minScore,
          dedupByNote: opts.dedupByNote
        });

        if (opts.json) {
          console.log(
            JSON.stringify(
              {
                type: "eval_result",
                ...result
              },
              null,
              2
            )
          );
          return;
        }

        console.log(`Cases: ${result.totalCases}`);
        console.log(`hit@${result.topK}: ${result.hitAtK.toFixed(4)}`);
        console.log(`MRR: ${result.meanReciprocalRank.toFixed(4)}`);
      }
    );

  return program;
}

async function loadEvalCases(filePathInput: string): Promise<EvalCaseInput[]> {
  const filePath = path.resolve(process.cwd(), filePathInput);
  const raw = await readFile(filePath, "utf8");
  const parsed = JSON.parse(raw) as unknown;

  const rawCases = Array.isArray(parsed)
    ? parsed
    : typeof parsed === "object" && parsed !== null && Array.isArray((parsed as { cases?: unknown }).cases)
      ? (parsed as { cases: unknown[] }).cases
      : null;

  if (!rawCases) {
    throw new Error("Invalid eval file format. Use an array or { \"cases\": [...] }.");
  }

  return rawCases.map((item, index) => toEvalCase(item, index));
}

function toEvalCase(item: unknown, index: number): EvalCaseInput {
  if (typeof item !== "object" || item === null) {
    throw new Error(`Invalid eval case at index ${index}`);
  }

  const candidate = item as {
    id?: unknown;
    query?: unknown;
    expectedNoteIds?: unknown;
  };

  if (typeof candidate.query !== "string" || candidate.query.trim().length === 0) {
    throw new Error(`Eval case ${index} is missing a valid 'query'`);
  }

  if (!Array.isArray(candidate.expectedNoteIds)) {
    throw new Error(`Eval case ${index} is missing 'expectedNoteIds' array`);
  }

  const expectedNoteIds = candidate.expectedNoteIds
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);

  if (expectedNoteIds.length === 0) {
    throw new Error(`Eval case ${index} must include at least one positive note id`);
  }

  return {
    id: typeof candidate.id === "string" ? candidate.id : undefined,
    query: candidate.query.trim(),
    expectedNoteIds
  };
}

function parseScore(raw: string, label: string): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < -1 || value > 1) {
    throw new Error(`Invalid ${label}: ${raw}. Expected number between -1 and 1.`);
  }
  return value;
}

function parsePositiveInt(raw: string, label: string): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Invalid ${label}: ${raw}`);
  }
  return value;
}

function parseNoteId(raw: string): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Invalid note id: ${raw}`);
  }
  return value;
}
