# Manual de Implementação — Telemetria no Telegram e Cartão de Contribuição

> Este manual descreve passo a passo a implantação da telemetria consolidada por sessão no Telegram e do cartão de contribuição para o **N1 GuidePro** (`n1_guide_pro`), cobrindo criação do bot no `@BotFather`, variáveis de ambiente, schema SQL, arquitetura dos módulos, contratos de eventos, instrumentação e testes.

---

## Contexto, Premissas e Não-Objetivos

* **Escala esperada:** Baixo tráfego (< 10 acessos humanos/dia). Cada visita gera **1 mensagem** no Telegram por sessão (janela de inatividade de 30 minutos em `localStorage`), atualizada silenciosamente via `editMessageText`.
* **Performance e resiliência:** Disparos no cliente usam `fetch(..., { keepalive: true })` sem `await` na interface. Falhas no Telegram ou no Supabase nunca interrompem a navegação do usuário.
* **Não-objetivos:** Não há rastreamento por endereço IP, não há novo painel no `/admin`, não há fila de retentativas persistente e não há resumo diário via Cron.

---

## Pré-requisito Git (`AGENTS.md`)

Antes de alterar qualquer arquivo do repositório, crie uma branch dedicada a partir da `main` atualizada:

```bash
git checkout -b feature/telemetria-telegram
```

---

## Parte 1 — Criando o Bot no Telegram (`@BotFather`)

1. **Criar o bot:**
   - Abra o Telegram e procure por `@BotFather` (conta verificada).
   - Envie `/newbot`.
   - Escolha um **nome de exibição** (ex.: `N1 GuidePro Monitor`).
   - Escolha um **username** terminando em `bot` (ex.: `n1_guidepro_monitor_bot`).
   - O `@BotFather` retornará o token no formato `1234567890:ABCdefGHIjklMNOpqrsTUVwxyz123456789`. Guarde-o como **`TELEGRAM_BOT_TOKEN`**.

2. **Obter o `TELEGRAM_CHAT_ID`:**
   - **Opção A (Chat privado direto com o bot):**
     1. Abra `https://t.me/<username_do_seu_bot>` e envie `/start`.
     2. No terminal (preferível ao navegador para não salvar o token no histórico), execute:
        ```bash
        curl -s "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getUpdates"
        ```
     3. Localize `"chat": { "id": 123456789, ... }`. Esse número é o **`TELEGRAM_CHAT_ID`**.
   - **Opção B (Grupo ou canal privado):**
     1. Crie um grupo privado e adicione o bot.
     2. Envie `/start` no grupo (bots com *Group Privacy Mode* ativado por padrão só enxergam comandos `/` no `getUpdates`).
     3. Consulte `getUpdates` via `curl`; o `chat.id` de grupos é negativo (ex.: `-1001234567890` para supergrupos). Use o número completo com o sinal `-`.

> ⚠️ **Segurança:** Nunca exponha `TELEGRAM_BOT_TOKEN` em código client-side, URLs públicas ou repositórios.

---

## Parte 2 — Variáveis de Ambiente

Adicione as duas variáveis **estritamente server-only** (sem prefixo `NEXT_PUBLIC_`):

1. **Em `.env.local.example`** (documentação pública, sem valores reais):
   ```env
   # --- Telegram (Telemetria Server-only) ---
   TELEGRAM_BOT_TOKEN=seu_token_do_botfather_aqui
   TELEGRAM_CHAT_ID=seu_chat_id_aqui
   ```
2. **Em `.env.local`** (máquina local, nunca commitado): preencha com os valores reais obtidos na Parte 1.
3. **Na Vercel (Produção / Preview):** Acesse *Project Settings → Environment Variables* e cadastre `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID`.

---

## Parte 3 — Banco de Dados (Supabase)

Adicione a tabela auxiliar abaixo ao final de `supabase/schema.sql` e execute-a no **SQL Editor** do Supabase:

```sql
-- Tabela de sessões para consolidar 1 mensagem por visita no Telegram
CREATE TABLE IF NOT EXISTS telemetria_sessoes (
    session_id TEXT PRIMARY KEY,
    telegram_message_id BIGINT,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Habilita RLS sem políticas públicas (acesso exclusivo via SUPABASE_SERVICE_ROLE_KEY)
ALTER TABLE telemetria_sessoes ENABLE ROW LEVEL SECURITY;
```

> **Nota de resiliência:** Se `SUPABASE_SERVICE_ROLE_KEY` não estiver configurada ou a tabela ainda não existir, o backend faz **fallback automático** para envio direto via `sendMessage` no Telegram, sem interromper a aplicação nem retornar erro ao cliente.

---

## Parte 4 — Arquitetura e Fluxo de Implementação

### Visão Geral dos Arquivos

| Arquivo | Ação | Responsabilidade |
| :--- | :--- | :--- |
| `.env.local.example` | Alterar | Documentar `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` |
| `supabase/schema.sql` | Alterar | Criar tabela `telemetria_sessoes` com RLS |
| `src/lib/telegramTelemetry.js` | Criar | Filtro de bots, redação leve de PII, *merge*, template HTML, `sendMessage`/`editMessageText` + fallback |
| `pages/api/telemetria/sessao.js` | Criar | Endpoint `POST` que valida entrada, ignora `/admin` e delega ao serviço |
| `src/lib/clientTelemetry.js` | Criar | Gerencia `sessionId` (janela de 30 min), fila sequencial e `fetch(..., { keepalive: true })` |
| `src/components/patterns/CartaoContribuicao/index.jsx` | Criar | Pop-up flutuante no canto superior direito (2 min, 1x/sessão) + ouvinte manual |
| `pages/_app.js` | Alterar | Monta `CartaoContribuicao` (`ssr: false`), inicia sessão e acompanha navegação fora de `/admin` |
| `src/screens/HomeScreen/index.js` | Alterar | Botão secundário para abrir `CartaoContribuicao` manualmente |
| `src/screens/PostScreen/index.js` | Alterar | Dispara `article_view`, `copy_ticket` e `vote` |
| `src/components/patterns/ModalBuscar/index.jsx` | Alterar | Dispara `zero_search` quando a busca não retorna resultados |
| `src/components/patterns/AssistenteIA/index.jsx` | Alterar | Dispara `ai_prompt` no envio inicial e no refinamento |

---

### Passo 4.1 — Serviço Servidor (`src/lib/telegramTelemetry.js`)

Importe o cliente administrativo nomeado de `src/lib/supabaseAdmin.js`:

```javascript
import { adminClient } from "./supabaseAdmin";
```

> ⚠️ **Atenção crítica ao `supabaseAdmin.js`:** Quando `SUPABASE_SERVICE_ROLE_KEY` está ausente, `adminClient` **não** vira `null` — ele faz fallback para `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Como `telemetria_sessoes` tem RLS sem políticas públicas, a chave `anon` falha silenciosamente em `SELECT` e retorna erro `42501` em `upsert`. Portanto, **sempre** valide explicitamente:
> `const canUseSupabase = Boolean(adminClient && process.env.SUPABASE_SERVICE_ROLE_KEY);`

1. **Filtro de bots (`isBotUserAgent(ua)`):**
   - Retornar `true` se `ua` estiver vazio ou casar com:
     `/bot|crawl|spider|slurp|bingpreview|lighthouse|vercel|uptime|headlesschrome|playwright|puppeteer|curl|wget|python-requests/i`

2. **Redação leve de PII e Escape HTML:**
   - Antes de salvar/enviar `zero_search`, `ai_prompt` ou `feedbacks`, mascarar padrões comuns de dados sensíveis (e-mails `[\w.-]+@[\w.-]+\.\w+` → `[email]` e sequências de 11+ dígitos / CPF `\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b` → `[cpf]`).
   - Escapar `&` → `&amp;`, `<` → `&lt;`, `>` → `&gt;` em todo texto dinâmico antes de inserir no template HTML.

3. **Contrato dos 7 Eventos e Estrutura do `payload` (JSONB):**

   | `eventType` | `data` esperado | Regra de *merge* em `payload` |
   | :--- | :--- | :--- |
   | `session_start` | `{ path, referrer, device }` | Inicializa `startedAt`, `device`, `referrer` se ainda não existirem |
   | `article_view` | `{ id, title, path?, referrer?, device? }` | Inicializa sessão se nova; adiciona `{ id, title }` em `articles` se `id` ainda não existir |
   | `zero_search` | `{ termo }` | Adiciona `termo` (até 100 caracteres) em `zeroSearches` se não repetido |
   | `copy_ticket` | `{ id?, title? }` | Incrementa `ticketCopies` em `+1` |
   | `vote` | `{ tipo: "positivo" \| "negativo" }` | Incrementa `votes.positivo` ou `votes.negativo` em `+1` |
   | `ai_prompt` | `{ prompt }` | Adiciona `prompt` (até 100 caracteres) em `aiPrompts` se não repetido |
   | `feedback` | `{ nome?, origem?, mensagem? }` | Adiciona objeto em `feedbacks` (até 5 entradas por sessão) |

   Limites fixos de exibição na mensagem: últimos **10** artigos, últimas **5** buscas sem resultado, últimos **5** prompts de IA e últimos **5** recados.

4. **Template HTML do Telegram e Truncamento Seguro:**
   - Formatar horários em `America/Sao_Paulo` (`DD/MM HH:mm`).
   - **Template consolidado (`parse_mode: "HTML"`):**
     ```html
     <b>📊 Sessão N1 GuidePro</b>
     🕒 <b>Início:</b> {startedAt} | <b>Última atividade:</b> {lastActivityAt}
     💻 <b>Dispositivo:</b> {device} | <b>Origem:</b> {referrer}

     <b>📖 Artigos lidos ({articles.length}):</b>
     • {title}

     <b>🔍 Buscas sem resultado:</b>
     • {termo}

     <b>📋 Copiado p/ chamado:</b> {ticketCopies}x | <b>👍</b> {votes.positivo} <b>👎</b> {votes.negativo}

     <b>🤖 Consultas à IA:</b>
     • "{prompt}"

     <b>💬 Cartão de Contribuição:</b>
     • <b>{nome || "Anônimo"}</b> ({origem || "Não informado"}): {mensagem}
     ```
     *(Omitir blocos opcionais que estiverem vazios, como buscas, IA e cartão, mantendo a mensagem enxuta.)*
   - **Template fallback (quando `canUseSupabase === false` ou erro de banco):** Renderizar o mesmo cabeçalho de sessão + apenas o evento atual (`[Modo direto sem persistência]`), usando o mesmo escape HTML.
   - **Truncamento seguro:** Como cada campo já tem teto rígido antes de receber tags HTML, o texto dificilmente passa de 3500 caracteres. Caso o HTML final ultrapasse `3900` caracteres, **não** corte a string HTML no meio; remova tags HTML e envie em texto puro (`parse_mode` omitido) truncado em `3900` caracteres.

5. **Fluxo Supabase + Telegram (`registrarEventoTelegram`):**
   - Se `!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID`, retornar `{ ok: true, skipped: true }`.
   - Se `isBotUserAgent(userAgent)`, retornar `{ ok: true, skippedBot: true }`.
   - Manter `let messageSent = false;` para impedir envio duplicado em caso de erro de banco após o envio.
   - Se `canUseSupabase`:
     - **Limpeza de 7 dias:** Apenas quando for uma nova inserção de sessão, agendar limpeza com `updated_at < NOW() - INTERVAL '7 days'` (`.lt("updated_at", cutoffIso)`) e aguardar junto via `Promise.allSettled` dentro de `try/catch`.
     - Buscar linha em `telemetria_sessoes` pelo `session_id`, verificando explicitamente `{ data, error }` (o Supabase JS não lança exceção em erros de RLS). Se `error`, cair no fallback direto.
     - Mesclar o evento no `payload` e atualizar `lastActivityAt`.
     - Se `telegram_message_id` existir: chamar `editMessageText`.
       - Se o Telegram retornar `"message is not modified"`, considerar `{ ok: true }`.
       - Se retornar `"message to edit not found"` ou `"message can't be edited"`, chamar `sendMessage` e salvar o novo `telegram_message_id`.
       - Sempre executar `upsert`/`update` de `payload` e `updated_at` em `telemetria_sessoes` após a edição.
     - Se `telegram_message_id` não existir: inserir/upsert linha inicial (ou usar `sendMessage` -> marcar `messageSent = true` -> salvar `telegram_message_id` + `payload` com `upsert`).
   - Se `!canUseSupabase` ou ocorrer falha no banco com `!messageSent`: enviar diretamente via `sendMessage` usando o template fallback.
   - Todo `fetch` para o Telegram deve usar `AbortSignal.timeout(4000)` e tratar exceções em `try/catch` para não propagar falhas ao chamador.

---

### Passo 4.2 — API Route (`pages/api/telemetria/sessao.js`)

Seguir o padrão ESM de `pages/api/telemetria/busca.js`:

1. Configurar limite de payload:
   ```javascript
   export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };
   ```
2. Aceitar apenas `req.method === "POST"` (retornar `405 { error: "Método não permitido" }`).
3. Validar `sessionId` (string não vazia, máximo 64 caracteres) e `eventType` na lista `["session_start", "article_view", "zero_search", "copy_ticket", "vote", "ai_prompt", "feedback"]`. Se inválido ou `data` não for objeto, retornar `400 { error: "Payload inválido" }`.
4. Sanitizar/truncar campos de `data` no servidor (`nome <= 80`, `origem <= 100`, `mensagem <= 500`, `termo <= 100`, `title <= 150`, `path <= 200`, `referrer <= 200`, `prompt <= 100`).
5. Se `typeof data?.path === "string" && data.path.startsWith("/admin")`, retornar `200 { ok: true, ignored: true }`.
6. Chamar `const resultado = await registrarEventoTelegram({ sessionId, eventType, data, userAgent: req.headers["user-agent"] || "" })`.
7. Retornar `200` com `{ ok: true, ...resultado }` (para permitir verificação no `curl`), nunca retornando `500` por falha externa do Telegram.

---

### Passo 4.3 — Helper Cliente (`src/lib/clientTelemetry.js`)

Exportar explicitamente duas funções: `iniciarSessaoTelemetria(path)` e `enviarEventoTelemetria(eventType, data = {})`.

1. **Armazenamento resiliente com janela de 30 minutos (`SESSION_TIMEOUT_MS = 30 * 60 * 1000`):**
   - Chave `n1_telemetria_sessao` armazenando `{ sessionId, lastActivityAt }`.
   - Ler e gravar dentro de `try/catch` com fallback: `localStorage` → `sessionStorage` → variável em memória.
   - Gerar ID com `crypto.randomUUID()` ou fallback seguro (`Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10)`, sempre <= 64 caracteres).
   - Se a sessão não existir ou `(Date.now() - lastActivityAt) > SESSION_TIMEOUT_MS`, criar novo `sessionId` e marcar `isNewSession = true`. Sempre atualizar `lastActivityAt = Date.now()`.
2. **Fila sequencial e disparo não bloqueante:**
   - Ignorar se `typeof window === "undefined"`, `window.location.pathname.startsWith("/admin")` ou `navigator.webdriver === true`.
   - Manter uma fila encadeada de Promises em memória (`filaEnvio = filaEnvio.then(...)`) para serializar requisições da mesma aba e evitar condição de corrida na abertura da sessão em `/posts/[id]`.
   - Injetar automaticamente `path: window.location.pathname` em `data`. Se `isNewSession` for verdadeiro ao disparar qualquer evento (ex.: `article_view` antes de `session_start`), anexar também `device` e `referrer` para não perder esses metadados.
   - Usar `fetch("/api/telemetria/sessao", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, eventType, data }), keepalive: true }).catch(() => {})`.
3. **`iniciarSessaoTelemetria(path)`:**
   - Obtém/renova a sessão; se `isNewSession` for `true`, envia `session_start` com `{ path, referrer: document.referrer || "Direto", device: /Mobi|Android/i.test(navigator.userAgent) ? "Mobile" : "Desktop" }`.

---

### Passo 4.4 — Pop-up de Contribuição (`src/components/patterns/CartaoContribuicao/index.jsx`)

1. **Regras de estilo (`AGENTS.md`):**
   - Zero CSS externo: apenas `styled-components` com sufixo `Stl` em todos os componentes (`CartaoContainerStl`, `BotaoFecharStl`, `CampoInputStl`, etc.) usando tokens de `src/theme/theme.js` (`theme.colors.azul.medio`, `theme.colors.azulMaisClaro.escuro`, `theme.colors.clara.claro`, `theme.fontsFamily.titulos` e `theme.fontsFamily.paragrafos`), seguindo o padrão visual de `AvisoNovidadeIA`.
2. **Posicionamento, responsividade e frequência:**
   - Canto superior direito (`position: fixed; top: 84px; right: 20px; z-index: 950;`) para não colidir com `AvisoNovidadeIA` (`9997`) nem `AssistenteIA` (`9998–9999`) na parte inferior.
   - Em `@media (max-width: 480px)`: ajustar para `top: 12px; left: 12px; right: 12px; width: auto;` evitando sobreposição com o header mobile empilhado.
   - Timer de **2 minutos (`120000` ms)**: verificar `sessionStorage.getItem("n1_contribuicao_exibida")` **dentro** do callback do `setTimeout` (envolto em `try/catch`) e limpar o timer se o usuário abrir manualmente antes dos 2 minutos.
   - Ouvir `window.addEventListener("n1:abrir-contribuicao", ...)` (abre mesmo que a flag automática já esteja marcada) e tecla `Escape` para fechar.
3. **Formulário e envio:**
   - 3 campos opcionais: `nome` ("Seu nome (opcional)"), `origem` ("Onde encontrou o site? (opcional)"), `mensagem` ("Deixe sua sugestão, recado ou melhoria").
   - Impedir envio se todos os 3 campos estiverem vazios (botão desabilitado ou validação simples).
   - Ao enviar: chamar `enviarEventoTelemetria("feedback", { nome, origem, mensagem })`, exibir `"Obrigado pela contribuição!"` por `1800ms`, resetar campos, gravar `n1_contribuicao_exibida` e fechar.

---

### Passo 4.5 — Instrumentação nos Arquivos Existentes

1. **`pages/_app.js`:**
   - Importar `useEffect` do React e `CartaoContribuicao` via `next/dynamic(() => import("../src/components/patterns/CartaoContribuicao"), { ssr: false })`.
   - **Atenção (Rules of Hooks):** Declarar o `useEffect` **acima** do `if (isAdminRoute) return (...)`, colocando `if (isAdminRoute) return;` dentro do efeito.
   - Dentro do `useEffect`: chamar `iniciarSessaoTelemetria(router.asPath)` e registrar `router.events.on("routeChangeComplete", handleRouteChange)` onde `handleRouteChange` chama `if (!url.startsWith("/admin")) iniciarSessaoTelemetria(url)` (apenas para renovar sessão caso 30 min expirem na navegação SPA), removendo o listener com `router.events.off` no cleanup.
   - Renderizar `<CartaoContribuicao />` apenas no bloco público (`!isAdminRoute`).
2. **`src/screens/HomeScreen/index.js`:**
   - Abaixo de `<ComoFunciona />` dentro de `<MainConteinerStl>`, adicionar botão secundário estilizado (`BotaoContribuicaoStl`) com texto `"Deixar sugestão ou recado"` que dispara `window.dispatchEvent(new CustomEvent("n1:abrir-contribuicao"))`.
3. **`src/screens/PostScreen/index.js`:**
   - O componente recebe `{ id, nome, descricao, passo_a_passo }` (não existe objeto `manual` nem `titulo`).
   - Em `useEffect` separado (fora do guard `n1_view_manual_${id}` para registrar reaberturas na sessão, com dependências `[id, nome]`): `enviarEventoTelemetria("article_view", { id, title: nome })`.
   - Dentro de `copiarParaChamado()`, no `.then()` após `navigator.clipboard.writeText(...)`: `enviarEventoTelemetria("copy_ticket", { id, title: nome })`.
   - Dentro de `votar(tipo)`: `enviarEventoTelemetria("vote", { tipo })` (`"positivo"` ou `"negativo"`).
4. **`src/components/patterns/ModalBuscar/index.jsx`:**
   - No bloco `filtrados.length === 0` junto à chamada existente de `/api/telemetria/busca`, adicionar `enviarEventoTelemetria("zero_search", { termo })`.
5. **`src/components/patterns/AssistenteIA/index.jsx`:**
   - Em `enviar(e)` (estado `problema`): `enviarEventoTelemetria("ai_prompt", { prompt: problema.trim().slice(0, 100) })`.
   - Em `handleRefinar(textoAdicional)` (variável `texto`): `enviarEventoTelemetria("ai_prompt", { prompt: texto.slice(0, 100) })`.

---

## Parte 5 — Validação e Troubleshooting

### Checklist de Testes
1. **Lint e Build:**
   ```bash
   npm run lint
   npm run build
   ```
2. **Teste de filtro de bots (deve retornar `200` com `{"ok":true,"skippedBot":true}` e não enviar mensagem):**
   ```bash
   curl -X POST http://localhost:3000/api/telemetria/sessao \
     -H "Content-Type: application/json" \
     -H "User-Agent: Googlebot/2.1" \
     -d '{"sessionId":"teste-bot","eventType":"session_start","data":{"path":"/"}}'
   ```
   *(Nota: o próprio `User-Agent` padrão do `curl` também é bloqueado pela regex.)*
3. **Teste de exclusão de `/admin` e ausência de segredos no cliente:**
   - Acessar `http://localhost:3000/admin` e confirmar no DevTools (*Network*) que nenhuma chamada para `/api/telemetria/sessao` é disparada.
   - Confirmar que `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` não aparecem em `.next/static/`.
4. **Teste de fluxo humano completo:**
   - Abrir `http://localhost:3000` em navegador comum → confirmar recebimento da 1ª mensagem no Telegram.
   - Abrir 2 manuais, clicar em **Copiar para o Chamado**, votar 👍, buscar um termo inexistente e enviar uma pergunta à IA → confirmar que a **mesma mensagem** no Telegram foi editada.
   - Abrir o cartão de contribuição pela Home (ou aguardar 2 minutos) e enviar um recado → confirmar atualização na mesma mensagem.
5. **Teste de fallback sem Supabase:**
   - Remover temporariamente `SUPABASE_SERVICE_ROLE_KEY` do `.env.local`, reiniciar `npm run dev` e navegar → deve continuar enviando via `sendMessage` direto sem erros de RLS no console ou na UI.

### Problemas Comuns
- **Erro `400: chat not found` no Telegram:** O chat com o bot ainda não foi iniciado (`/start`) ou o `TELEGRAM_CHAT_ID` está incorreto.
- **Erro `400: can't parse entities`:** Caracteres `<`, `>` ou `&` não foram escapados antes do envio com `parse_mode: "HTML"`.
- **Variáveis `undefined` na Vercel:** Executar *Redeploy* na Vercel após cadastrar `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID`.

---

## Parte 6 — Checklist Final de Governança (`AGENTS.md`)

Ao concluir a implementação na branch `feature/telemetria-telegram`:
- [ ] Atualizar `AGENTS.md` (árvore de arquivos, variáveis de ambiente, tabela `telemetria_sessoes` e histórico).
- [ ] Atualizar `README.MD`.
- [ ] Atualizar o grafo estrutural do projeto executando `npx graphify` (ou adicionando `"graphify": "npx graphify"` em `package.json`).
- [ ] Rodar `npm run lint` e `npm run build` sem erros.
- [ ] Fazer commits semânticos e `git push -u origin feature/telemetria-telegram`.
