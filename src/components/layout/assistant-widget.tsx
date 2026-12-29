"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Bot, Send, X } from "lucide-react";
import { toast } from "@heroui/react";
import { chatWithAssistant, fetchSuggestions } from "@/features/assistant/api";
import type { SafeListing } from "@/features/shared/types";
import { conditionLabel, formatBDT } from "@/lib/format";
import { PriceTag } from "@/components/ui/price-tag";
import { cn } from "@/lib/cn";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  listings?: SafeListing[];
}

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  // Suggestions are generated server-side from live listings so they always
  // match something; the payment question is the instant-render fallback.
  const [suggestions, setSuggestions] = useState<string[]>(["How does payment work?"]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", text: "Hi! I'm the Bechedaw Assistant. Ask me about items, prices or payments — or tap a suggestion below." },
  ]);

  useEffect(() => {
    let cancelled = false;
    void fetchSuggestions()
      .then((d) => {
        if (!cancelled && d.suggestions.length) setSuggestions(d.suggestions);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [messages, loading, open, reduceMotion]);

  useEffect(() => {
    const openAssistant = () => setOpen(true);
    window.addEventListener("bechedaw:open-assistant", openAssistant);
    return () => window.removeEventListener("bechedaw:open-assistant", openAssistant);
  }, []);

  const send = async (raw: string) => {
    const message = raw.trim();
    if (!message || loading) return;
    setMessages((m) => [...m, { role: "user", text: message }]);
    setInput("");
    setLoading(true);
    try {
      const data = await chatWithAssistant(message);
      setMessages((m) => [...m, { role: "assistant", text: data.reply, listings: data.listings }]);
    } catch {
      toast.danger("Assistant unavailable", { description: "Please try again in a moment." });
      setMessages((m) => [
        ...m,
        { role: "assistant", text: "Sorry, I couldn't reach the assistant just now. You can browse listings directly or try again shortly." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {open ? (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          aria-label="Bechedaw Assistant"
          className="flex h-[min(560px,calc(100dvh-7rem))] w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-line"
        >
          <header className="flex items-center gap-3 bg-ink px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-marigold text-ink">
              <Bot className="h-5 w-5" aria-hidden />
            </span>
            <div className="flex-1 leading-tight">
              <p className="font-heading font-semibold">Bechedaw Assistant</p>
              <p className="text-xs text-white/70">Ask about items or payments</p>
            </div>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-white/10">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-paper px-3 py-3">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm break-words whitespace-pre-line",
                    m.role === "user" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-white ring-1 ring-line",
                  )}
                >
                  <p>{m.text}</p>
                  {m.listings?.length ? (
                    <div className="mt-2 space-y-2">
                      {m.listings.map((l) => (
                        <Link key={l.id} href={`/listings/${l.id}`} onClick={() => setOpen(false)} className="block rounded-xl bg-paper p-3 ring-1 ring-line transition hover:ring-marigold">
                          <span className="flex items-center justify-between gap-2">
                            <span className="min-w-0 font-heading text-sm font-semibold break-words">{l.title}</span>
                            <PriceTag>{formatBDT(l.price)}</PriceTag>
                          </span>
                          <span className="mt-1 block text-xs break-words text-ink-soft">
                            {l.category} · {conditionLabel(l.condition)} · {l.location}
                          </span>
                          <span className="mt-1 block text-xs font-semibold text-pine">View details</span>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-ink-soft" role="status">
                <span className="flex gap-1" aria-hidden>
                  <span className="h-2 w-2 animate-bounce rounded-full bg-ink/50 [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-ink/50 [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-ink/50 [animation-delay:300ms]" />
                </span>
                Assistant is typing…
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5 px-3 pt-2">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => void send(s)} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium ring-1 ring-line hover:ring-marigold">
                {s}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex items-center gap-2 p-3"
          >
            <label className="sr-only" htmlFor="assistant-input">Ask the assistant</label>
            <input
              id="assistant-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about items or payments"
              maxLength={2000}
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 text-base outline-none focus:border-marigold focus:ring-2 focus:ring-marigold/40 sm:text-[15px]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-marigold font-semibold text-ink transition hover:bg-marigold-dark disabled:opacity-50"
            >
              <Send className="h-5 w-5" aria-hidden />
            </button>
          </form>
        </motion.section>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close Bechedaw Assistant" : "Open Bechedaw Assistant"}
        className="inline-flex h-14 items-center gap-2 rounded-full bg-ink pr-5 pl-4 font-heading font-semibold text-white shadow-xl transition hover:bg-ink-soft"
      >
        <span className="price-tag-shape inline-flex h-8 items-center bg-marigold pr-2.5 pl-2 text-ink">
          <Bot className="h-4.5 w-4.5" aria-hidden />
        </span>
        {open ? "Close" : "Ask AI"}
      </button>
    </div>
  );
}
