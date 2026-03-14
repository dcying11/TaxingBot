export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type SuggestedQuestion = {
  id: string;
  text: string;
};

export type ChatRequest = {
  message: string;
  conversationId?: string;
};

export type ChatResponse = {
  answer: string;
  conversationId: string;
};
