# Telemetria Leve de Acessos por Sessão no Telegram

* **Author:** Renato França
* **Date:** 2026-12-03

## Overview

Implementar uma telemetria leve de acessos humanos (<10 visitas/dia) para o **N1 GuidePro** (`n1_guide_pro`) que envia **1 mensagem no Telegram por sessão de navegador** (identificada por um UUID persistido em `localStorage`/cookie com janela de inatividade de 30 minutos) e a atualiza ao vivo usando `editMessageText` conforme o analista navega e interage na base de conhecimento.

O vínculo entre o `sessionId` e o `telegram_message_id` (junto do resumo acumulado da sessão) é salvo em uma tabela auxiliar no Supabase, com fallback para envio direto (`sendMessage`) caso o Supabase esteja indisponível. A notificação consolida horário, dispositivo, origem (referrer), artigos acessados, buscas sem resultado, cliques em "Copiar para o Chamado", votos de utilidade (👍/👎) e trecho truncado da requisição à IA. Tráfego de bots/crawlers conhecidos e acessos à rota `/admin` são ignorados, sem impacto de bloqueio ou peso para o usuário. O plano também prevê um manual completo e autossuficiente desde a criação do bot no `@BotFather`.

## Analysis

### 1. Arquitetura e Fluxo de Dados
* **Endpoint único (`POST /api/telemetria/sessao`):** Centralizar a formatação, filtragem de bots e envio ao Telegram em um único módulo servidor (`src/lib/telegramTelemetry.js`) e uma única rota (`pages/api/telemetria/sessao.js`), evitando duplicar lógica entre `avaliar.js`, `busca.js` e `diagnostico.js`.
* **Persistência de estado da sessão (Supabase):** Como as API Routes na Vercel são *serverless* e sem estado em memória entre invocações, é necessária uma tabela `telemetria_sessoes` (`session_id`, `telegram_message_id`, `payload` JSONB, `created_at`, `updated_at`) em `supabase/schema.sql`, com RLS ativo (acesso exclusivo via `SUPABASE_SERVICE_ROLE_KEY`) e limpeza automática de sessões antigas para manter o banco enxuto.
* **Pontos de integração existentes:**
  * `pages/_app.js` (quando `!isAdminRoute`): inicializa a sessão e acompanha navegação (`router.events`).
  * `src/screens/PostScreen/index.js`: emite eventos de leitura de artigo, `copiarParaChamado()` e `votar(tipo)`.
  * `src/components/patterns/ModalBuscar` / `BuscaContext.js`: emite evento de busca sem resultado.
  * `src/components/patterns/AssistenteIA` / `pages/api/ia/diagnostico.js`: emite trecho truncado (ex.: até 80–100 caracteres) da requisição à IA.

### 2. Custo, Simplicidade e Observabilidade
* **Custo zero:** A API do Telegram é gratuita e o volume (<10 visitas/dia, <100 chamadas/dia) fica muito abaixo dos limites da plataforma (~30 msg/s globais).
* **Sem poluição sonora:** No Telegram, `sendMessage` gera notificação push no início da sessão, enquanto `editMessageText` atualiza o cartão da sessão silenciosamente ao vivo.
* **Orçamento de complexidade:** Não usar bibliotecas pesadas de parsing de User-Agent (`ua-parser-js`) nem filas de retentativa. Uma detecção simples por regex no header `user-agent` e um helper cliente enxuto (<2 KB) resolvem o caso.

### 3. Performance e Experiência do Usuário
* **Envio não bloqueante (*fire-and-forget*):** O cliente nunca aguarda (`await`) a resposta da telemetria antes de copiar um chamado, votar ou trocar de página. O disparo usa `fetch(..., { keepalive: true })` para concluir mesmo se o usuário fechar a aba logo após o clique.
* **Zero CSS e zero impacto visual:** Nenhum componente visual novo é adicionado, mantendo a regra de zero CSS em `src/` e `pages/`.

### 4. Casos de Borda e Modos de Falha
* **Condição de corrida na abertura da sessão:** Se o evento inicial (`session_start`) e o primeiro evento de página/ação dispararem com milissegundos de diferença antes de `telegram_message_id` ser salvo no Supabase, duas mensagens podem ser criadas para a mesma sessão. Mitigação: consolidar `session_start` + página inicial em um único evento na criação do UUID, ou serializar/aguardar o primeiro registro antes de editar.
* **Erro `400: message is not modified` no Telegram:** Ocorre se o usuário clicar no mesmo artigo duas vezes e o texto renderizado não mudar. Mitigação: deduplicar itens no `payload` e tratar esse erro específico do Telegram como `200 OK` silencioso.
* **Limite de 4096 caracteres e escape HTML:** Usar `parse_mode: "HTML"` escapando `&`, `<` e `>` em todos os textos dinâmicos (buscas e prompts da IA) e limitar as listas exibidas (ex.: últimos 10 artigos, últimas 5 buscas/prompts) com corte seguro abaixo de 3900 caracteres.
* **Timeout da API do Telegram:** Usar `AbortSignal.timeout(4000)` no `fetch` do servidor para que uma lentidão do Telegram nunca trave a função serverless.
* **Fallback sem Supabase:** Se `adminClient` (`src/lib/supabaseAdmin.js`) estiver `null` ou falhar, enviar diretamente via `sendMessage` sem bloquear o usuário.
* **Semântica de sessão multi-aba (janela de 30 minutos):** O `sessionId` (UUID) é mantido em `localStorage`/cookie com timestamp da última atividade (`lastActivityAt`). Se o analista abrir um manual em uma nova aba dentro de 30 minutos, a mesma sessão e a mesma mensagem no Telegram são reutilizadas; após 30 minutos de inatividade, uma nova sessão é iniciada.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * 1 mensagem consolidada por sessão no Telegram, atualizada ao vivo via `editMessageText`.
  * Fallback para envio direto (`sendMessage`) se o Supabase estiver indisponível.
  * Registro de horário, dispositivo, origem (referrer), artigos lidos, buscas sem resultado, cliques em "Copiar para o Chamado", votos (👍/👎) e trecho truncado do prompt da IA.
  * Exclusão de `/admin` e filtragem de bots/crawlers conhecidos.
  * Manual completo e autossuficiente desde a criação do bot no `@BotFather` até testes e variáveis de ambiente.
* **Out-of-Scope Non-Goals:**
  * Rastreamento por endereço IP ou identificação nominal de usuário/login.
  * Painel web adicional no `/admin` para visualizar sessões do Telegram.
  * Filas de retentativa persistentes caso a API do Telegram esteja fora do ar.
  * Resumo diário agendado via Cron (pode ser avaliado futuramente se o tráfego crescer).

## Alternatives Weighed

1. **Envio direto por evento (`sendMessage`) sem estado no Supabase:** Rejeitado como fluxo principal por gerar de 5 a 15 notificações separadas por visita no Telegram; mantido apenas como **fallback** quando o Supabase estiver indisponível.
2. **Envio apenas ao fechar a aba (`pagehide` / `sendBeacon`):** Rejeitado porque navegadores mobile e fechamentos abruptos descartam beacons com frequência, além de atrasar a notificação até a saída do usuário.
3. **Resumo diário via Vercel Cron:** Rejeitado no momento porque remove a visibilidade imediata em um site de baixo tráfego (<10 acessos/dia).
4. **Uso exclusivo do Vercel Analytics + `/admin`:** Já existente, mas passivo (exige abrir o painel e não notifica eventos customizados como cópia de chamado ou trecho do prompt da IA).

## Key Decisions & Staging for Next Steps

* **Credenciais Server-Only:** `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` ficarão apenas no servidor (`.env.local`, `.env.local.example` e Vercel), nunca com prefixo `NEXT_PUBLIC_`.
* **Estratégia de sessão:** UUID em `localStorage`/cookie (janela de inatividade de 30 minutos) + tabela `telemetria_sessoes` no Supabase + `editMessageText` com `parse_mode: "HTML"`.
* **Entregáveis esperados na etapa de design/implementação:** Código completo na branch dedicada + atualização de `AGENTS.md` e `graphify` + manual completo passo a passo (incluindo `@BotFather`, `getUpdates`, SQL no Supabase, variáveis e testes).
