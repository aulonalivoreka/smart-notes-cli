import OpenAI from "openai";
import { ChatService, ChatTurn } from "../../app/services/ChatService";

export class OpenAIChatService implements ChatService {
  constructor(
    private readonly client: OpenAI,
    private readonly modelName = "gpt-4.1-mini"
  ) {}

  async streamResponse(input: {
    messages: ChatTurn[];
    onToken: (token: string) => void | Promise<void>;
  }): Promise<void> {
    const stream = await this.client.chat.completions.create({
      model: this.modelName,
      messages: input.messages,
      stream: true,
      temperature: 0.2
    });

    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content;
      if (token) {
        await input.onToken(token);
      }
    }
  }
}
