import { api } from "@/lib/api-client";
import type { AssistantReply } from "@/features/shared/types";

export function chatWithAssistant(message: string) {
  return api.post<AssistantReply>("/assistant/chat", { message }, false);
}
