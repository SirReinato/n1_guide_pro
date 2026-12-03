# Telemetria Leve no Telegram e Cartão de Contribuição — N1 GuidePro

*   **Author:** Renato França
*   **Status:** Draft
*   **Date:** 2026-12-03

--------------------------------------------------------------------------------

## Overview

Este documento especifica a implementação de uma telemetria leve de acessos humanos para o **N1 GuidePro** (`n1_guide_pro`) integrada ao **Telegram**, acompanhada de um **pop-up discreto de contribuição / cartão de visita** opcional e de um **manual completo e autossuficiente** de implantação (desde a criação do bot no `@BotFather`).

Como o site possui baixo volume de tráfego (menos de 10 acessos humanos por dia), o objetivo é consolidar cada visita em **uma única mensagem no Telegram por sessão** (janela de inatividade de 30 minutos em `localStorage`/cookie), atualizada ao vivo via `editMessageText` conforme o usuário navega pelos manuais, faz buscas sem resultado, copia procedimentos para chamados, avalia utilidade, consulta o Assistente IA ou envia uma contribuição voluntária.

## The Problem

Atualmente, o N1 GuidePro já possui `@vercel/analytics`, `@vercel/speed-insights` (em `pages/_app.js`) e o registro de buscas sem resultado em `/api/telemetria/busca`. Porém, essas ferramentas são **passivas**: exigem que o mantenedor acesse o painel da Vercel ou do Supabase manualmente, não oferecem visibilidade em tempo real de uma sessão completa (quais manuais foram lidos, se houve cópia para chamado, qual trecho foi perguntado à IA) e não oferecem um canal direto para o visitante deixar um recado ou dizer onde encontrou o site.

A solução proposta resolve isso com custo zero de infraestrutura:
1. **Notificação consolidada por sessão no Telegram:** 1 visita = 1 mensagem atualizada ao vivo via `editMessageText` (com estado salvo no Supabase e fallback para envio direto via `sendMessage` caso o banco esteja indisponível).
2. **Filtragem de ruído:** Descarte de bots/crawlers conhecidos e exclusão total da rota `/admin`.
3. **Zero impacto na performance:** Disparos não bloqueantes (`keepalive: true`) sem atrasar a navegação ou ações do usuário.
4. **Pop-up discreto de contribuição:** Exibido após alguns minutos no canto superior (sem colidir com os widgets da IA na parte inferior), apenas uma vez por sessão, com botão discreto na Home para reabertura manual.

## Goals

*   Enviar exatamente **1 mensagem inicial** no Telegram por sessão de navegador (janela de inatividade de 30 minutos) e atualizá-la silenciosamente via `editMessageText` a cada novo evento relevante.
*   Consolidar na mensagem: horário de início/última atividade, tipo de dispositivo, origem (`referrer`), artigos acessados, buscas sem resultado, cliques em "Copiar para o Chamado", votos (👍/👎), trecho truncado da requisição à IA e eventual recado enviado pelo pop-up de contribuição.
*   Ignorar rotas `/admin` e filtrar User-Agents de bots/crawlers para evitar notificações falsas.
*   Garantir **zero impacto perceptível ao usuário**: nenhuma ação bloqueante e falha silenciosa caso a API do Telegram ou o Supabase estejam indisponíveis.
*   Disponibilizar um pop-up discreto (canto superior, após tempo configurável de permanência, máximo 1 vez por sessão + botão discreto na Home) com campos opcionais de **Nome**, **Sugestão/Recado/Melhoria** e **Onde encontrou o site**.
*   Entregar um manual passo a passo completo que permita recriar toda a solução do zero (incluindo `@BotFather`, obtenção de `chat_id`, SQL no Supabase, variáveis de ambiente e validação).

## Non-Goals

*   Identificação nominal obrigatória de usuários, login ou rastreamento por endereço IP.
*   Criação de novos painéis ou tabelas de visualização de sessões dentro de `/admin`.
*   Fila de retentativas persistente ou garantia de entrega estrita (*at-least-once*) caso a API do Telegram esteja fora do ar.
*   Resumo diário agendado por Cron (fora do escopo atual devido ao baixo volume diário).

## Critical User Journeys (CUJs)

### CUJ 1: Visita humana e atualização ao vivo da sessão no Telegram
*   **Given**: Um analista acessa a Home (`/`) ou um manual (`/posts/[id]`) com navegador comum (não-bot) e variáveis `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` configuradas no servidor.
*   **When**: A sessão é iniciada (ou retomada dentro de 30 minutos), o analista abre dois manuais, copia um procedimento para o chamado, vota 👍 e faz uma pergunta curta ao Assistente IA.
*   **Then**: O mantenedor recebe 1 notificação inicial no Telegram e vê a mesma mensagem ser atualizada silenciosamente com os artigos lidos, o clique de cópia, o voto e o trecho truncado da pergunta à IA, sem qualquer atraso na interface do analista.

### CUJ 2: Envio opcional pelo pop-up discreto de contribuição
*   **Given**: O analista permanece no site por X minutos (sem ter fechado ou enviado o pop-up nesta sessão) ou clica no botão discreto na Home.
*   **When**: O pop-up abre no canto superior e o usuário preenche opcionalmente nome, onde encontrou o site e um recado/sugestão, clicando em enviar.
*   **Then**: O pop-up fecha imediatamente, não reaparece automaticamente na mesma sessão, e o recado é anexado à mensagem daquela sessão no Telegram.

### CUJ 3: Resiliência a falhas e exclusão de ruído
*   **Given**: Um crawler (ex.: `Googlebot`) acessa `/`, um administrador acessa `/admin`, ou o Supabase/Telegram está temporariamente indisponível.
*   **When**: A página é carregada ou uma ação é executada.
*   **Then**: Crawlers e `/admin` não disparam notificações; se apenas o Supabase falhar, o servidor faz fallback para envio direto (`sendMessage`) no Telegram; se o Telegram falhar, o usuário final não vê erro algum.

## Technical Plan (Architecture)

A arquitetura centraliza toda a comunicação com a API do Telegram no servidor (`pages/api/telemetria/sessao.js` + `src/lib/telegramTelemetry.js`), mantendo o cliente (`src/lib/clientTelemetry.js`) mínimo, não bloqueante e isolado de credenciais.

```mermaid
flowchart LR
    subgraph Client["Navegador (pages/_app.js, PostScreen, ModalBuscar, AssistenteIA, CartaoContribuicao)"]
        S["clientTelemetry.js\n(UUID em localStorage + janela 30 min)"]
    end

    subgraph Server["Next.js API Route (Server-only)"]
        API["POST /api/telemetria/sessao\n(Filtro de bots + validação)"]
        SVC["telegramTelemetry.js\n(Render HTML + escape + truncamento)"]
    end

    subgraph Data["Persistência e Mensageria"]
        DB[("Supabase\ntelemetria_sessoes")]
        TG["Telegram Bot API\nsendMessage / editMessageText"]
    end

    S -- "fetch keepalive (fire-and-forget)" --> API
    API --> SVC
    SVC <-- "Lê/atualiza payload + message_id" --> DB
    SVC -- "1ª vez: sendMessage\nAtualizações: editMessageText\n(Fallback sem DB: sendMessage)" --> TG
```

### 1. Identificação de Sessão no Cliente (`src/lib/clientTelemetry.js`)
*   **Janela deslizante de 30 minutos:** Armazena em `localStorage` um objeto `{ sessionId, lastActivityAt }` (com fallback em `sessionStorage`/memória caso `localStorage` esteja bloqueado). A cada evento, se `(agora - lastActivityAt) > 30 min`, um novo UUID é gerado; caso contrário, o `sessionId` atual é mantido e `lastActivityAt` é renovado. Isso garante que abas diferentes do mesmo navegador dentro de 30 minutos compartilhem a mesma sessão.
*   **Consolidação da abertura:** No primeiro acesso da sessão, o cliente captura `path`, `referrer` (`document.referrer || "Direto"`) e tipo de dispositivo simplificado (Desktop/Mobile) e envia um único evento inicial (`session_start`), evitando disparos duplicados na montagem inicial.
*   **Disparo não bloqueante:** Todas as chamadas usam `fetch("/api/telemetria/sessao", { method: "POST", keepalive: true })` dentro de `try/catch` silencioso, sem `await` no fluxo de UI.
*   **Exclusões no cliente:** Não inicializa nem dispara em rotas `/admin` ou quando `navigator.webdriver === true`.

### 2. Pontos de Instrumentação Existentes
*   `pages/_app.js`: Inicializa a sessão quando `!isAdminRoute`, escuta `router.events` (`routeChangeComplete`) para registrar navegação em `/` e `/posts/[id]` (ignorando `/admin`), e monta `CartaoContribuicao` via `next/dynamic(..., { ssr: false })`.
*   `src/screens/PostScreen/index.js`: Emite evento `article_view` (com `id` e `titulo` do manual), `copy_ticket` dentro de `copiarParaChamado()` e `vote` (`positivo`/`negativo`) dentro de `votar(tipo)`.
*   `src/components/patterns/ModalBuscar/index.jsx` (ou junto à chamada de `/api/telemetria/busca`): Emite evento `zero_search` com o termo buscado quando não há resultados.
*   `src/components/patterns/AssistenteIA/index.jsx`: Emite evento `ai_prompt` com o texto truncado (máximo ~100 caracteres) da pergunta enviada ao `/api/ia/diagnostico`.
*   `src/screens/HomeScreen/index.js`: Adiciona um botão discreto alinhado ao tema (`Theme` / `Stl`) que dispara `window.dispatchEvent(new CustomEvent("n1:abrir-contribuicao"))` para abrir manualmente o cartão de contribuição.

### 3. Pop-up Discreto de Contribuição (`src/components/patterns/CartaoContribuicao/index.jsx`)
*   **Gatilho e frequência:** Um timer inicia na montagem do app público e exibe o cartão no **canto superior direito** após **2 minutos** (`120_000 ms`, configurável via constante), apenas se a flag `sessionStorage.getItem("n1_contribuicao_exibida")` não existir. Ao abrir, fechar no `X` ou enviar, a flag é gravada para não reaparecer automaticamente na mesma sessão.
*   **Abertura manual:** Ouve o evento customizado `n1:abrir-contribuicao` disparado pelo botão discreto na Home, permitindo envio voluntário a qualquer momento.
*   **Formulário:** 3 campos opcionais/leves (*Nome*, *Onde encontrou o site* e *Sugestão, recado ou melhoria*), estilizados exclusivamente com `styled-components` (sufixo `Stl` e tokens de `src/theme/theme.js`). Ao enviar, dispara o evento `feedback` para `/api/telemetria/sessao` e fecha com confirmação breve.

### 4. Backend, Persistência e API do Telegram
*   **Rota `pages/api/telemetria/sessao.js`:** Aceita apenas `POST`, valida `sessionId` e `eventType`, descarta requisições cuja rota seja `/admin` ou cujo `user-agent` corresponda a bots/crawlers conhecidos (`bot`, `crawl`, `spider`, `slurp`, `lighthouse`, `vercel`, `headlesschrome`, `curl`, `wget`, etc.) ou esteja vazio.
*   **Tabela `telemetria_sessoes` (`supabase/schema.sql`):**
    *   Colunas: `session_id TEXT PRIMARY KEY`, `telegram_message_id BIGINT`, `payload JSONB NOT NULL DEFAULT '{}'`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `updated_at TIMESTAMPTZ DEFAULT NOW()`.
    *   Segurança: RLS habilitado sem políticas públicas (acesso exclusivo via `adminClient` com `SUPABASE_SERVICE_ROLE_KEY`).
    *   Limpeza automática: Ao inserir nova sessão, remove registros com `updated_at < NOW() - INTERVAL '7 days'` para manter o banco enxuto.
*   **Serviço `src/lib/telegramTelemetry.js`:**
    *   Verifica `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID`; se ausentes, encerra silenciosamente (`{ ok: true, skipped: true }`).
    *   Lê a sessão no Supabase (se `adminClient` disponível), faz *merge* idempotente no `payload` (deduplicando artigos, acumulando buscas sem resultado, contadores de cópia/votos, prompts truncados e recados) e renderiza a mensagem em `parse_mode: "HTML"` com escape de `&`, `<` e `>` e limite seguro abaixo de 3900 caracteres.
    *   Se `telegram_message_id` já existir, chama `editMessageText` (tratando `"message is not modified"` como sucesso). Caso contrário, chama `sendMessage` e salva o `message_id` retornado no Supabase.
    *   **Fallback:** Se `adminClient` for `null` ou a consulta ao Supabase falhar, envia uma notificação direta via `sendMessage` com os dados do evento atual.
    *   Todas as chamadas `fetch` ao Telegram usam `AbortSignal.timeout(4000)` e `try/catch` para nunca impactar o cliente.

## Alternatives Considered

### Alternative A: Envio direto por evento (`sendMessage`) sem estado no Supabase
*   **Pros**: Não exige criar tabela nova no Supabase (`telemetria_sessoes`).
*   **Cons**: Gera de 5 a 15 notificações separadas no Telegram para uma única visita, fragmenta o contexto da sessão e aumenta o ruído sonoro.
*   **Reason for Rejection**: Rejected by author: prefere 1 mensagem consolidada por sessão atualizada ao vivo, mantendo o envio direto apenas como fallback automático caso o Supabase falhe.

### Alternative B: Acumular no cliente e enviar apenas ao fechar a aba (`pagehide` / `sendBeacon`)
*   **Pros**: Reduz chamadas à API durante a navegação e dispensa `editMessageText`.
*   **Cons**: Navegadores mobile e fechamentos abruptos frequentemente descartam ou atrasam o `sendBeacon`, além de atrasar a visibilidade até o usuário sair do site.
*   **Reason for Rejection**: Rejected by author: menor confiabilidade de entrega e perda da atualização em tempo real durante a sessão.

### Alternative C: Resumo diário agendado via Vercel Cron
*   **Pros**: Apenas 1 mensagem por dia e zero ruído em tempo real.
*   **Cons**: Exige configurar Vercel Cron, atrasa a percepção de buscas sem resultado ou dúvidas na IA e não atende à preferência de acompanhamento imediato em um site com menos de 10 acessos/dia.
*   **Reason for Rejection**: Rejected by author: baixo volume diário torna a notificação em tempo real por sessão mais útil e simples.

### Alternative D: Identificação por endereço IP ou `sessionStorage` puro
*   **Pros**: Não exige gerenciar expiração de timestamp em `localStorage`.
*   **Cons**: IP confunde vários analistas na mesma rede corporativa/VPN como uma única pessoa; `sessionStorage` puro quebra a sessão se o analista abrir um manual em nova aba.
*   **Reason for Rejection**: Rejected by author: `localStorage` com janela de inatividade de 30 minutos agrupa abas da mesma visita sem depender de IP.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Segurança & Privacidade:** `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` são variáveis estritamente *server-only* (nunca prefixadas com `NEXT_PUBLIC_`). A tabela `telemetria_sessoes` tem RLS habilitado sem acesso público (`anon`), sendo manipulada apenas pelo `adminClient`. Prompts da IA são truncados (~100 caracteres) e todos os campos dinâmicos passam por escape HTML (`&`, `<`, `>`).
*   **Performance & Latência:** Disparos no cliente usam `fetch(..., { keepalive: true })` sem `await` na thread principal. No servidor, chamadas ao Telegram usam `AbortSignal.timeout(4000)` e qualquer falha retorna resposta silenciosa sem degradar a experiência do usuário.
*   **Rollout & Rollback:** Sem `TELEGRAM_BOT_TOKEN` ou `TELEGRAM_CHAT_ID` configurados, o serviço encerra como *no-op* seguro. Caso a tabela `telemetria_sessoes` ainda não tenha sido criada no Supabase, o fluxo degrada automaticamente para envio direto (`sendMessage`).

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Target Files to Create/Modify

#### 1. `.env.local.example` (Modify)
*   **Type / Scope**: Configuração de ambiente (server-only)
*   **Proposed Changes**: Documentar `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` sem prefixo `NEXT_PUBLIC_`.

#### 2. `supabase/schema.sql` (Modify)
*   **Type / Scope**: Schema PostgreSQL + RLS
*   **Proposed Changes**: Adicionar a tabela `telemetria_sessoes` (`session_id TEXT PRIMARY KEY`, `telegram_message_id BIGINT`, `payload JSONB NOT NULL DEFAULT '{}'`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `updated_at TIMESTAMPTZ DEFAULT NOW()`), índice em `updated_at` e `ALTER TABLE telemetria_sessoes ENABLE ROW LEVEL SECURITY;` (sem políticas públicas, restringindo ao `service_role`).

#### 3. `src/lib/telegramTelemetry.js` (Create)
*   **Type / Scope**: Serviço Server-only (Formatação, Persistência de Sessão e Telegram Bot API)
*   **Proposed Changes**:
    *   Exportar `isBotUserAgent(ua)` com regex para crawlers/bots/CLI comuns (`bot`, `crawl`, `spider`, `slurp`, `lighthouse`, `vercel`, `headlesschrome`, `curl`, `wget`, `python-requests`) e UA vazio.
    *   Exportar `registrarEventoTelegram({ sessionId, eventType, data, userAgent })`: retorna cedo se `TELEGRAM_BOT_TOKEN` ou `TELEGRAM_CHAT_ID` faltarem, ou se `isBotUserAgent(userAgent)` for verdadeiro.
    *   Fazer *merge* idempotente no `payload` (horário início/última atividade, dispositivo, `referrer`, lista única de artigos lidos, buscas sem resultado, contadores de `copy_ticket` e votos `positivo`/`negativo`, trechos truncados de prompts à IA até 100 chars, e recado do `CartaoContribuicao`).
    *   Renderizar texto HTML escapando `&`, `<`, `>` e truncando abaixo de 3900 caracteres.
    *   Se `adminClient` (`src/lib/supabaseAdmin.js`) disponível: buscar/upsert na tabela `telemetria_sessoes` (limpando registros > 7 dias), chamar `sendMessage` na primeira vez (salvando `telegram_message_id`) ou `editMessageText` nas seguintes (tratando `"message is not modified"` como `ok: true`).
    *   Se `adminClient` indisponível ou falhar: fallback para `sendMessage` direto com o resumo do evento atual. Todas as chamadas HTTP usam `AbortSignal.timeout(4000)` e `try/catch`.

#### 4. `pages/api/telemetria/sessao.js` (Create)
*   **Type / Scope**: Next.js API Route (`POST /api/telemetria/sessao`)
*   **Proposed Changes**: Validar método `POST`, validar `sessionId` (string não vazia <= 64 chars) e `eventType` permitido (`session_start`, `article_view`, `zero_search`, `copy_ticket`, `vote`, `ai_prompt`, `feedback`), ignorar se `data.path` começar com `/admin`, invocar `registrarEventoTelegram(...)` e responder sempre `200` com `{ ok: true }` (ou `405`/`400` para método/payload inválido) sem expor detalhes internos.

#### 5. `src/lib/clientTelemetry.js` (Create)
*   **Type / Scope**: Helper Client-only (`sessionId` + `fetch keepalive`)
*   **Proposed Changes**:
    *   Gerenciar `n1_telemetria_sessao` em `localStorage` (`{ sessionId, lastActivityAt }`) com janela de inatividade de 30 minutos (`30 * 60 * 1000` ms) e fallback em `sessionStorage`/memória.
    *   Exportar `iniciarSessaoTelemetria(path)` (dispara `session_start` uma única vez ao criar ou renovar a sessão, com `referrer` e dispositivo Desktop/Mobile) e `enviarEventoTelemetria(eventType, data)`.
    *   Ignorar se `window.location.pathname.startsWith('/admin')` ou `navigator.webdriver === true`. Usar `fetch('/api/telemetria/sessao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })` dentro de `try/catch` silencioso.

#### 6. `src/components/patterns/CartaoContribuicao/index.jsx` (Create)
*   **Type / Scope**: Componente UI React + `styled-components` (sufixo `Stl`, zero CSS externo)
*   **Proposed Changes**:
    *   Exibir cartão discreto fixo no canto superior direito após 2 minutos (`120000` ms) de permanência na página, apenas se `sessionStorage.getItem('n1_contribuicao_exibida')` não estiver marcado.
    *   Ouvir evento global `n1:abrir-contribuicao` para abertura manual a qualquer momento pela Home.
    *   Formulário com 3 campos opcionais: *Nome*, *Onde encontrou o site* e *Sugestão, recado ou melhoria*. Ao enviar (desde que ao menos um campo tenha conteúdo), chama `enviarEventoTelemetria('feedback', ...)` sem bloquear a UI, exibe confirmação curta e fecha.

#### 7. `pages/_app.js` (Modify)
*   **Type / Scope**: Bootstrap público da aplicação
*   **Proposed Changes**: Carregar `CartaoContribuicao` via `next/dynamic(..., { ssr: false })` quando `!isAdminRoute`; inicializar `iniciarSessaoTelemetria(router.asPath)` no `useEffect` público e acompanhar mudanças de rota (`router.events`) ignorando `/admin`.

#### 8. `src/screens/HomeScreen/index.js` (Modify)
*   **Type / Scope**: Tela inicial pública
*   **Proposed Changes**: Adicionar um botão discreto estilizado com `styled-components` (sufixo `Stl`, tokens de `src/theme/theme.js`) para abrir o cartão de contribuição via `window.dispatchEvent(new CustomEvent('n1:abrir-contribuicao'))`.

#### 9. `src/screens/PostScreen/index.js` (Modify)
*   **Type / Scope**: Tela de leitura de manual
*   **Proposed Changes**: Chamar `enviarEventoTelemetria('article_view', { id, titulo })` ao carregar o manual, `enviarEventoTelemetria('copy_ticket', { id, titulo })` em `copiarParaChamado()` e `enviarEventoTelemetria('vote', { id, titulo, tipo })` em `votar(tipo)`.

#### 10. `src/components/patterns/ModalBuscar/index.jsx` (Modify)
*   **Type / Scope**: Busca global
*   **Proposed Changes**: Junto ao disparo já existente para `/api/telemetria/busca` (quando uma busca não retorna resultados), chamar `enviarEventoTelemetria('zero_search', { termo })`.

#### 11. `src/components/patterns/AssistenteIA/index.jsx` (Modify)
*   **Type / Scope**: Assistente IA (Gemini)
*   **Proposed Changes**: Ao enviar uma pergunta para `/api/ia/diagnostico`, chamar `enviarEventoTelemetria('ai_prompt', { prompt: texto.slice(0, 100) })` de forma não bloqueante.

#### 12. `AGENTS.md`, `README.MD` e `graphify` (Modify)
*   **Type / Scope**: Governança e documentação estrutural (Regras 1 e 6 de `AGENTS.md`)
*   **Proposed Changes**: Atualizar árvore de arquivos, tabela de variáveis de ambiente, modelo de dados (`telemetria_sessoes`) e histórico em `AGENTS.md`, atualizar `README.MD` com as novas variáveis/recurso e executar `graphify`.

#### 13. `00-anything/01 - telemetria telegram 2026-12-03/MANUAL_IMPLEMENTACAO_TELEMETRIA_TELEGRAM.md` (Create)
*   **Type / Scope**: Manual completo e autossuficiente
*   **Proposed Changes**: Guia passo a passo completo contendo: (1) criação do bot no `@BotFather` e obtenção de `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` via `getUpdates`; (2) configuração das variáveis em `.env.local` e Vercel; (3) execução do SQL no Supabase (`telemetria_sessoes`); (4) arquitetura e implementação de cada arquivo; (5) testes de validação e troubleshooting.

### Verification Plan

*   **Static Analysis & Linting**: `npm run lint` sem erros ou avisos novos.
*   **Compilation/Build**: `npm run build` concluindo com sucesso (verificando ausência de erros de SSR/hidratação com `styled-components`).
*   **Security Check**: Confirmar que `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` não possuem prefixo `NEXT_PUBLIC_` e não aparecem no bundle cliente.
*   **Functional / Integration Tests**:
    *   Requisição `POST /api/telemetria/sessao` com `User-Agent: Googlebot` ou `path: "/admin"` deve ser ignorada silenciosamente.
    *   Sessão normal deve criar 1 mensagem no Telegram via `sendMessage` e atualizá-la via `editMessageText` ao navegar em `/posts/[id]`, copiar chamado, votar, buscar sem resultado, consultar IA e enviar o `CartaoContribuicao`.
    *   Com `SUPABASE_SERVICE_ROLE_KEY` ausente, deve cair no fallback direto (`sendMessage`) sem erro HTTP.

--------------------------------------------------------------------------------

*Drafted with EGM*
