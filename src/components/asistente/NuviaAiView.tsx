"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  History,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { AiConversation, AiMessage } from "@/lib/domain/types";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  deleteAiConversation,
  fetchAiConversations,
  fetchAiMessages,
} from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ModalDialog";

const SUGGESTED_PROMPTS = [
  "¿Cuánto dinero tengo disponible?",
  "Agrega un gasto recurrente de Gym por $500 el día 21",
  "Crea una meta de ahorro de $15,000 a 6 meses y hazme un plan",
  "¿Puedo permitirme comprar algo de $3,000?",
  "¿En qué gasto más este mes?",
  "¿Cómo puedo mejorar mis finanzas?",
];

export function NuviaAiView({ aiLlmEnabled }: { aiLlmEnabled: boolean }) {
  const { data } = useFinanceWorkspace();

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AiConversation | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data?.userId) return;

    fetchAiConversations(supabase, data.userId)
      .then((list) => {
        if (!active) return;
        setConversations(list);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [data?.userId]);

  useEffect(() => {
    if (messages.length === 0 && !sending) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, sending, activeConvId]);

  async function selectConversation(convId: string) {
    setActiveConvId(convId);
    setHistoryOpen(false);
    setPromptsOpen(false);
    setError(null);
    setLoadingMessages(true);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setLoadingMessages(false);
      return;
    }

    try {
      const msgs = await fetchAiMessages(supabase, convId);
      setMessages(msgs);
    } catch {
      setError("No se pudo cargar el historial de esta conversación.");
    } finally {
      setLoadingMessages(false);
    }
  }

  function startNewConversation() {
    setActiveConvId(null);
    setMessages([]);
    setHistoryOpen(false);
    setPromptsOpen(false);
    setError(null);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);
    setPromptsOpen(false);
    setInput("");

    const optimisticUserMsg: AiMessage = {
      id: `temp-u-${crypto.randomUUID()}`,
      conversationId: activeConvId ?? "pending",
      role: "user",
      content: trimmed,
      createdAt: "",
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          message: trimmed,
          conversationId: activeConvId,
        }),
      });

      const payload = (await res.json()) as {
        conversationId?: string | null;
        answer?: string;
        actions?: string[];
        error?: string;
      };

      if (!res.ok || !payload.answer) {
        throw new Error(
          payload.error ?? "No se pudo obtener respuesta de Nuvia AI."
        );
      }

      const nextConvId = payload.conversationId ?? activeConvId;
      if (nextConvId && nextConvId !== activeConvId) {
        setActiveConvId(nextConvId);
        const supabase = createSupabaseBrowserClient();
        if (supabase && data?.userId) {
          const updatedConvs = await fetchAiConversations(
            supabase,
            data.userId
          );
          setConversations(updatedConvs);
        }
      }

      const actionPrefix =
        payload.actions && payload.actions.length > 0
          ? `✓ ${payload.actions.join("\n✓ ")}\n\n`
          : "";

      const assistantMsg: AiMessage = {
        id: `temp-a-${crypto.randomUUID()}`,
        conversationId: nextConvId ?? "pending",
        role: "assistant",
        content: `${actionPrefix}${payload.answer}`,
        createdAt: "",
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al consultar Nuvia AI."
      );
    } finally {
      setSending(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await sendMessage(input);
  }

  async function handleConfirmDeleteConv() {
    if (!deleteTarget || !data?.userId) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    try {
      await deleteAiConversation(supabase, data.userId, deleteTarget.id);
      setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      if (activeConvId === deleteTarget.id) {
        startNewConversation();
      }
      setDeleteTarget(null);
    } catch {
      setError("No se pudo eliminar la conversación.");
    }
  }

  const activeConvTitle =
    conversations.find((c) => c.id === activeConvId)?.title ?? null;

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Nuvia AI"
        subtitle="Tu asistente financiero con contexto real de tus cuentas, gastos y metas"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-muted sm:inline-flex">
              <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
              {aiLlmEnabled ? "IA conectada" : "Motor local"}
            </span>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink shadow-[var(--shadow-card-flat)] transition-colors hover:bg-soft/60"
            >
              <History className="size-3.5 text-primary" aria-hidden="true" />
              <span>Historial ({conversations.length})</span>
            </button>
            <button
              type="button"
              onClick={startNewConversation}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white shadow-[var(--shadow-card-flat)] transition-colors hover:bg-forest"
            >
              <MessageSquarePlus className="size-3.5" aria-hidden="true" />
              <span>Nuevo chat</span>
            </button>
          </div>
        }
      />

      {data?.pendingMigration0002 ? (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800"
        >
          Para guardar el historial de conversaciones en Supabase, ejecuta{" "}
          <code>supabase/migrations/0002_phase2_complete.sql</code> en tu SQL
          Editor.
        </div>
      ) : null}

      {/* Contenedor principal de chat a pantalla completa, con scroll interno y barra fija abajo */}
      <Card
        elevation="base"
        className="relative flex h-[calc(100dvh-13.5rem)] min-h-[440px] flex-col overflow-hidden p-0 lg:h-[calc(100dvh-10.5rem)]"
      >
        {activeConvTitle ? (
          <div className="flex items-center justify-between border-b border-border-subtle bg-elevated/80 px-4 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p className="truncate text-xs font-semibold text-ink">
                {activeConvTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={startNewConversation}
              className="shrink-0 text-xs font-medium text-primary hover:underline"
            >
              Nuevo chat
            </button>
          </div>
        ) : null}

        {/* Área de mensajes con scroll independiente */}
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
          {loadingMessages ? (
            <div className="flex h-full items-center justify-center">
              <div className="inline-flex items-center gap-2 text-sm text-muted">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>Cargando conversación...</span>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-6 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-soft text-primary shadow-[var(--shadow-card-flat)]">
                <Sparkles className="size-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-semibold text-ink">
                ¿En qué te ayudo hoy?
              </h2>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-muted sm:text-sm">
                Pregunta sobre tu saldo, registra movimientos o arma un plan de
                ahorro con tus datos reales.
              </p>

              <div className="mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-full border border-border bg-elevated px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-primary/30 hover:bg-soft hover:text-primary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex items-end gap-2.5",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" ? (
                    <span className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-soft text-primary sm:flex">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                  <div
                    className={cn(
                      "max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%]",
                      msg.role === "user"
                        ? "rounded-br-md bg-primary text-white shadow-[var(--shadow-card-flat)]"
                        : "rounded-bl-md border border-border-subtle bg-elevated text-ink"
                    )}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {sending ? (
                <div className="flex items-end gap-2.5">
                  <span className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-soft text-primary sm:flex">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-border-subtle bg-elevated px-4 py-3 text-sm text-muted">
                    <Loader2
                      className="size-4 animate-spin text-primary"
                      aria-hidden="true"
                    />
                    <span>Pensando...</span>
                  </div>
                </div>
              ) : null}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Sugerencias rápidas colapsables cuando ya hay chat activo */}
        <AnimatePresence>
          {promptsOpen && messages.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-border-subtle bg-elevated/90 px-4 py-2.5"
            >
              <div className="no-scrollbar flex gap-2 overflow-x-auto">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-soft hover:text-primary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {error ? (
          <div
            role="alert"
            className="mx-4 mb-2 rounded-xl border border-expense/30 bg-expense-soft px-3.5 py-2 text-xs text-expense sm:mx-6"
          >
            {error}
          </div>
        ) : null}

        {/* Barra de respuesta siempre fija abajo */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-border-subtle bg-surface px-3 py-3 sm:gap-3 sm:px-5"
        >
          {messages.length > 0 ? (
            <button
              type="button"
              onClick={() => setPromptsOpen((prev) => !prev)}
              aria-label="Mostrar sugerencias"
              title="Sugerencias rápidas"
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                promptsOpen
                  ? "border-primary/30 bg-soft text-primary"
                  : "border-border bg-elevated text-muted hover:text-ink"
              )}
            >
              <Lightbulb className="size-4" aria-hidden="true" />
            </button>
          ) : null}

          <label htmlFor="ai-input" className="sr-only">
            Escribe tu consulta financiera
          </label>
          <input
            id="ai-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe tu consulta o pide registrar un movimiento..."
            className="min-h-10 flex-1 rounded-xl border border-border bg-elevated px-3.5 text-sm text-ink placeholder:text-muted focus:border-primary/40 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Enviar consulta"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-forest disabled:opacity-50"
          >
            <Send className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </form>
      </Card>

      {/* Drawer deslizable de historial de conversaciones */}
      <AnimatePresence>
        {historyOpen ? (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Historial de conversaciones"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setHistoryOpen(false)}
              className="fixed inset-0 bg-forest-deep/45 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{
                type: "spring",
                stiffness: 360,
                damping: 36,
                mass: 0.85,
              }}
              className="relative z-10 flex h-full w-80 max-w-[88vw] flex-col border-l border-border-subtle bg-surface shadow-2xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-border-subtle px-4">
                <div className="flex items-center gap-2">
                  <History
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-sm font-semibold text-ink">
                    Conversaciones ({conversations.length})
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar historial"
                  onClick={() => setHistoryOpen(false)}
                  className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-ink"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div className="p-3">
                <button
                  type="button"
                  onClick={startNewConversation}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-forest"
                >
                  <MessageSquarePlus className="size-4" aria-hidden="true" />
                  <span>Nueva conversación</span>
                </button>
              </div>

              <div className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
                {conversations.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs text-muted">
                    Tus conversaciones guardadas aparecerán aquí.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {conversations.map((conv) => (
                      <li
                        key={conv.id}
                        className={cn(
                          "group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors",
                          activeConvId === conv.id
                            ? "bg-soft font-semibold text-primary"
                            : "text-ink hover:bg-elevated"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => void selectConversation(conv.id)}
                          className="min-w-0 flex-1 truncate text-left"
                        >
                          {conv.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(conv)}
                          aria-label={`Eliminar conversación ${conv.title}`}
                          className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted opacity-75 hover:bg-expense-soft hover:text-expense hover:opacity-100"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteConv}
        title="Eliminar conversación"
        message={`¿Seguro que quieres eliminar "${deleteTarget?.title ?? ""}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        destructive
      />
    </div>
  );
}
