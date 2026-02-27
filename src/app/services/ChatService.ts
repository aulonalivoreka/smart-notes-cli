export interface ChatTurn {
  role: "system" | "user";
  content: string;
}

export interface ChatService {
  streamResponse(input: {
    messages: ChatTurn[];
    onToken: (token: string) => void | Promise<void>;
  }): Promise<void>;
}
