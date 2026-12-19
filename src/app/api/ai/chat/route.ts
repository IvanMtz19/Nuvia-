import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/data/supabase/server";
import {
  fetchAiMessages,
  fetchFinanceWorkspace,
  type FinanceWorkspaceData,
} from "@/lib/data/finance-service";
import {
  answerFinancialQueryDeterministically,
  buildFinancialContextSnapshot,
  extractPurchaseAmountFromQuestion,
  type FinancialContextSnapshot,
} from "@/lib/domain/ai-context";
import {
  executeNuviaAiToolCall,
  NUVIA_AI_TOOL_DECLARATIONS,
} from "@/lib/domain/ai-actions";
import { evaluatePurchase } from "@/lib/domain/purchase-evaluator";
import type { AiMessage, PurchaseEvaluationResult } from "@/lib/domain/types";

interface GeminiPart {
  text?: string;
  functionCall?: {
    name: string;
    args?: Record<string, unknown>;
  };
  functionResponse?: {
    name: string;
    response: Record<string, unknown>;
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      role?: string;
      parts?: GeminiPart[];
    };
  }>;
}

async function callGemini(
  apiKey: string,
  payload: Record<string, unknown>,
  timeoutMs: number
): Promise<GeminiResponse | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as GeminiResponse;
  } catch {
    return null;
  }
}

async function askGeminiWithTools(params: {
  supabase: SupabaseClient;
  workspace: FinanceWorkspaceData;
  question: string;
  history: AiMessage[];
  snapshot: FinancialContextSnapshot;
  purchaseEval: PurchaseEvaluationResult | null;
  apiKey: string;
}): Promise<{ text: string | null; actions: string[] }> {
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const contextPayload = params.snapshot.summary.hasData
    ? {
        today: todayIso,
        ...params.snapshot,
        ...(params.purchaseEval
          ? { purchaseEvaluation: params.purchaseEval }
          : {}),
      }
    : {
        today: todayIso,
        hasData: false,
        currency: params.snapshot.currency,
        accountsCount: params.workspace.accounts.length,
        message: "El usuario aún no tiene movimientos registrados.",
      };

  const systemInstruction = [
    "Eres Nuvia AI, el asistente financiero personal de Nuvia.",
    "Responde en español, con tono sereno, claro, preciso y accionable.",
    "Basa TODAS tus respuestas y planes únicamente en el contexto financiero real del usuario (JSON). Nunca inventes cifras, cuentas, presupuestos ni movimientos.",
    "REGLAS ESTRICTAS DE HERRAMIENTAS:",
    "1) MOVER DINERO ENTRE CUENTAS: Si el usuario pide mover o transferir dinero entre sus propias cuentas (ej. 'mueve $1,000 de efectivo a ahorro'), usa SIEMPRE `create_transfer`. NUNCA uses `create_transaction` para eso.",
    "2) PRESUPUESTO VS META: Un presupuesto limita gastos por categoría (`create_budget` usando `expenseCategories`). Si el usuario pide un presupuesto de compras sin especificar el monto límite, NO crees una meta de ahorro; propón un monto realista basado en su liquidez disponible (`availableBalance`) y pregúntale si lo guardas con `create_budget`. Usa `create_savings_goal` SOLO para objetivos de ahorro.",
    "3) CORREGIR O DESHACER: Si el usuario pide corregir, revertir, borrar o dejar como estaba un registro previo, usa `delete_transaction`, `update_transaction`, `delete_transfer`, `delete_savings_goal` o `delete_recurring_rule` con los `id` reales del contexto. NUNCA crees un movimiento nuevo para compensar un error.",
    "4) PLAN DE AHORRO CON APORTACIÓN PERIÓDICA: Si el usuario pide crear una meta con plan periódico (ej. 'hazme un plan para comprar X'), crea la meta con `create_savings_goal` y, si tiene cuentas activas (`accounts.length > 0`), programa la aportación periódica con `create_recurring_rule`.",
    `Contexto financiero real:\n${JSON.stringify(contextPayload)}`,
  ].join("\n\n");

  const baseContents: Array<{ role: string; parts: GeminiPart[] }> = [
    ...params.history.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    {
      role: "user",
      parts: [{ text: params.question }],
    },
  ];

  const firstResp = await callGemini(
    params.apiKey,
    {
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: baseContents,
      tools: [{ functionDeclarations: NUVIA_AI_TOOL_DECLARATIONS }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1500,
        thinkingConfig: { thinkingBudget: 0 },
      },
    },
    12000
  );

  const firstParts = firstResp?.candidates?.[0]?.content?.parts ?? [];
  const functionCalls = firstParts.filter((p) => Boolean(p.functionCall));

  if (functionCalls.length === 0) {
    const text = firstParts
      .map((p) => p.text ?? "")
      .join("")
      .trim();
    return { text: text || null, actions: [] };
  }

  // Execute tool calls securely on server
  const executedActions: string[] = [];
  const functionResponseParts: GeminiPart[] = [];

  for (const part of functionCalls) {
    const call = part.functionCall!;
    const result = await executeNuviaAiToolCall({
      supabase: params.supabase,
      workspace: params.workspace,
      name: call.name,
      args: call.args ?? {},
    });
    if (result.ok) {
      executedActions.push(result.label);
    }
    functionResponseParts.push({
      functionResponse: {
        name: call.name,
        response: { ok: result.ok, label: result.label, ...result.data },
      },
    });
  }

  // Ask Gemini to summarize the executed action + savings plan/advice
  const secondResp = await callGemini(
    params.apiKey,
    {
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [
        ...baseContents,
        { role: "model", parts: firstParts },
        { role: "user", parts: functionResponseParts },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1500,
        thinkingConfig: { thinkingBudget: 0 },
      },
    },
    10000
  );

  const secondText = secondResp?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (secondText) {
    return { text: secondText, actions: executedActions };
  }

  // Clean fallback if second call timed out
  return {
    text:
      executedActions.length > 0
        ? `Listo, ya lo dejé registrado en tu cuenta:\n${executedActions.map((a) => `• ${a}`).join("\n")}`
        : "No se pudo completar la acción solicitada.",
    actions: executedActions,
  };
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase no está configurado." },
        { status: 500 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Sesión no autenticada." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      message?: string;
      conversationId?: string | null;
    };
    const message = body.message?.trim();
    if (!message) {
      return NextResponse.json(
        { error: "El mensaje no puede estar vacío." },
        { status: 400 }
      );
    }

    const workspace = await fetchFinanceWorkspace(supabase);

    if (!workspace.preferences.allowAiDataAccess) {
      return NextResponse.json({
        conversationId: body.conversationId ?? null,
        answer:
          "El acceso de Nuvia AI a tus datos financieros está desactivado en Configuración → Privacidad. Actívalo cuando quieras que analice tus cuentas, proyecciones, presupuestos o metas.",
        mode: "deterministic",
        actions: [],
        persisted: false,
      });
    }

    const currency = workspace.profile?.currency ?? "MXN";
    const locale = workspace.profile?.locale ?? "es-MX";

    const snapshot = buildFinancialContextSnapshot({
      accounts: workspace.accounts,
      categories: workspace.categories,
      transactions: workspace.transactions,
      budgets: workspace.budgets,
      savingsGoals: workspace.savingsGoals,
      transfers: workspace.transfers,
      recurringRules: workspace.recurringRules,
      preferences: workspace.preferences,
      currency,
      locale,
    });

    const history = body.conversationId
      ? await fetchAiMessages(supabase, body.conversationId)
      : [];

    const detectedAmount = extractPurchaseAmountFromQuestion(message);
    const isPurchaseQuery =
      detectedAmount !== null &&
      /comprar|compra|permitirme|gastar|cuesta|vale/i.test(message);

    const purchaseEval = isPurchaseQuery
      ? evaluatePurchase({
          input: {
            itemName: "Compra consultada",
            amount: detectedAmount,
            categoryId: null,
            isEssential: false,
          },
          summary: snapshot.summary,
          budgets: workspace.budgets,
          categories: workspace.categories,
          transactions: workspace.transactions,
          savingsGoals: workspace.savingsGoals,
          monthlyRecurringTotal: snapshot.analysis.monthlyRecurringTotal,
          currency,
          locale,
        })
      : null;

    const geminiKey = process.env.GEMINI_API_KEY;
    let answer: string | null = null;
    let actions: string[] = [];
    let mode: "llm" | "deterministic" = "deterministic";

    if (geminiKey) {
      const llmResult = await askGeminiWithTools({
        supabase,
        workspace,
        question: message,
        history,
        snapshot,
        purchaseEval,
        apiKey: geminiKey,
      });
      if (llmResult.text) {
        answer = llmResult.text;
        actions = llmResult.actions;
        mode = "llm";
      }
    }

    if (!answer) {
      answer = answerFinancialQueryDeterministically(message, snapshot, {
        budgets: workspace.budgets,
        categories: workspace.categories,
        transactions: workspace.transactions,
        savingsGoals: workspace.savingsGoals,
      });
      mode = "deterministic";
    }

    let conversationId = body.conversationId ?? null;
    let persisted = true;

    if (!conversationId) {
      const title =
        message.length > 48 ? `${message.slice(0, 48)}...` : message;
      const { data: convData, error: convErr } = await supabase
        .from("ai_conversations")
        .insert({ user_id: user.id, title })
        .select("id")
        .single();

      if (convErr) {
        persisted = false;
      } else {
        conversationId = String(convData.id);
      }
    } else {
      await supabase
        .from("ai_conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", conversationId)
        .eq("user_id", user.id);
    }

    if (persisted && conversationId) {
      const { error: msgErr } = await supabase.from("ai_messages").insert([
        {
          conversation_id: conversationId,
          user_id: user.id,
          role: "user",
          content: message,
        },
        {
          conversation_id: conversationId,
          user_id: user.id,
          role: "assistant",
          content: answer,
        },
      ]);
      if (msgErr) persisted = false;
    }

    return NextResponse.json({
      conversationId,
      answer,
      mode,
      actions,
      persisted,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error procesando la consulta.",
      },
      { status: 500 }
    );
  }
}
