import { ChatService, ChatTurn } from "../../app/services/ChatService";

export class LocalGroundedChatService implements ChatService {
  async streamResponse(input: {
    messages: ChatTurn[];
    onToken: (token: string) => void | Promise<void>;
  }): Promise<void> {
    const userMessage = input.messages.find((message) => message.role === "user")?.content ?? "";
    const contextLines = extractContextLines(userMessage);

    let answer: string;
    if (contextLines.length === 0) {
      answer = "I do not know based on the current notes context.";
    } else {
      const summary = contextLines.slice(0, 3).join(" ");
      answer = `Based on your notes: ${summary}`;
    }

    const tokens = answer.split(/(\s+)/).filter((token) => token.length > 0);
    for (const token of tokens) {
      await input.onToken(token);
    }
  }
}

function extractContextLines(userPrompt: string): string[] {
  const contextIndex = userPrompt.indexOf("Context:\n");
  const instructionsIndex = userPrompt.indexOf("\n\nInstructions:");

  if (contextIndex === -1 || instructionsIndex === -1 || instructionsIndex <= contextIndex) {
    return [];
  }

  const contextBlock = userPrompt
    .slice(contextIndex + "Context:\n".length, instructionsIndex)
    .trim();

  if (!contextBlock || contextBlock === "(no context retrieved)") {
    return [];
  }

  return contextBlock
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("["));
}
