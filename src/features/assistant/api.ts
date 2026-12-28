import { api } from "@/lib/api-client";
import type { AssistantReply } from "@/features/shared/types";

export function fetchSuggestions() {
  return api.get<{ suggestions: string[] }>("/assistant/suggestions", undefined, false);
}

export function chatWithAssistant(message: string) {
  return api.post<AssistantReply>("/assistant/chat", { message }, false);
}
