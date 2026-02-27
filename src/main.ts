import OpenAI from "openai";
import { AddNoteUseCase } from "./app/usecases/AddNoteUseCase";
import { AskQuestionUseCase } from "./app/usecases/AskQuestionUseCase";
import { DeleteNoteUseCase } from "./app/usecases/DeleteNoteUseCase";
import { EvaluateRetrievalUseCase } from "./app/usecases/EvaluateRetrievalUseCase";
import { IndexNoteUseCase } from "./app/usecases/IndexNoteUseCase";
import { ListNotesUseCase } from "./app/usecases/ListNotesUseCase";
import { ReindexNotesUseCase } from "./app/usecases/ReindexNotesUseCase";
import { SearchNotesUseCase } from "./app/usecases/SearchNotesUseCase";
import { ViewNoteUseCase } from "./app/usecases/ViewNoteUseCase";
import { buildProgram } from "./cli/commands/registerCommands";
import { openDatabase } from "./infra/db/sqlite";
import { DeterministicEmbeddingService } from "./infra/indexing/DeterministicEmbeddingService";
import { SimpleChunker } from "./infra/indexing/SimpleChunker";
import { LocalGroundedChatService } from "./infra/llm/LocalGroundedChatService";
import { OpenAIChatService } from "./infra/openai/OpenAIChatService";
import { OpenAIEmbeddingService } from "./infra/openai/OpenAIEmbeddingService";
import { SqliteNoteRepository } from "./infra/repositories/SqliteNoteRepository";
import { loadConfig } from "./shared/config/env";
import { AppError } from "./shared/errors/AppError";

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const db = await openDatabase(config.dbPath);
  const noteRepository = new SqliteNoteRepository(db);
  await noteRepository.init();

  const chunker = new SimpleChunker();
  const { embeddingService, chatService } = buildAiServices(config);
  const indexNoteUseCase = new IndexNoteUseCase(chunker, embeddingService, noteRepository);
  const searchNotesUseCase = new SearchNotesUseCase(embeddingService, noteRepository);

  const program = buildProgram({
    addNoteUseCase: new AddNoteUseCase(noteRepository, indexNoteUseCase),
    askQuestionUseCase: new AskQuestionUseCase(searchNotesUseCase, chatService),
    evaluateRetrievalUseCase: new EvaluateRetrievalUseCase(searchNotesUseCase),
    listNotesUseCase: new ListNotesUseCase(noteRepository),
    viewNoteUseCase: new ViewNoteUseCase(noteRepository),
    deleteNoteUseCase: new DeleteNoteUseCase(noteRepository),
    reindexNotesUseCase: new ReindexNotesUseCase(noteRepository, indexNoteUseCase),
    searchNotesUseCase
  });

  await program.parseAsync(process.argv);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof AppError) {
    console.error(`Error [${error.code}]: ${error.message}`);
    process.exit(1);
  }

  if (error instanceof Error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }

  console.error("Unexpected error:", error);
  process.exit(1);
});

function buildAiServices(config: ReturnType<typeof loadConfig>) {
  if (config.provider === "local") {
    return {
      embeddingService: new DeterministicEmbeddingService(),
      chatService: new LocalGroundedChatService()
    };
  }

  const client = new OpenAI({
    apiKey: config.openaiApiKey
  });

  return {
    embeddingService: new OpenAIEmbeddingService(client, config.openaiEmbeddingModel),
    chatService: new OpenAIChatService(client, config.openaiChatModel)
  };
}
