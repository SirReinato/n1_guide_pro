# Goldfish Annotated Review Report

**Status:** resolved  
**Target:** `00-anything/01 - telemetria telegram 2026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md` (`1-244`)

## Prioritized Findings & AI Suggestions

### [B1] [`egm-zoom-out / egm-design / egm-implementation-readiness / egm-codebase-details`] - Severity: Blocker
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L69-L73](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L69-L73), [L127-L133](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L127-L133), [L227-L228](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L227-L228)
*   **Discrepancy Description:** `src/lib/supabaseAdmin.js` faz fallback para `NEXT_PUBLIC_SUPABASE_ANON_KEY` quando `SUPABASE_SERVICE_ROLE_KEY` não existe — logo `adminClient` não fica `null`. Com RLS sem políticas públicas, `SELECT` retorna vazio sem lançar erro e `upsert` retorna `{ error }` (`42501`), causando `sendMessage` duplicados.
*   **Rationale:** Confirmado em `src/lib/supabaseAdmin.js` linha 5.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Exigir verificação explícita `Boolean(adminClient && process.env.SUPABASE_SERVICE_ROLE_KEY)`, checagem de `{ error }` do Supabase JS e flag `messageSent` para impedir duplicação no fallback.
*   ***Proposed Edit:***
    *   Location: Parte 4 (Passo 4.1) e Parte 5 (Teste 4)
    *   Change: Documentar `import { adminClient } from "./supabaseAdmin"`, checar `Boolean(adminClient && process.env.SUPABASE_SERVICE_ROLE_KEY)` e verificar `{ data, error }` + `messageSent` antes de disparar fallback.

### [B2] [`egm-zoom-out / egm-design / egm-implementation-readiness / egm-codebase-details`] - Severity: Blocker
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L197-L204](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L197-L204)
*   **Discrepancy Description:** `PostScreen` recebe `{ id, nome, descricao, passo_a_passo }` (não existe `manual.id` nem `manual.titulo`). `AssistenteIA` usa o estado `problema` (não existe `pergunta`) e possui um segundo envio em `handleRefinar(textoAdicional)`.
*   **Rationale:** Evita `ReferenceError` em tempo de execução.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Alinhar os nomes exatos das props/estados do código real (`id`, `nome`, `problema`, `handleRefinar`).
*   ***Proposed Edit:***
    *   Location: Parte 4 — Passo 4.5, itens 3 e 5
    *   Change: Substituir `manual.id` / `manual.titulo` por `{ id, title: nome }`, substituir `pergunta` por `problema` e incluir o envio em `handleRefinar`.

### [B3] [`egm-zoom-out / egm-comprehension / egm-design / egm-implementation-readiness`] - Severity: Blocker
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L129-L132](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L129-L132), [L151-L168](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L151-L168), [L194-L198](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L194-L198)
*   **Discrepancy Description:** No React, o `useEffect` filho (`PostScreen`) roda antes do pai (`_app.js`). Ao abrir `/posts/[id]` direto, `article_view` e `session_start` disputam a criação da sessão, podendo perder `device`/`referrer` ou disparar 2 `sendMessage`.
*   **Rationale:** Viola a regra de 1 mensagem por sessão.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Anexar `device` e `referrer` automaticamente quando qualquer evento cria a sessão no cliente, serializar disparos no cliente com fila de Promises e usar inserção atômica (`INSERT ... ON CONFLICT DO NOTHING` / `upsert`) no servidor.
*   ***Proposed Edit:***
    *   Location: Passo 4.1 e Passo 4.3
    *   Change: Documentar fila sequencial de Promises no `clientTelemetry.js`, envio de `device`/`referrer` na criação da sessão por qualquer evento e eleição de escritor único no Supabase.

### [B4] [`egm-comprehension / egm-structural / egm-design / egm-implementation-readiness / egm-style`] - Severity: Blocker
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L101-L104](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L101-L104), [L133](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L133)
*   **Discrepancy Description:** Falta o template HTML exato do Telegram (consolidado e fallback), fuso horário (`America/Sao_Paulo`), e truncamento seguro que não corte tags HTML (`<b>`) ou entidades (`&amp;`).
*   **Rationale:** Sem o template, implementações independentes divergem e um corte bruto causa `400: can't parse entities`.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Incluir o template HTML completo (consolidado e fallback), formatação de data em `America/Sao_Paulo` e limites por campo antes de montar o HTML.
*   ***Proposed Edit:***
    *   Location: Passo 4.1
    *   Change: Adicionar subseção com template HTML consolidado, formato fallback e regra de truncamento pré-HTML + fallback texto puro caso exceda 3900 caracteres.

### [B5] [`egm-comprehension / egm-structural / egm-design / egm-implementation-readiness / egm-codebase-details / egm-style`] - Severity: Blocker
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L105-L145](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L105-L145), [L194-L204](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L194-L204)
*   **Discrepancy Description:** `titulo` vs `title`, ausência de `update` no Supabase após `editMessageText`, valores de `vote.tipo` não especificados, `routeChangeComplete` sem função definida e `feedback` como objeto único sobrescrevendo envios repetidos.
*   **Rationale:** Deixa o contrato entre cliente e servidor incompleto.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Padronizar `title`, persistir `payload` e `updated_at` também após `editMessageText`, trocar `feedback` para array `feedbacks` (cap 5), definir tabela de contrato dos 7 eventos e esclarecer `routeChangeComplete`.
*   ***Proposed Edit:***
    *   Location: Passos 4.1, 4.2 e 4.5
    *   Change: Incluir tabela de Contrato dos 7 Eventos, atualizar JSONB para `feedbacks: []` e explicitar `update` no Supabase após `editMessageText`.

### [B6] [`egm-zoom-out / egm-comprehension / egm-design / egm-implementation-readiness / egm-style`] - Severity: Blocker
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L128](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L128)
*   **Discrepancy Description:** `"Limpar sessões com updated_at > 7 dias atrás"` tem operador invertido (`>` apagaria sessões recentes) e limpeza unawaited pode ser encerrada pelo Vercel Serverless.
*   **Rationale:** Risco de perda de dados ativos.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Justification:*** Corrigir para `updated_at < NOW() - INTERVAL '7 days'` (`.lt("updated_at", cutoffIso)`) executado apenas na criação de nova sessão com `Promise.allSettled` aguardado.
*   ***Proposed Edit:***
    *   Location: Passo 4.1, item 4 (e remover índice desnecessário na Parte 3 se optado por minimalismo, ou manter com justificativa)
    *   Change: Corrigir operador SQL e restringir limpeza à criação de sessão com `await`/`Promise.allSettled`.

### [M1] [`egm-comprehension / egm-structural / egm-design / egm-implementation-readiness / egm-codebase-details`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L149-L168](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L149-L168)
*   **Discrepancy Description:** Falta declarar a assinatura exportada de `enviarEventoTelemetria(eventType, data)` e o fallback `localStorage -> sessionStorage -> memória` com `try/catch`.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Documentar ambas as funções exportadas (`iniciarSessaoTelemetria(path)` e `enviarEventoTelemetria(eventType, data = {})`) e o `try/catch` de storage.

### [M2] [`egm-comprehension / egm-structural / egm-design / egm-implementation-readiness / egm-style`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L84](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L84), [L138-L146](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L138-L146)
*   **Discrepancy Description:** Falta código HTTP `400` para payload inválido, `bodyParser: { sizeLimit: "16kb" }`, limites de caracteres por campo em `data`, injeção de `path` em todos os eventos e alinhamento de responsabilidade do filtro de bots.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Especificar `400 { error }`, `sizeLimit: "16kb"`, limites por campo e injeção automática de `path` no `clientTelemetry.js`.

### [M3] [`egm-design / egm-implementation-readiness`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L131](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L131)
*   **Discrepancy Description:** Falta tratamento quando `editMessageText` retorna `message to edit not found` ou `message can't be edited`.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Documentar fallback para `sendMessage` e atualização do novo `telegram_message_id` no Supabase.

### [M4] [`egm-codebase-details / egm-comprehension`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L191-L194](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L191-L194)
*   **Discrepancy Description:** `pages/_app.js` possui `if (isAdminRoute) return (...)` antes do layout público; colocar `useEffect` depois violaria Rules of Hooks.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Instruir declarar `useEffect` antes do `if (isAdminRoute)`, verificando `if (isAdminRoute) return;` dentro do hook e limpando `router.events.off(...)`.

### [M5] [`egm-comprehension / egm-design / egm-implementation-readiness / egm-style`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L171-L186](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L171-L186), [L195-L196](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L195-L196)
*   **Discrepancy Description:** Comportamentos do `CartaoContribuicao` (formulário vazio, tempo de fechamento, `Escape`, checagem dentro do `setTimeout`, tokens de `theme.js`, posicionamento/texto do botão na Home) estavam indefinidos.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Definir validação de ao menos 1 campo preenchido, fechamento em `1800ms`, suporte a `Escape`, checagem de flag dentro do `setTimeout`, tokens de `src/theme/theme.js` e texto/local exato do botão em `HomeScreen`.

### [M6] [`egm-comprehension / egm-codebase-details`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L127](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L127), [L197-L200](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L197-L200)
*   **Discrepancy Description:** Contrato de importação de `adminClient` (`export const adminClient`) e posição exata dos disparos em `PostScreen` (`article_view` fora/dentro do guard, `copy_ticket` dentro de `.then()` do clipboard).
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Explicitar import nomeado `{ adminClient }` e esclarecer os pontos exatos em `PostScreen`.

### [M7] [`egm-codebase-details / egm-comprehension`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L242](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L242)
*   **Discrepancy Description:** `package.json` ainda não possui o script `"graphify"`.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Instruir adicionar `"graphify": "npx graphify"` em `package.json` (ou usar `npx graphify`) e explicar brevemente o que ele atualiza.

### [M8] [`egm-design`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L103-L122](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L103-L122)
*   **Discrepancy Description:** Risco de dados sensíveis (e-mail, CPF) persistirem no histórico do Telegram em `ai_prompt` e `zero_search`.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Adicionar passo leve de mascaramento/redação (e-mails e sequências numéricas longas/CPF) no servidor antes do envio ao Telegram.

### [M9] [`egm-zoom-out / egm-style`] - Severity: Major
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L1-L8](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L1-L8)
*   **Discrepancy Description:** Falta seção curta de Contexto & Não-Objetivos e calibração do blockquote inicial.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Calibrar blockquote inicial e adicionar lista breve de Contexto e Não-Objetivos antes da Parte 1.

### [N1–N5] [`All Reviewers`] - Severity: Nit
*   **Affected Scope:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L1-L244](00-anything/01%20-%20telemetria%20telegram%202026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md#L1-L244)
*   **Discrepancy Description:** Responsividade mobile do `CartaoContribuicao` (`<= 480px`), retorno `{ skippedBot: true }` para asserção no `curl`, teste de `/admin` e segredos na Parte 5, passo de branch antes da Parte 2, uso de `curl` no `getUpdates` e nota de Group Privacy Mode na Parte 1, além de ajustes de formatação/estilo.
*   ***AI Suggestion:*** PROPOSE FIX
*   ***Proposed Edit:*** Aplicar todos os ajustes de clareza, formatação e verificabilidade na revisão do manual.
