"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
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
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AiConversation | null>(null);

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

  async function selectConversation(convId: string) {
    setActiveConvId(convId);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    try {
      const msgs = await fetchAiMessages(supabase, convId);
      setMessages(msgs);
    } catch {
      setError("No se pudo cargar el historial de esta conversación.");
    }
  }

  function startNewConversation() {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);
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

  return (
    <>
      <PageHeader
        title="Nuvia AI"
        subtitle="Consulta tus finanzas reales con respuestas fundamentadas y memoria de conversaciones"
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            {aiLlmEnabled
              ? "LLM conectado en servidor"
              : "Motor determinista local"}
          </span>
        }
      />

      {data?.pendingMigration0002 ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800"
        >
          Para guardar el historial de conversaciones en Supabase, ejecuta{" "}
          <code>supabase/migrations/0002_phase2_complete.sql</code> en tu SQL
          Editor.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Historial de conversaciones */}
        <Card className="flex flex-col p-4 lg:col-span-4">
          <button
            type="button"
            onClick={startNewConversation}
            className="mb-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
          >
            <MessageSquarePlus className="size-4" aria-hidden="true" />
            <span>Nueva conversación</span>
          </button>

          <p className="mb-2 px-1 text-xs font-medium text-muted">
            Historial ({conversations.length})
          </p>

          {conversations.length === 0 ? (
            <p className="px-1 py-4 text-xs text-muted">
              Tus conversaciones guardadas aparecerán aquí.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => (
                <li
                  key={conv.id}
                  className={cn(
                    "group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors",
                    activeConvId === conv.id
                      ? "bg-soft text-primary font-medium"
                      : "text-ink hover:bg-background"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => selectConversation(conv.id)}
                    className="min-w-0 flex-1 truncate text-left"
                  >
                    {conv.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(conv)}
                    aria-label={`Eliminar conversación ${conv.title}`}
                    className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted opacity-70 hover:bg-expense/10 hover:text-expense hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Área de chat */}
        <Card className="flex min-h-[540px] flex-col p-0 lg:col-span-8">
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-soft text-primary">
                  <Sparkles className="size-6" aria-hidden="true" />
                </div>
                <h2 className="text-base font-semibold text-ink">
                  Pregunta sobre tus finanzas reales
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted">
                  Nuvia AI consulta tus cuentas, movimientos, presupuestos,
                  gastos recurrentes y metas desde el servidor.
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-soft hover:text-primary"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed",
                      msg.role === "user"
                        ? "bg-primary text-white"
                        : "border border-border bg-background text-ink"
                    )}
                  >
                    {msg.content}
                  </div>
                </div>
              ))
            )}

            {sending ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-background px-4 py-3 text-sm text-muted">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Pensando...</span>
                </div>
              </div>
            ) : null}
          </div>

          {error ? (
            <div
              role="alert"
              className="mx-6 mb-3 rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2 text-xs text-expense"
            >
              {error}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-3 border-t border-border/70 p-4"
          >
            <label htmlFor="ai-input" className="sr-only">
              Escribe tu consulta financiera
            </label>
            <input
              id="ai-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ej. ¿Cuánto gasté este mes o cómo van mis presupuestos?"
              className="min-h-11 flex-1 rounded-xl border border-border bg-background px-4 text-sm text-ink"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Enviar consulta"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <Send className="size-4" aria-hidden="true" />
              <span>Enviar</span>
            </button>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteConv}
        title="Eliminar conversación"
        message={`¿Seguro que deseas eliminar "${deleteTarget?.title}"?`}
        confirmLabel="Eliminar"
      />
    </>
  );
}
