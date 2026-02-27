import { RetrievedChunk } from "../../domain/indexing/NoteIndex";
import { AppError } from "../../shared/errors/AppError";
import { buildGroundedMessages } from "../prompts/buildGroundedPrompt";
import { ChatService } from "../services/ChatService";
import { SearchNotesUseCase } from "./SearchNotesUseCase";

export interface AskQuestionResult {
  question: string;
  sources: RetrievedChunk[];
}

export class AskQuestionUseCase {
  constructor(
    private readonly searchNotesUseCase: SearchNotesUseCase,
    private readonly chatService: ChatService
  ) {}

  async execute(input: {
    question: string;
    topK: number;
    minScore?: number;
    dedupByNote?: boolean;
    onRetrieved?: (sources: RetrievedChunk[]) => void | Promise<void>;
    onToken: (token: string) => void | Promise<void>;
  }): Promise<AskQuestionResult> {
    const question = input.question.trim();
    if (!question) {
      throw new AppError("Question cannot be empty", "VALIDATION_ERROR");
    }

    const search = await this.searchNotesUseCase.execute({
      query: question,
      topK: input.topK,
      minScore: input.minScore,
      dedupByNote: input.dedupByNote
    });

    const { systemPrompt, userPrompt } = buildGroundedMessages({
      question,
      matches: search.matches
    });

    if (input.onRetrieved) {
      await input.onRetrieved(search.matches);
    }

    await this.chatService.streamResponse({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      onToken: input.onToken
    });

    return {
      question,
      sources: search.matches
    };
  }
}
