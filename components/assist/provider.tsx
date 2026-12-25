"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AssistBrief, AssistCard, AssistContext, ConversationSummary, ConversationView, StreamEvent } from "@/lib/assist/types";

type OpenOptions = { context?: AssistContext; prompt?: string };

type AssistApi = {
  open: boolean;
  setOpen: (open: boolean) => void;
  conversation: ConversationView | null;
  conversations: ConversationSummary[];
  offline: boolean;
  signedIn: boolean;
  busy: boolean;
  step: string | null;
  error: string | null;
  loginNeeded: boolean;
  openAssist: (options?: OpenOptions) => void;
  send: (text: string, context?: AssistContext) => Promise<void>;
  newSearch: () => Promise<void>;
  select: (id: string) => Promise<void>;
  forget: () => Promise<void>;
  confirm: (pendingActionId: string, decision: "confirm" | "decline") => Promise<void>;
  feedback: (messageId: string, value: "up" | "down") => Promise<void>;
  share: () => Promise<string | null>;
  updateBrief: (brief: AssistBrief) => Promise<void>;
  undoFavourite: (projectId: string) => Promise<void>;
  refresh: () => Promise<void>;
  setLoginNeeded: (value: boolean) => void;
};

const AssistContextValue = createContext<AssistApi | null>(null);

export function useAssist() {
  const value = useContext(AssistContextValue);
  if (!value) throw new Error("useAssist requires AssistProvider");
  return value;
}

const STORAGE = "truzo-assist-conversation";

export function AssistProvider({ children, initial }: { children: ReactNode; initial?: ConversationView | null }) {
  const [open, setOpen] = useState(false);
  const [conversation, setConversation] = useState<ConversationView | null>(initial ?? null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [offline, setOffline] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loginNeeded, setLoginNeeded] = useState(false);
  const conversationRef = useRef<ConversationView | null>(initial ?? null);
  const contextRef = useRef<AssistContext>({});
  const pendingPrompt = useRef<string | null>(null);

  const remember = useCallback((next: ConversationView | null) => {
    conversationRef.current = next;
    setConversation(next);
    if (next) sessionStorage.setItem(STORAGE, next.id);
  }, []);

  const loadList = useCallback(async () => {
    const response = await fetch("/api/assist/conversations");
    if (!response.ok) return [];
    const data = (await response.json()) as { conversations: ConversationSummary[]; offline: boolean; signedIn: boolean };
    setConversations(data.conversations);
    setOffline(data.offline);
    setSignedIn(data.signedIn);
    return data.conversations;
  }, []);

  const select = useCallback(async (id: string) => {
    const response = await fetch(`/api/assist/conversations/${id}`);
    if (!response.ok) return;
    const data = (await response.json()) as { conversation: ConversationView };
    remember(data.conversation);
  }, [remember]);

  const ensure = useCallback(async (context?: AssistContext) => {
    if (context) contextRef.current = context;
    if (conversationRef.current && !context) return conversationRef.current;
    if (conversationRef.current && context) {
      await fetch(`/api/assist/conversations/${conversationRef.current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context }),
      });
      return conversationRef.current;
    }
    const stored = sessionStorage.getItem(STORAGE);
    if (stored && !context) {
      const response = await fetch(`/api/assist/conversations/${stored}`);
      if (response.ok) {
        const data = (await response.json()) as { conversation: ConversationView };
        remember(data.conversation);
        return data.conversation;
      }
    }
    const list = await loadList();
    if (list[0] && !context) {
      await select(list[0].id);
      return conversationRef.current;
    }
    const created = await fetch("/api/assist/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context: context ?? {} }),
    });
    if (!created.ok) return null;
    const data = (await created.json()) as { conversation: ConversationView };
    remember(data.conversation);
    await loadList();
    return data.conversation;
  }, [loadList, remember, select]);

  useEffect(() => {
    void (async () => {
      const list = await loadList();
      const stored = sessionStorage.getItem(STORAGE);
      if (initial) {
        remember(initial);
        return;
      }
      if (stored && list.some((item) => item.id === stored)) {
        await select(stored);
      } else if (list[0]) {
        await select(list[0].id);
      }
    })();
  }, [initial, loadList, remember, select]);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<OpenOptions>).detail ?? {};
      setOpen(true);
      void (async () => {
        await ensure(detail.context);
        if (detail.prompt) pendingPrompt.current = detail.prompt;
      })();
    };
    window.addEventListener("open-assist", onOpen);
    return () => window.removeEventListener("open-assist", onOpen);
  }, [ensure]);

  const send = useCallback(async (text: string, context?: AssistContext) => {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setError(null);
    setStep("Thinking…");
    const current = await ensure(context ?? contextRef.current);
    if (!current) {
      setBusy(false);
      setStep(null);
      return;
    }
    const userMessage = {
      id: `local-${Date.now()}`,
      role: "user" as const,
      content: message,
      cards: [] as AssistCard[],
      feedback: null,
      createdAt: new Date().toISOString(),
    };
    const draft = {
      id: `draft-${Date.now()}`,
      role: "assistant" as const,
      content: "",
      cards: [] as AssistCard[],
      feedback: null,
      createdAt: new Date().toISOString(),
    };
    remember({ ...current, messages: [...current.messages, userMessage, draft] });
    try {
      const response = await fetch("/api/assist/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: current.id, message, context: context ?? contextRef.current }),
      });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string; login?: boolean };
        setError(data.error ?? "Truzo Assist could not reply.");
        if (data.login) setLoginNeeded(true);
        remember(current);
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as StreamEvent;
          if (event.type === "meta") setOffline(event.offline);
          if (event.type === "step") setStep(event.text);
          if (event.type === "error") {
            setError(event.message);
            if (event.login) setLoginNeeded(true);
          }
          if (event.type === "text" || event.type === "card") {
            const live = conversationRef.current;
            if (!live) continue;
            const messages = live.messages.slice();
            const last = messages[messages.length - 1];
            if (last?.role === "assistant") {
              messages[messages.length - 1] = {
                ...last,
                content: event.type === "text" ? last.content + event.delta : last.content,
                cards: event.type === "card"
                  ? event.card.kind === "matches"
                    ? [...last.cards.filter((card) => card.kind !== "matches"), event.card]
                    : [...last.cards, event.card]
                  : last.cards,
              };
            }
            remember({ ...live, messages });
          }
          if (event.type === "state") remember(event.conversation);
        }
      }
      await loadList();
    } catch {
      setError("Truzo Assist could not reply. Please try again.");
    } finally {
      setBusy(false);
      setStep(null);
      contextRef.current = {};
    }
  }, [busy, ensure, loadList, remember]);

  const openAssist = useCallback((options: OpenOptions = {}) => {
    setOpen(true);
    void (async () => {
      await ensure(options.context);
      if (options.prompt) {
        pendingPrompt.current = options.prompt;
      }
    })();
  }, [ensure]);

  useEffect(() => {
    if (!open || !pendingPrompt.current || busy) return;
    const prompt = pendingPrompt.current;
    pendingPrompt.current = null;
    void send(prompt, contextRef.current);
  }, [open, busy, send, conversation]);

  const newSearch = useCallback(async () => {
    const response = await fetch("/api/assist/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fresh: true }),
    });
    if (!response.ok) return;
    const data = (await response.json()) as { conversation: ConversationView };
    remember(data.conversation);
    await loadList();
  }, [loadList, remember]);

  const forget = useCallback(async () => {
    const current = conversationRef.current;
    if (!current) return;
    await fetch(`/api/assist/conversations/${current.id}`, { method: "DELETE" });
    sessionStorage.removeItem(STORAGE);
    remember(null);
    const list = await loadList();
    if (list[0]) await select(list[0].id);
    else await newSearch();
  }, [loadList, newSearch, remember, select]);

  const confirm = useCallback(async (pendingActionId: string, decision: "confirm" | "decline") => {
    const response = await fetch("/api/assist/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pendingActionId, decision }),
    });
    const data = (await response.json().catch(() => ({}))) as { conversation?: ConversationView; error?: string; login?: boolean };
    if (data.login) setLoginNeeded(true);
    if (data.error) setError(data.error);
    if (data.conversation) remember(data.conversation);
  }, [remember]);

  const feedback = useCallback(async (messageId: string, value: "up" | "down") => {
    const current = conversationRef.current;
    if (!current) return;
    const response = await fetch(`/api/assist/conversations/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback: { messageId, value } }),
    });
    if (!response.ok) return;
    const data = (await response.json()) as { conversation: ConversationView };
    remember(data.conversation);
  }, [remember]);

  const share = useCallback(async () => {
    const current = conversationRef.current;
    if (!current) return null;
    const response = await fetch(`/api/assist/conversations/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ share: true }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { conversation: ConversationView; shareUrl: string | null };
    remember(data.conversation);
    return data.shareUrl;
  }, [remember]);

  const updateBrief = useCallback(async (brief: AssistBrief) => {
    const current = await ensure();
    if (!current) return;
    const response = await fetch(`/api/assist/conversations/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brief }),
    });
    if (!response.ok) return;
    const data = (await response.json()) as { conversation: ConversationView };
    remember(data.conversation);
    await loadList();
  }, [ensure, loadList, remember]);

  const undoFavourite = useCallback(async (projectId: string) => {
    const current = conversationRef.current;
    if (!current) return;
    const response = await fetch(`/api/assist/conversations/${current.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ undoFavourite: projectId }),
    });
    if (!response.ok) return;
    const data = (await response.json()) as { conversation: ConversationView };
    remember(data.conversation);
  }, [remember]);

  const refresh = useCallback(async () => {
    const list = await loadList();
    const id = conversationRef.current?.id ?? sessionStorage.getItem(STORAGE);
    if (id && list.some((item) => item.id === id)) await select(id);
    else if (list[0]) await select(list[0].id);
  }, [loadList, select]);

  const openFromEvent = useCallback((options: OpenOptions = {}) => openAssist(options), [openAssist]);

  const value = useMemo(
    () => ({ open, setOpen, conversation, conversations, offline, signedIn, busy, step, error, loginNeeded, openAssist: openFromEvent, send, newSearch, select, forget, confirm, feedback, share, updateBrief, undoFavourite, refresh, setLoginNeeded }),
    [open, conversation, conversations, offline, signedIn, busy, step, error, loginNeeded, openFromEvent, send, newSearch, select, forget, confirm, feedback, share, updateBrief, undoFavourite, refresh],
  );
  return <AssistContextValue.Provider value={value}>{children}</AssistContextValue.Provider>;
}

export function openAssist(detail: OpenOptions = {}) {
  window.dispatchEvent(new CustomEvent("open-assist", { detail }));
}
