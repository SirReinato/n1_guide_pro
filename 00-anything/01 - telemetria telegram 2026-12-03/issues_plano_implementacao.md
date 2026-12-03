# Issues de Implementação — Telemetria no Telegram e Cartão de Contribuição

* **Projeto Linear:** [N1 GuidePro (`P-SIR-10`)](https://linear.app/sirreinato/project/n1-guidepro-b0fdb6433ca1)
* **Manual de Referência:** [MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md](./MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md)
* **Observação:** A criação automática das issues no Linear via MCP retornou erro `400`: *"You've exceeded the free issue limit for this workspace"*. Abaixo estão todas as 5 etapas prontas para copiar e colar em qualquer agente de IA ou cadastrar manualmente após liberar espaço no workspace.

---

## Fase 1 — `feat(telemetria): configurar env vars, schema Supabase e servico Telegram`

* **Objetivo funcional:** Preparar a camada de infraestrutura e serviço servidor para consolidar 1 mensagem no Telegram por sessão de navegador, com persistência de estado no Supabase e fallback direto quando o banco não estiver configurado.
* **Passo a passo técnico:**
  1. Criar a branch `feature/telemetria-telegram` a partir da `main`.
  2. Atualizar `.env.local.example` com `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` (sem `NEXT_PUBLIC_`).
  3. Adicionar a tabela `telemetria_sessoes` (`session_id TEXT PRIMARY KEY`, `telegram_message_id BIGINT`, `payload JSONB`, `created_at`, `updated_at`) com `ENABLE ROW LEVEL SECURITY` (sem políticas públicas) ao final de `supabase/schema.sql`.
  4. Criar `src/lib/telegramTelemetry.js` importando `{ adminClient } from "./supabaseAdmin"` e validando `Boolean(adminClient && process.env.SUPABASE_SERVICE_ROLE_KEY)` antes de acessar o banco:
     - `isBotUserAgent(ua)` para filtrar crawlers/bots/CLI e UA vazio.
     - Redação leve de PII (e-mails e CPF) e escape HTML (`&`, `<`, `>`).
     - Merge idempotente dos 7 eventos (`session_start`, `article_view`, `zero_search`, `copy_ticket`, `vote`, `ai_prompt`, `feedback`) com `feedbacks` em array (cap 5).
     - Template HTML consolidado e fallback (`America/Sao_Paulo`, caps de 10/5/5/5 e fallback plain-text acima de 3900 chars).
     - `sendMessage` / `editMessageText` com `AbortSignal.timeout(4000)`, tratamento de `"message is not modified"` e `"message to edit not found"`, flag `messageSent` contra duplicação, `update` após edição e limpeza `updated_at < NOW() - INTERVAL '7 days'` apenas na criação de nova sessão.
* **Critérios de aceitação (DoD):**
  - `.env.local.example` e `supabase/schema.sql` atualizados.
  - `src/lib/telegramTelemetry.js` exporta `isBotUserAgent` e `registrarEventoTelegram`.
  - Sem `SUPABASE_SERVICE_ROLE_KEY`, o serviço não tenta gravar via chave `anon` e executa `sendMessage` direto sem duplicar mensagens.

---

## Fase 2 — `feat(api): criar endpoint POST /api/telemetria/sessao`

* **Objetivo funcional:** Expor o endpoint HTTP que recebe eventos do navegador, valida tamanho e contrato dos dados, ignora `/admin` e delega o envio ao serviço `telegramTelemetry.js` sem propagar falhas externas ao cliente.
* **Passo a passo técnico:**
  1. Criar `pages/api/telemetria/sessao.js` seguindo o padrão ESM de `pages/api/telemetria/busca.js`.
  2. Configurar `export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };`.
  3. Retornar `405` para métodos diferentes de `POST`.
  4. Validar `sessionId` (string não vazia <= 64 chars), `eventType` permitido e `data` objeto; retornar `400` em payload inválido.
  5. Truncar campos de `data` no servidor (`nome <= 80`, `origem <= 100`, `mensagem <= 500`, `termo <= 100`, `title <= 150`, `path <= 200`, `referrer <= 200`, `prompt <= 100`).
  6. Ignorar `data.path` começando com `/admin` (`200 { ok: true, ignored: true }`).
  7. Chamar `registrarEventoTelegram(...)` e retornar `200 { ok: true, ...resultado }`.
* **Critérios de aceitação (DoD):**
  - `POST` com `User-Agent: Googlebot/2.1` retorna `200` com `{"ok":true,"skippedBot":true}` e não envia mensagem no Telegram.
  - Payload inválido retorna `400` e método não-POST retorna `405`.

---

## Fase 3 — `feat(telemetria): implementar clientTelemetry com janela de 30 min e fila`

* **Objetivo funcional:** Gerenciar a identidade da sessão no navegador por uma janela deslizante de 30 minutos (multi-aba) e disparar eventos de forma sequencial e não bloqueante para a API.
* **Passo a passo técnico:**
  1. Criar `src/lib/clientTelemetry.js` exportando `iniciarSessaoTelemetria(path)` e `enviarEventoTelemetria(eventType, data = {})`.
  2. Persistir `{ sessionId, lastActivityAt }` na chave `n1_telemetria_sessao` com `try/catch` e fallback `localStorage -> sessionStorage -> memória`.
  3. Usar `crypto.randomUUID()` com fallback seguro (<= 64 chars) e renovar sessão quando `(Date.now() - lastActivityAt) > 30 * 60 * 1000`.
  4. Ignorar disparos quando `typeof window === "undefined"`, `window.location.pathname.startsWith("/admin")` ou `navigator.webdriver === true`.
  5. Serializar envios na aba com fila encadeada de Promises em memória (`filaEnvio`).
  6. Injetar `path` automaticamente em `data`, anexar `device` e `referrer` quando `isNewSession` for verdadeiro e usar `fetch("/api/telemetria/sessao", { ..., keepalive: true }).catch(() => {})`.
* **Critérios de aceitação (DoD):**
  - Aberturas em múltiplas abas dentro de 30 minutos compartilham o mesmo `sessionId`.
  - Acesso direto a `/posts/[id]` não gera mensagens duplicadas no Telegram nem perde `device`/`referrer`.

---

## Fase 4 — `feat(ui): criar CartaoContribuicao e instrumentar paginas e modais`

* **Objetivo funcional:** Disponibilizar o pop-up discreto de contribuição no canto superior direito e conectar todos os pontos de coleta de eventos na interface pública do N1 GuidePro.
* **Passo a passo técnico:**
  1. Criar `src/components/patterns/CartaoContribuicao/index.jsx` 100% em `styled-components` (zero CSS externo, sufixo `Stl`, tokens de `src/theme/theme.js`), posição fixa no canto superior direito (`top: 84px; right: 20px; z-index: 950;`) + media query mobile (`<= 480px`), timer de 2 minutos (`120000` ms) checando `n1_contribuicao_exibida` dentro do callback, ouvinte `n1:abrir-contribuicao`, tecla `Escape`, 3 campos opcionais (ao menos 1 preenchido) e confirmação por `1800ms`.
  2. Em `pages/_app.js`: importar `useEffect` e `CartaoContribuicao` (`next/dynamic`, `ssr: false`); declarar `useEffect` **acima** de `if (isAdminRoute)` para chamar `iniciarSessaoTelemetria(router.asPath)` e escutar `router.events` (`routeChangeComplete`), limpando com `off`.
  3. Em `src/screens/HomeScreen/index.js`: adicionar botão secundário `BotaoContribuicaoStl` (`"Deixar sugestão ou recado"`) abaixo de `<ComoFunciona />`.
  4. Em `src/screens/PostScreen/index.js`: usar `{ id, nome }` para disparar `article_view` (`{ id, title: nome }`), `copy_ticket` dentro de `navigator.clipboard.writeText(...).then(...)` e `vote` (`{ tipo }`).
  5. Em `src/components/patterns/ModalBuscar/index.jsx`: disparar `zero_search` (`{ termo }`).
  6. Em `src/components/patterns/AssistenteIA/index.jsx`: disparar `ai_prompt` com `problema.trim().slice(0, 100)` em `enviar()` e `texto.slice(0, 100)` em `handleRefinar()`.
* **Critérios de aceitação (DoD):**
  - Zero arquivos `.css` importados e 100% dos novos styled-components com sufixo `Stl`.
  - Pop-up abre após 2 min apenas 1x por sessão e reabre pelo botão na Home.

---

## Fase 5 — `docs(telemetria): validar fluxo completo, atualizar AGENTS.md, README e graphify`

* **Objetivo funcional:** Validar tecnicamente toda a implementação e cumprir as regras obrigatórias de governança do repositório (`AGENTS.md` Regras 1, 2 e 6).
* **Passo a passo técnico:**
  1. Executar `npm run lint` e `npm run build` sem erros.
  2. Validar filtro de bots via `curl`, exclusão de `/admin`, ausência de segredos em `.next/static/`, fluxo humano completo no Telegram e fallback sem `SUPABASE_SERVICE_ROLE_KEY`.
  3. Atualizar `AGENTS.md` e `README.MD`.
  4. Executar `npx graphify` (ou adicionar `"graphify": "npx graphify"` em `package.json`).
  5. Fazer commits semânticos na branch `feature/telemetria-telegram` e `git push -u origin feature/telemetria-telegram`.
* **Critérios de aceitação (DoD):**
  - `npm run lint` e `npm run build` passam sem erros.
  - `AGENTS.md`, `README.MD` e grafo `graphify` sincronizados e branch enviada ao GitHub.
