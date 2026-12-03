# Consolidated Goldfish Review Report — `MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md`

*   **Target Document:** `00-anything/01 - telemetria telegram 2026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md`
*   **GoldfishContext:** `AGENTS.md`, `00-anything/01 - telemetria telegram 2026-12-03/design_telemetria_telegram.md`
*   **Execution Mode:** Uninterrupted Full Flow (Stages 5, 6, 7, 8, 9 — 7 independent Goldfish reviewers)
*   **Date:** 2026-12-03
*   **Overall Verdict:** **NOT READY** — 6 Blockers e 9 Majors precisam ser corrigidos no manual antes de ele ser usado como guia único de implementação.

---

## Stage 6 — Comprehension Paraphrase (Self-Containment Check)

### Feature Summary (Paraphrase)
O manual descreve um sistema de telemetria leve consolidada por sessão no Telegram e um pop-up discreto de contribuição ("Cartão de Contribuição") para o N1 GuidePro. A configuração começa no `@BotFather` (`TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID`, server-only), usa uma tabela `telemetria_sessoes` no Supabase com RLS sem políticas públicas para mapear `session_id` → `telegram_message_id` + `payload` JSONB, e cai em fallback para `sendMessage` direto se o Supabase estiver indisponível.

### Implementation Summary (Paraphrase)
Adiciona 4 arquivos (`src/lib/telegramTelemetry.js`, `pages/api/telemetria/sessao.js`, `src/lib/clientTelemetry.js`, `src/components/patterns/CartaoContribuicao/index.jsx`) e instrumenta 5 existentes (`pages/_app.js`, `HomeScreen`, `PostScreen`, `ModalBuscar`, `AssistenteIA`) para 7 tipos de evento (`session_start`, `article_view`, `zero_search`, `copy_ticket`, `vote`, `ai_prompt`, `feedback`), filtrando `/admin`, bots e `navigator.webdriver`.

---

## 🔴 Blockers (Corrigir Obrigatoriamente)

| ID | Título | Escopo | Problema & Ação Corretiva |
| :--- | :--- | :--- | :--- |
| **B1** | **Fallback quebrado com `src/lib/supabaseAdmin.js` + RLS** | Parte 3 (L69–73), Passo 4.1 (L127–133), Parte 5 (L227–228) | `src/lib/supabaseAdmin.js` faz fallback para `NEXT_PUBLIC_SUPABASE_ANON_KEY` quando `SUPABASE_SERVICE_ROLE_KEY` não existe — logo `adminClient` **não** fica `null`. Com RLS sem políticas públicas, `SELECT` retorna vazio sem lançar erro e `upsert` retorna `{ error }` (`42501`), causando loop de `sendMessage` duplicados. **Correção:** Verificar `Boolean(adminClient && process.env.SUPABASE_SERVICE_ROLE_KEY)`, checar `{ error }` explicitamente e rastrear `messageSent` para nunca duplicar `sendMessage`. |
| **B2** | **Símbolos inexistentes em `PostScreen` e `AssistenteIA` (`ReferenceError`)** | Passo 4.5 (L197–204) | `PostScreen` recebe `{ id, nome, descricao, passo_a_passo }` (não existe `manual.id` nem `manual.titulo`). `AssistenteIA` usa o estado `problema` (não existe `pergunta`) e possui um segundo envio em `handleRefinar(textoAdicional)`. **Correção:** Usar `{ id, title: nome }` em `PostScreen`, `problema` em `AssistenteIA` e explicitar se `handleRefinar` também emite `ai_prompt`. |
| **B3** | **Condição de corrida no carregamento direto em `/posts/[id]`** | Passo 4.1 (L129–132), Passo 4.3 (L151–168), Passo 4.5 (L194, L198) | No React, o `useEffect` filho (`PostScreen`) roda antes do pai (`_app.js`). Ao abrir `/posts/[id]` direto, `article_view` e `session_start` disputam a criação da sessão, podendo perder `device`/`referrer` ou disparar **2 mensagens `sendMessage`** no Telegram. **Correção:** Anexar `device`/`referrer` automaticamente na criação da sessão por qualquer evento, serializar envios por fila de Promises no cliente (`clientTelemetry.js`) e usar `INSERT ... ON CONFLICT DO NOTHING` / `upsert` seguro no servidor. |
| **B4** | **Falta template HTML do Telegram e truncamento seguro** | Passo 4.1 (L101–104, L133) | O manual exige `parse_mode: "HTML"` e corte em `3900` caracteres, mas não define o layout HTML da mensagem (consolidada e fallback), fuso horário (`America/Sao_Paulo`), nem como evitar cortar uma tag (`<b>`) ou entidade (`&amp;`) ao meio (o que gera `400: can't parse entities`). **Correção:** Incluir o template HTML exato (consolidado e fallback), limites por campo antes do wrapping HTML e fallback plain-text caso ultrapasse o teto. |
| **B5** | **Contrato incompleto/inconsistente de eventos, `merge` e `update`** | Passo 4.1 (L105–133), Passo 4.2 (L141–145), Passo 4.5 (L194–204) | (1) `titulo` vs `title` em `articles`; (2) `editMessageText` omite atualizar `payload` e `updated_at` no Supabase; (3) `tipo` de `vote` sem valores válidos explícitos (`"positivo" \| "negativo"`); (4) `routeChangeComplete` em `_app.js` não diz qual função chamar (e não existe `page_view` no enum); (5) `feedback` como objeto único sobrescreve envios repetidos. **Correção:** Adicionar tabela completa de **Contrato de Eventos**, padronizar `title`, gravar `update` no branch de `editMessageText`, trocar `feedback` para array `feedbacks` (cap 5) e clarificar `routeChangeComplete` (ou removê-lo se redundante). |
| **B6** | **Operador invertido na limpeza de 7 dias** | Passo 4.1 (L128) | `"Limpar sessões com updated_at > 7 dias atrás"` está invertido se traduzido literalmente para SQL (`>` apagaria sessões recentes). Além disso, executar limpeza unawaited no Vercel Serverless pode ser abortado ao responder. **Correção:** Especificar `updated_at < NOW() - INTERVAL '7 days'` (`.lt("updated_at", cutoffIso)`) e executar apenas na criação de nova sessão (`session_start`) com `await` dentro de `try/catch` / `Promise.allSettled`. |

---

## 🟡 Majors (Alta Prioridade)

| ID | Título | Escopo | Problema & Ação Corretiva |
| :--- | :--- | :--- | :--- |
| **M1** | **Assinatura de `enviarEventoTelemetria` e fallback de `localStorage` ausentes** | Passo 4.3 (L149–168) | Passos 4.4 e 4.5 chamam `enviarEventoTelemetria(eventType, data)`, mas o Passo 4.3 só declara `iniciarSessaoTelemetria(path)` e omite o fallback `localStorage → sessionStorage → memória` com `try/catch`. |
| **M2** | **Validação incompleta, limite de body e proteção contra abuso na API Route** | Passo 4.2 (L138–146) | Falta status HTTP `400` para payload inválido, `sizeLimit: "16kb"` no `bodyParser`, limites de tamanho por campo de `data` (`nome`, `origem`, `mensagem`, `termo`, `prompt`), validação de `path` em todos os eventos e alinhamento entre tabela (L84) e Passo 4.2 sobre onde ocorre o filtro de bots. |
| **M3** | **Falhas de `editMessageText` além de `"message is not modified"`** | Passo 4.1 (L131) | Se a mensagem for apagada no Telegram ou passar de 48h (`message to edit not found` / `message can't be edited`), todas as atualizações seguintes falham silenciosamente. Fazer fallback para `sendMessage` e atualizar `telegram_message_id`. |
| **M4** | **Risco de violação de Rules of Hooks em `pages/_app.js`** | Passo 4.5 (L191–194) | `pages/_app.js` possui `if (isAdminRoute) return (...)` antes do JSX público. O manual deve instruir declarar `useEffect` **antes** do retorno antecipado (com `if (isAdminRoute) return;` interno) e limpar `router.events.off(...)` no cleanup. |
| **M5** | **Comportamentos indefinidos no `CartaoContribuicao` e botão da Home** | Passo 4.4 (L171–186), Passo 4.5 (L195–196) | Definir: bloqueio de envio com 3 campos vazios, tempo de exibição da mensagem de confirmação (ex.: `1800ms`), fechamento com `Escape`, checagem de `n1_contribuicao_exibida` dentro do `setTimeout`, reabertura manual via `n1:abrir-contribuicao` ignorando a flag de auto-exibição, tokens exatos de `src/theme/theme.js` e texto/local exato do botão na Home. |
| **M6** | **Contrato de exportação de `src/lib/supabaseAdmin.js` e detalhes de `PostScreen`** | Passo 4.1 (L127), Passo 4.5 (L197–200) | Explicitar que `supabaseAdmin.js` exporta `export const adminClient`, definir se `article_view` fica dentro ou fora do guard `n1_view_manual_${id}` em `PostScreen` e se `copy_ticket` dispara dentro de `.then()` do clipboard ou no clique. |
| **M7** | **Script `npm run graphify` inexistente em `package.json`** | Parte 6 (L242) | `package.json` não tem script `"graphify"`. Instruir usar `npx graphify` ou adicionar `"graphify": "npx graphify"` em `package.json`. |
| **M8** | **Redação de PII / dados sensíveis em `ai_prompt` e `zero_search`** | Passo 4.1 (L103–122) | Embora o Supabase apague em 7 dias, o histórico do Telegram persiste indefinidamente. Recomendar redação leve (e-mails, CPFs) antes do envio ao Telegram e explicitar essa fronteira de privacidade. |
| **M9** | **Falta seção curta de Contexto & Não-Objetivos e calibração do bloco inicial** | Início (L1–8) | Calibrar o blockquote inicial (sem hipérbole) e adicionar resumo de 5 linhas de Contexto e Não-Objetivos (<10 visitas/dia, sem IP, sem painel `/admin`, sem fila de retentativa). |

---

## 🟢 Nits (Melhorias Recomendadas)

*   **N1:** Sobrepor header mobile (`<= 480px`) no `CartaoContribuicao` (`top: 84px` pode cobrir o header em coluna no mobile; adicionar media query responsiva).
*   **N2:** Retornar `skipped` / `skippedBot` na resposta JSON de `pages/api/telemetria/sessao.js` para que o teste `curl` da Parte 5 tenha asserção verificável (e alertar que `curl` padrão já cai no regex `/curl/i`).
*   **N3:** Incluir verificação de exclusão de `/admin` e checagem de ausência de segredos no bundle cliente na Parte 5, além de passo inicial de criação da branch (`git checkout -b feature/telemetria-telegram`) antes da Parte 2.
*   **N4:** Em Parte 1 (`@BotFather`), alertar para usar `curl` no `getUpdates` (evitando salvar token no histórico do navegador) e explicar o *Group Privacy Mode* do Telegram em grupos.
*   **N5:** Ajustes de formatação e estilo: título mais objetivo, substituir adjetivo vago `"discreto"`, corrigir tom impessoal em "Problemas Comuns", padronizar linhas em branco após `H3` e separadores `---`, e incluir `.env.local.example` e `supabase/schema.sql` na tabela de arquivos.

---

## Traceability Matrix

| Consolidated ID | Source Reviewers |
| :--- | :--- |
| **B1** | `egm-zoom-out` (#1), `egm-design` (#1), `egm-implementation-readiness` (#5), `egm-codebase-details` (#3) |
| **B2** | `egm-zoom-out` (#4), `egm-design` (#5), `egm-implementation-readiness` (#1, #6), `egm-codebase-details` (#1, #2, #6) |
| **B3** | `egm-zoom-out` (#2), `egm-comprehension` (#6), `egm-design` (#2), `egm-implementation-readiness` (#3) |
| **B4** | `egm-comprehension` (#1, #11), `egm-structural` (#1), `egm-design` (#6), `egm-implementation-readiness` (#4), `egm-style` (#3) |
| **B5** | `egm-comprehension` (#2, #7), `egm-structural` (#2), `egm-design` (#9), `egm-implementation-readiness` (#2), `egm-codebase-details` (#5), `egm-style` (#4) |
| **B6** | `egm-zoom-out` (#3), `egm-comprehension` (#3), `egm-design` (#4), `egm-implementation-readiness` (#9, #12), `egm-style` (#1) |
| **M1** | `egm-comprehension` (#5, #12), `egm-structural` (#3), `egm-design` (#11), `egm-implementation-readiness` (#7), `egm-codebase-details` (#4) |
| **M2** | `egm-comprehension` (#8), `egm-structural` (#4), `egm-design` (#3), `egm-implementation-readiness` (#8), `egm-style` (#5) |
| **M3** | `egm-design` (#7), `egm-implementation-readiness` (#9) |
| **M4** | `egm-codebase-details` (#7), `egm-comprehension` (#7) |
| **M5** | `egm-comprehension` (#9), `egm-design` (#10), `egm-implementation-readiness` (#10), `egm-style` (#6) |
| **M6** | `egm-comprehension` (#4, #10), `egm-codebase-details` (#9) |
| **M7** | `egm-codebase-details` (#8), `egm-comprehension` (#14) |
| **M8** | `egm-design` (#8) |
| **M9** | `egm-zoom-out` (#5), `egm-style` (#2) |
| **N1–N5** | `egm-zoom-out` (#6–7), `egm-comprehension` (#13), `egm-design` (#12), `egm-structural` (Nits 1–5), `egm-implementation-readiness` (#11), `egm-codebase-details` (#10–11), `egm-style` (#7–12) |
