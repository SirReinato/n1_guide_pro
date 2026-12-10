# AGENTS.md — N1 GuidePro (`n1_guide_pro`)

> **🤖 LEIA ISTO PRIMEIRO.** Este arquivo é a fonte da verdade e o ponto de entrada obrigatório para qualquer modelo de IA ou agente autônomo (Cursor, Claude, Gemini, Copilot, Codex, ChatGPT etc.) que for analisar, criar ou modificar código neste projeto.
> Ele documenta a arquitetura, convenções, stack técnica, estrutura de pastas, regras operacionais, estratégia de testes, segurança e fluxo de tarefas. Leia-o **integralmente** antes de inspecionar ou alterar qualquer arquivo.

---

## ⚠️ REGRAS OBRIGATÓRIAS (ARQUIVO, GIT, GESTÃO & ESTRUTURAÇÃO)

### 1. Toda alteração estrutural DEVE atualizar este `AGENTS.md` no mesmo commit/tarefa

Considera-se "alteração estrutural" qualquer uma das seguintes ações (lista não exaustiva):

* Criar, renomear, mover ou remover arquivos e pastas em `pages/`, `src/`, `public/`, `supabase/`, `scripts/`, `tests/` ou na raiz.
* Criar, modificar ou remover **páginas, rotas (`pages/` e `pages/api/`), screens, componentes, contexts, hooks, services, libs, schemas SQL ou testes funcionais**.
* Adicionar, atualizar (major) ou remover **dependências** ou scripts no `package.json`.
* Adicionar ou alterar **variáveis de ambiente** (e espelhar no `.env.local.example`).
* Implementar ou alterar **regras de negócio**, modelos de dados, schemas de validação ou integrações com APIs/bancos (Supabase / Gemini).
* Adotar novas convenções de arquitetura, padrões de estilo, bibliotecas, regras de segurança ou fluxos de deploy/CI/CD.

**Como atualizar este arquivo após uma alteração estrutural:**
1. Atualize a seção correspondente neste documento (árvore de pastas, tabela de rotas, stack, variáveis, modelo de dados, etc.).
2. Registre uma nova entrada na tabela de [Histórico de alterações deste arquivo](#-histórico-de-alterações-deste-arquivo) contendo data (YYYY-MM-DD) e resumo conciso do que mudou.
3. Se a alteração afetar a experiência direta do usuário ou a configuração do projeto, atualize também o `README.MD`.

> ⛔ **Atenção:** Se uma IA finalizar uma tarefa estrutural sem atualizar este arquivo e seu histórico, **a tarefa é considerada incompleta e inválida**.

---

### 2. Fluxo obrigatório de Git: Nova Feature/Fix Branch + Push ao GitHub

Para garantir rastreabilidade, isolamento de escopo e facilidade em code reviews e auditorias:

* **NUNCA desenvolva ou commite diretamente na branch `main` (ou `master`) no dia a dia**.
* Toda nova implementação, melhoria, refatoração ou correção DEVE ser desenvolvida em uma branch dedicada:
  ```bash
  git checkout -b feature/nome-da-funcionalidade   # Para novas funcionalidades
  git checkout -b fix/nome-da-correcao            # Para correção de bugs
  git checkout -b refactor/nome-do-ajuste         # Para refatorações estruturais
  ```
* **Commits atômicos, granulares e semânticos (Conventional Commits)**:
  * Nunca crie commits genéricos ou vagos (como `"wip"`, `"update"`, `"ajustes"`, `"fix"`).
  * Use o padrão semântico: `feat:`, `fix:`, `refactor:`, `style:`, `docs:`, `chore:`, `test:`, `sec:`.
  * Descreva com clareza o escopo da alteração no título e, sempre que aplicável, inclua no corpo o *o quê* e o *porquê* da mudança.
* **Push obrigatório ao repositório remoto ao concluir**:
  ```bash
  git push -u origin <nome-da-branch>
  ```
  Isso viabiliza a criação imediata de Pull Requests e acompanhamento de versão.

> 🚀 **Exceção Única de Inicialização (`Initial Commit` na `main`):**
> Caso este modelo de `AGENTS.md` seja utilizado para iniciar um novo projeto do zero, a instalação inicial das dependências obrigatórias e criação da estrutura de pastas/arquivos base PODE ser commitada diretamente na branch `main` como o commit inaugural (`chore: initial project setup`). Como o **N1 GuidePro** já está em produção/evolução contínua na `main`, a proibição de commits diretos na `main` é **100% rígida e irrevogável** para qualquer tarefa.

---

### 3. Gestão e Decomposição de Demandas em Issues (Linear / MCP & Modo Copiável)

Sempre que uma nova atualização, funcionalidade ou refatoração for solicitada, o agente DEVE organizar o plano de execução em etapas antes ou durante o desenvolvimento:

1. **Decomposição em Etapas Lógicas e Funcionais**:
   * Divida a solicitação em issues granulares, sequenciais e independentes (ex: *Fase 1: Configuração do Serviço/API Route*, *Fase 2: Criação do Hook/Context*, *Fase 3: Interface e Componentes*, *Fase 4: Rota e Validação Funcional E2E*).
   * Cada issue deve ser autossuficiente e conter:
     - **Título claro e semântico** (ex: `feat(admin): adicionar filtro por categoria na moderação`).
     - **Objetivo funcional**: o que essa etapa entrega e por que é necessária.
     - **Passo a passo técnico**: arquivos exatos a criar/alterar e bibliotecas envolvidas.
     - **Critérios de aceitação (DoD)**: como validar que a etapa foi concluída com sucesso.

2. **Criação de Issues com Linear MCP Ativo**:
   * Se o ambiente possuir a integração do **Linear via MCP** habilitada, o agente deve **criar e registrar automaticamente essas issues** no projeto/time correspondente do Linear, associando labels, prioridades e estimativas adequadas.

3. **Formato Copiável para Agentes Sem Linear MCP**:
   * Em todas as respostas ou documentações de planejamento, forneça também um bloco claro com o conteúdo exato da **atividade do momento** e das etapas seguintes.
   * Esse bloco deve ser estruturado de forma que o desenvolvedor possa simplesmente **copiar e colar o texto em outro agente ou modelo de IA que não tenha o Linear MCP ativo**, e esse agente entenda perfeitamente o contexto, as restrições e o código que deve produzir sem precisar de instruções adicionais.

4. **Replanejamento e Adaptação Dinâmica de Planos Futuros**:
   * Se durante o desenvolvimento de uma etapa surgirem novos requisitos, bloqueios técnicos ou o usuário alterar decisões arquiteturais, o agente DEVE **atualizar imediatamente as issues e etapas futuras** (seja atualizando os cards no Linear via MCP, seja reescrevendo o roteiro no plano).
   * Nunca prossiga com um plano defasado; o backlog e as próximas etapas devem sempre refletir a realidade mais recente.

---

### 4. Proibição de Arquivos Markdown, Relatórios EGM e Testes na Raiz (`00-anything/`)

* **PROIBIDO** gerar, salvar ou descarregar arquivos de rascunho, drafts, specs temporárias, testes avulsos, relatórios de auditoria/crítica/síntese de agentes EGM (`critic_report.md`, `goldfish_review_report.md`, `implementation_readiness_report.md`, `intermediate_zoom_out_report.md`, `concepts_brief.md`, `design_draft.md` etc.) ou anotações na raiz do repositório.
* A raiz do repositório deve conter **exclusivamente** os arquivos de governança e configuração estruturais (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `README.MD`, `package.json`, `next.config.js`, `playwright.config.js`, `instalacao.json` e dotfiles essenciais).
* **Diretório Obrigatório (`00-anything/`)**: Todos os arquivos de ideação, design, reviews de EGM, relatórios de subagentes, artefatos de testes ou documentações exploratórias DEVEM ser alocados dentro do diretório `00-anything/` na raiz do projeto.
* **Padrão Obrigatório de Subpastas por Implementação**:
  Sempre que iniciar uma sessão de EGM, brainstorm, refatoração estrutural, suíte de testes ou planejamento de uma nova feature/implementação, o agente DEVE criar uma nova subpasta dentro de `00-anything/` seguindo rigorosamente o formato:
  ```text
  00-anything/{sequencial_2_digitos} - {nome-da-implementacao} {data-yyyy-mm-dd}/
  ```
  * Exemplo 1: `00-anything/01 - indice lateral nesta pagina 2026-12-03/`
  * Exemplo 2: `00-anything/02 - busca com unaccent postgres 2026-12-10/`
* **Isolamento Total do Escopo**: Todos os arquivos que essa estruturação, teste ou execução for produzir devem ser salvos exclusivamente dentro dessa subpasta correspondente. É terminantemente proibido espalhar arquivos auxiliares fora dela.
* **Numeração Sequencial Contínua**: Verifique as subpastas já existentes em `00-anything/` e incremente o numeral sequencial de 2 dígitos (`01`, `02`, `03`...) em ordem cronológica crescente.

---

### 5. Regra de Construção Literal e Anti-Alucinação (Zero Pré-Concepção)

* **PROIBIDO INVENTAR REQUISITOS OU FUNCIONALIDADES NÃO SOLICITADAS**: O agente **NUNCA** deve criar páginas, modelos de dados, endpoints, fluxos de negócio ou componentes temáticos que não tenham sido explicitamente solicitados pelo usuário ou documentados neste `AGENTS.md`.
* Toda nova demanda deve seguir estritamente o escopo pedido pelo usuário e o domínio já estabelecido do **N1 GuidePro** (base de conhecimento N1, manuais passo a passo, busca global, Assistente IA e moderação `/admin`).
* Em projetos novos derivados deste modelo, mantenha inicialização estritamente genérica sem inferir nicho pelo nome da pasta.

---

### 6. Dependência Obrigatória: `graphify` (Sincronização Contínua com `AGENTS.md`)

* **Instalação e Presença Obrigatória**: O projeto DEVE manter a biblioteca `graphify` disponível como dependência de desenvolvimento (`npm install -D graphify` ou executada via `npx graphify`).
* **Simbiose e Complementaridade**: O `AGENTS.md` e o `graphify` agem sempre juntos: o `AGENTS.md` fornece o contexto semântico, arquitetural e as regras operacionais para as IAs, enquanto o `graphify` mapeia visualmente as relações estruturais e o grafo de dependências do código.
* **Regra de Atualização Simultânea**: Toda e qualquer alteração estrutural no projeto (criação de rotas, páginas, API routes, componentes, services, contexts ou hooks) DEVE acionar a atualização do mapa do `graphify` no mesmo ciclo/commit em que o `AGENTS.md` for atualizado.
* **Configuração no Git e Scripts**:
  - Script no `package.json`: `"graphify": "npx graphify"`
  - A pasta gerada pelo graphify (`graphify-out/`) deve constar obrigatoriamente no `.gitignore` para evitar poluição do repositório, mas ser mantida atualizada localmente para consumo das IAs.

---

## 1. Visão geral

O **N1 GuidePro** (`n1-guide-pro`, versão `3.0.0`) é uma base de conhecimento interna para equipes de **suporte técnico N1 (help desk)**, construída em Next.js com navegação no estilo **Wiki.js**, busca rápida global, manuais passo a passo e um **Assistente de IA (Google Gemini)** que diagnostica problemas, sugere manuais existentes ou gera novos procedimentos sob demanda para moderação.

* **Objetivo do projeto:** Centralizar manuais práticos, fluxos de atendimento e procedimentos padronizados para agilizar o atendimento N1, permitindo copiar procedimentos formatados para o chamado, avaliar utilidade e moderar novos manuais gerados por IA.
* **Público-alvo:** Analistas de suporte técnico N1 e administradores/moderadores da base de conhecimento.
* **Status atual:** Versão 3.0 em produção/evolução com layout Wiki.js (`WikiLayout` + `Sidebar` + `ContentArea`), busca global (`Ctrl + K` / `/`), `RichText` com detecção automática de URLs/comandos/caminhos, integração Supabase + fallback JSON (`src/data/instalacao.json`), Assistente IA (Gemini), telemetria de buscas e painel `/admin`.

---

## 2. Stack técnica

| Camada | Tecnologia | Observações | 
| ----- | ----- | ----- | 
| **Framework & Build** | **Next.js 14** (`^14.2.13`) | Pages Router (`pages/`), SSG + ISR (60s em `/posts/[id]`) e API Routes (`pages/api/`) | 
| **Linguagem** | **JavaScript** (`.js` / `.jsx`) | Padrão modular ESM/CJS suportado pelo Next.js | 
| **UI Framework** | **React 18** (`^18.3.1`) | Componentes funcionais, hooks nativos e `next/dynamic` (`ssr: false`) para modais/IA | 
| **Ícones** | **react-feather** / **feather-icons** | Biblioteca padrão de ícones da interface | 
| **Estilização** | **styled-components 6** (`^6.1.13`) | Compilador SWC habilitado em `next.config.js` (`compiler: { styledComponents: true }`) e SSR configurado em `pages/_document.js`. **REGRA ESTRITA: ZERO CSS DENTRO DE `src/` e `pages/`**. Não utilize arquivos `.css`, `.scss` ou módulos CSS. Todo reset, tipografia, temas e estilizações vêm exclusivamente via `styled-components` (`createGlobalStyle` em `src/theme/GlobalStyle.js` e `src/theme/theme.js`). | 
| **Nomenclatura de Estilos** | **Sufixo `Stl` Obrigatório** | Todo novo styled-component (ou alterado) DEVE terminar obrigatoriamente com o sufixo `Stl` (ex.: `ContainerGeralStl`, `BannerHomeStl`). | 
| **Banco de Dados** | **Supabase** (`@supabase/supabase-js` `^2.45.4`) | PostgreSQL (`categorias`, `manuais`, `passos`) com fallback offline automático para `src/data/instalacao.json` | 
| **Inteligência Artificial** | **Google Gemini API** | Consumida exclusivamente via backend na rota `pages/api/ia/diagnostico.js` | 
| **Observabilidade & Deploy** | **Vercel** (`@vercel/analytics`, `@vercel/speed-insights`) | Deploy dinâmico na Vercel (sem `output: "export"`, habilitando API Routes) | 
| **Mapeamento de Arquitetura** | **graphify** | Dependência obrigatória para gerar o grafo estrutural do código. Atualizado em paridade com o `AGENTS.md`. | 
| **Orquestração Dev** | **concurrently** *(se aplicável)* | Caso serviços/emuladores locais sejam adicionados no futuro, unificar tudo sob `npm run dev`. | 
| **Testes Funcionais / E2E** | **Playwright** (`@playwright/test`) | Execução headless ultrarrápida com detecção dinâmica do Chromium da máquina atual | 
| **Segurança & SAST** | **Semgrep + npm audit** | Auditoria de dependências e análise estática contra XSS, injeções e vazamento de chaves | 
| **Qualidade de código** | **ESLint** (`next lint`) | Linting configurado pelo Next.js para manter conformidade e evitar erros em build | 

> 🚫 **Regra de Estilização Zero-CSS em `src/` e `pages/`:**
> Qualquer import de arquivo `.css` (como `import './styles.css'`) dentro de `src/` ou `pages/` é **estritamente proibido**. Todas as propriedades visuais devem ser expressas via `styled-components` ou pelo `<GlobalStyle />` (`src/theme/GlobalStyle.js`).

---

## 3. Comandos principais

| Comando | Descrição | 
| ----- | ----- | 
| `npm install` | Instala todas as dependências do projeto | 
| `npm run dev` | Inicia o servidor de desenvolvimento Next.js (`next dev`) em `http://localhost:3000` | 
| `npm run build` | Gera a build otimizada de produção no diretório `.next/` (`next build`) | 
| `npm run start` | Executa o servidor de produção após a build (`next start`) | 
| `npm run lint` | Executa a verificação estática do ESLint (`next lint`) — obrigatório rodar antes de finalizar tarefas | 
| `npm run migrar` | Executa `node scripts/migrarDados.js` para migrar manuais de `instalacao.json` para o Supabase | 
| `npm run graphify` | Executa o `graphify` para mapear a arquitetura e atualizar o grafo do projeto | 
| `npx playwright test` | Executa a suíte de testes funcionais E2E com Playwright em modo headless | 
| `npx playwright test --ui` | Executa os testes no modo interativo visual com timeline e DOM snapshot | 
| `npm audit` | Varre dependências do `package.json` em busca de CVEs conhecidas | 
| `npx semgrep scan --config auto` | Executa varredura SAST local para identificar vulnerabilidades no código fonte | 

### 3.1 Orquestração de Inicialização Unificada de Serviços (`npm run dev`)
Atualmente, o projeto consome o Supabase remoto (ou faz fallback automático para `src/data/instalacao.json`), portanto `npm run dev` (`next dev`) já sobe toda a aplicação em um único comando.

Caso venham a ser adicionados serviços locais (ex.: Supabase CLI local, emuladores, containers Docker ou workers auxiliares):
* **Comando Único Obrigatório**: Todos os serviços necessários para rodar a aplicação DEVEM ser orquestrados para inicializar conjuntamente através do comando `npm run dev` utilizando `concurrently`:
  ```json
  "scripts": {
    "dev": "concurrently \"npm run db:start\" \"next dev\""
  }
  ```
* **Zero Fricção para Agentes e Desenvolvedores**: Um único `npm run dev` deve subir todo o ecossistema de forma transparente e coordenada.

---

## 4. Variáveis de ambiente

No Next.js, apenas variáveis com o prefixo `NEXT_PUBLIC_` são expostas ao client-side (`process.env.NEXT_PUBLIC_*`). Variáveis sem esse prefixo ficam restritas exclusivamente ao servidor (API Routes, `getStaticProps`, `getServerSideProps` e scripts).

* Arquivo local de desenvolvimento: `.env.local` (nunca commitado, já listado no `.gitignore`).
* Arquivo de exemplo/documentação: `.env.local.example` (versionado no Git, sem valores sensíveis).

| Variável | Escopo | Utilidade | Exemplo | 
| ----- | ----- | ----- | ----- | 
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | URL do projeto Supabase | `https://SEU_PROJETO.supabase.co` | 
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Chave pública (anon/publishable) para leitura no Supabase | `sua_anon_ou_publishable_key` | 
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Chave administrativa do Supabase (escrita, telemetria e moderação `/admin`) | `sua_secret_key_para_admin` | 
| `GEMINI_API_KEY` | **Server-only** | Chave da Google Gemini API usada em `pages/api/ia/diagnostico.js` | `sua_gemini_api_key_aqui` | 
| `ADMIN_PASSWORD` | **Server-only** | Senha do painel `/admin` e segredo HMAC-SHA256 da sessão | `sua_senha_forte_aqui` | 
| `TELEGRAM_BOT_TOKEN` | **Server-only** | Token do bot criado no `@BotFather` para telemetria de sessões | `seu_token_do_botfather_aqui` | 
| `TELEGRAM_CHAT_ID` | **Server-only** | ID do chat/grupo destino das notificações no Telegram | `seu_chat_id_aqui` | 
| `CRON_SECRET` | **Server-only** | Segredo Bearer enviado pelo Vercel Cron para `/api/telemetria/resumo-diario` | `segredo_para_cron_vercel` | 

> ⚠️ **Princípio de Zero Segredos no Client-Side:** Variáveis prefixadas com `NEXT_PUBLIC_` são expostas publicamente no bundle JS final do navegador. **NUNCA** adicione `NEXT_PUBLIC_` em `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `ADMIN_PASSWORD`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CRON_SECRET` ou qualquer outra credencial privada.

---

## 5. Estrutura de pastas e arquivos

```text
n1_guide_pro/
├── 00-anything/                   # Diretório OBRIGATÓRIO para drafts, specs, relatórios EGM e testes
│   └── 01 - {nome} {yyyy-mm-dd}/  # Subpasta de isolamento por tarefa/implementação
├── AGENTS.md                      # Ponto de entrada e guia vivo para IAs e agentes (este arquivo)
├── CLAUDE.md, GEMINI.md           # Arquivos ponteiro apontando para AGENTS.md (Claude Code / Gemini CLI)
├── .github/copilot-instructions.md # Arquivo ponteiro apontando para AGENTS.md (GitHub Copilot)
├── README.MD                      # Apresentação do projeto e instruções de uso humano
├── package.json                   # Dependências, scripts e metadados
├── next.config.js                 # Configuração do Next.js (compiler.styledComponents: true)
├── vercel.json                    # Cron diário da Vercel (23:55 BRT -> /api/telemetria/resumo-diario)
├── playwright.config.js           # Configuração do Playwright (baseURL: http://localhost:3000)
├── .gitignore                     # Ignorados (node_modules/, .env, .env.local, .next/, out/, graphify-out/)
├── .env.local.example             # Template público de variáveis de ambiente
├── instalacao.json                # Arquivo legado na raiz (fonte atual do app fica em src/data/instalacao.json)
├── pages/                         # Next.js Pages Router (rotas SSR/SSG e API Routes)
│   ├── _app.js                    # Providers globais (BuscaProvider, MenuProvider), GlobalStyle e layout público
│   ├── _document.js               # SSR do styled-components e importação de fontes
│   ├── index.js                   # Rota "/" (Home estática)
│   ├── admin.js                   # Rota "/admin" (Painel de moderação com layout isolado)
│   ├── posts/
│   │   └── [id].js                # Rota "/posts/[id]" (Manual passo a passo com SSG + ISR 60s)
│   └── api/                       # Endpoints serverless Next.js
│       ├── manuais/
│       │   ├── index.js           # GET lista de manuais / POST novo manual
│       │   └── avaliar.js         # POST voto de utilidade (👍/👎) e métricas
│       ├── ia/
│       │   └── diagnostico.js     # Integração com Google Gemini API
│       ├── telemetria/
│       │   ├── busca.js           # Registra buscas sem resultado correspondente
│       │   ├── resumo-diario.js   # Cron diário (23:55 BRT) que envia total de acessos no Telegram
│       │   └── sessao.js          # Recebe eventos de sessão e atualiza notificação no Telegram
│       └── admin/
│           ├── login.js           # Autenticação HMAC-SHA256 do painel admin
│           └── manuais.js         # CRUD e moderação de manuais (autenticado)
├── src/
│   ├── components/
│   │   ├── layout/                # WikiLayout.jsx, Sidebar.jsx, ContentArea.jsx
│   │   ├── patterns/              # Header, Banner, ComoFunciona, Footer, ModalBuscar, AssistenteIA, AvisoNovidadeIA, CartaoContribuicao
│   │   ├── RichText/              # RichText.jsx, Box.jsx, CopyButton.jsx, detectors.js, inlineParser.js, boxes/*
│   │   ├── CardManuais/           # Card de resumo de manual
│   │   ├── LetreiroHeader/        # Letreiro informativo no cabeçalho
│   │   ├── ListaDeItens/          # Listagem de itens/manuais
│   │   ├── manuaisPesquisaForm/   # Formulário de pesquisa de manuais
│   │   └── passo_a_passo/         # Exibição de passos do manual
│   ├── context/                   # BuscaContext.js, MenuContext.js
│   ├── data/
│   │   └── instalacao.json        # Fallback offline local dos manuais
│   ├── lib/
│   │   ├── adminAuth.js           # Assinatura e verificação HMAC-SHA256 em tempo constante
│   │   ├── clientTelemetry.js     # Sessão client-side (30 min) e fila fetch keepalive
│   │   ├── supabase.js            # Cliente público Supabase (anon key)
│   │   ├── supabaseAdmin.js       # Cliente administrativo Supabase (service role - server-only)
│   │   └── telegramTelemetry.js   # Consolidação de sessão e envio/edição na Telegram Bot API
│   ├── screens/
│   │   ├── HomeScreen/            # Tela principal (Banner + ComoFunciona)
│   │   └── PostScreen/            # Tela de leitura de manual passo a passo
│   ├── service/
│   │   └── instalacoesService.js  # Camada de acesso a dados (Supabase + fallback instalacao.json)
│   └── theme/
│       ├── GlobalStyle.js         # Reset CSS completo e estilos base via createGlobalStyle
│       └── theme.js               # Tokens de cores, fontes, tamanhos e componentes base estilizados
├── supabase/
│   └── schema.sql                 # DDL das tabelas (categorias, manuais, passos)
├── scripts/
│   └── migrarDados.js             # Script CLI de migração JSON -> Supabase
├── posts/                         # Arquivos HTML legados de manuais (1.html .. 27.html)
├── public/
│   └── assets/                    # Imagens dos passos, logo e favicons
└── tests/                         # Testes funcionais e fluxos E2E com Playwright
    └── e2e/
        └── rotas.spec.js          # Validação funcional de rotas, WikiLayout e fluxos críticos
```

### 5.1 Arquivos Ponteiro Multi-IA (Zero Duplicação de Regras)
Ferramentas de IA de mercado procuram nomes específicos de documentação ao inspecionar o repositório. Para evitar duplicar diretrizes ou manter arquivos divergentes, a raiz do projeto DEVE conter arquivos ponteiros leves redirecionando para este `AGENTS.md`:

* **`CLAUDE.md`** (para Claude Code / Claude Desktop):
  ```markdown
  > Consulte integralmente as diretrizes arquiteturais, stack técnica, regras operacionais e convenções em [AGENTS.md](./AGENTS.md).
  ```
* **`GEMINI.md`** (para Gemini CLI / Code Assist):
  ```markdown
  > Consulte integralmente as diretrizes arquiteturais, stack técnica, regras operacionais e convenções em [AGENTS.md](./AGENTS.md).
  ```
* **`.github/copilot-instructions.md`** (para GitHub Copilot Chat):
  ```markdown
  > Consulte integralmente as diretrizes arquiteturais, stack técnica, regras operacionais e convenções em [AGENTS.md](../../AGENTS.md).
  ```

### 5.2 Tokens e Estrutura do Tema (`src/theme/theme.js`)
O projeto utiliza `src/theme/theme.js` como fonte única de tokens visuais e componentes tipográficos globais:
* **Paleta `theme.colors`**: `azul` (`escuro: "#081D35"`, `medio: "#1A3A5F"`, `claro: "#4F75A0"`), `azulMaisClaro` (`escuro: "#448CB6"`, `medio: "#6CA4C5"`, `claro: "#9AC3DB"`, `muitoClaro: "#b3d4e7ff"`) e `clara` (`escuro: "#DCC3A8"`, `medio: "#F5F0EA"`, `claro: "#F5F0EA"`, `bgGeral: "#071629ff"`).
* **Tipografia `theme.fontsFamily` e `theme.fontSize`**: `titulos: "Aldrich"`, `paragrafos: "Almarai"`, com escalas responsivas (`gg`, `mm`, `m`, `pp`).
* **Componentes base exportados**: `TitulosPrincipaisStl`, `TitulosSecundariosStl`, `ParagrafosStl` e `ConteinerGeral` (nota: novos componentes estilizados devem sempre usar o sufixo `Stl`).
* **Evolução do Tema**: Caso sejam adicionados variantes padronizadas de botões (`buttons`: `primary`, `secondary`, `outline`) ou gradientes (`gradients`), centralize-os em `theme.js` seguindo a mesma convenção de tokens.

---

## 6. Arquitetura e fluxo de dados

O ciclo de vida da interface segue a hierarquia do Next.js Pages Router:

```text
pages/_document.js (SSR styled-components + fontes)
  └─ pages/_app.js
       ├─ Se rota "/admin": GlobalStyle + AdminPage + Analytics + SpeedInsights (layout isolado)
       └─ Demais rotas públicas:
            └─ BuscaProvider
                 └─ GlobalStyle
                      └─ MenuProvider
                           └─ ConteinerGeral
                                ├─ Header (+ LetreiroHeader)
                                ├─ ModalBuscar (dynamic, ssr: false — Ctrl+K / /)
                                ├─ WikiLayout (Sidebar árvore de categorias + ContentArea)
                                │    ├─ "/" -> HomeScreen (Banner + ComoFunciona)
                                │    └─ "/posts/[id]" -> PostScreen (SSG + ISR 60s)
                                ├─ Footer
                                ├─ AvisoNovidadeIA (dynamic, ssr: false)
                                ├─ CartaoContribuicao (dynamic, ssr: false)
                                ├─ AssistenteIA (dynamic, ssr: false)
                                └─ Analytics + SpeedInsights
```

### Princípios de Responsabilidade:
1. **Pages (`pages/`) e Screens (`src/screens/`)**: Orquestram coleta de dados (`getStaticProps` / `getStaticPaths`) e renderizam as telas dentro da casca padrão (exceto `/admin`).
2. **Componentes (`src/components/`)**: Preocupam-se exclusivamente com renderização visual e captura de eventos. Não realizam queries diretas ao Supabase com chaves administrativas.
3. **Contexts (`src/context/`)**: `BuscaContext` e `MenuContext` gerenciam estado global de busca, atalhos e estado da sidebar/drawer.
4. **Services & Libs (`src/service/`, `src/lib/`)**: `instalacoesService.js` centraliza o acesso aos manuais (Supabase com fallback para `src/data/instalacao.json`); `supabase.js` e `supabaseAdmin.js` separam leitura pública de operações privilegiadas; `adminAuth.js` isola assinatura/validação de sessão.
5. **API Routes (`pages/api/`)**: Executam exclusivamente no servidor, validando entradas, protegendo `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `ADMIN_PASSWORD`.

---

## 7. Modelo de dados e estado

### Entidades principais (Supabase PostgreSQL — `supabase/schema.sql`):
| Entidade / Tabela | Descrição | Onde é persistida / consumida | 
| ----- | ----- | ----- | 
| `categorias` | Categorias da árvore de navegação na Sidebar | Supabase (`categorias`) / `instalacao.json` / `instalacoesService.js` | 
| `manuais` | Metadados dos manuais (título, descrição, categoria, visualizações, votos, status de moderação) | Supabase (`manuais`) / `instalacao.json` / `pages/posts/[id].js` / `/api/manuais` / `/api/admin/manuais` | 
| `passos` | Passos ordenados de cada manual (texto `RichText`, imagem opcional) | Supabase (`passos`) / `instalacao.json` / `PostScreen` | 
| `telemetria_sessoes` | Sessões de navegação (`session_id`, `telegram_message_id`, `payload` JSONB, RLS restrito) | Supabase (`telemetria_sessoes`) / `src/lib/telegramTelemetry.js` | 
| `BuscaContext` | Estado global da busca rápida (`Ctrl + K` / `/`), termo buscado e resultados | React Context (`src/context/BuscaContext.js`) | 
| `MenuContext` | Estado de abertura/recolhimento da `Sidebar` e drawer mobile | React Context (`src/context/MenuContext.js`) | 
| `adminAuth` | Token de sessão do `/admin` assinado com HMAC-SHA256 (expiração 7 dias) | `src/lib/adminAuth.js` / `pages/api/admin/*` | 

---

## 8. Regras de negócio

Em telas de até 480 px, a área do letreiro em `src/components/patterns/Header/index.js` ocupa a largura disponível da coluna do cabeçalho. A trilha animada rola dentro dessa área.

Até 768 px, a home abre o modal de busca pelo botão **Buscar um manual**. O botão **Categorias** no cabeçalho aciona a gaveta da Sidebar pelo estado compartilhado em `MenuContext.js`. O primeiro cartão de **Como Funciona** apresenta os rótulos desses controles no celular.

O rodapé público reserva espaço para o botão flutuante **Assistente IA** até 768 px. O letreiro de categorias permanece estático quando o navegador indica `prefers-reduced-motion: reduce`.

1. **Layout público vs. Admin**: Todas as páginas públicas devem ser renderizadas dentro do `WikiLayout` (`Header`, `Sidebar`, `ContentArea` e `Footer`). A rota `/admin` possui layout isolado sem o chrome público.
2. **Fallback offline obrigatório**: Caso o Supabase esteja indisponível ou sem credenciais configuradas, a leitura de manuais deve degradar graciosamente para `src/data/instalacao.json` via `instalacoesService.js`.
3. **Moderação de conteúdo gerado por IA**: Manuais gerados pelo `AssistenteIA` (`/api/ia/diagnostico`) não são publicados diretamente sem passar pelo fluxo de moderação no painel `/admin`.
4. **Segurança do Painel `/admin`**: Toda rota administrativa (`/api/admin/manuais`) deve validar o token HMAC-SHA256 via `adminAuth.js` com comparação em tempo constante; nunca confiar apenas em estado do cliente.
5. **Estilização uniforme**: Qualquer elemento visual deve consumir tokens de `src/theme/theme.js` e seguir a convenção `styled-components` sem arquivos `.css` externos.

---

## 9. Convenções de código e boas práticas

* **Nomenclatura Obrigatória de Styled-Components (Sufixo `Stl`)**:
  * **REGRA ESTRITA:** Todo e qualquer novo componente criado com `styled-components` (ou componente estilizado editado) DEVE obrigatoriamente terminar com o sufixo `Stl`.
  * **Exemplos válidos:**
    ```javascript
    export const ContainerGeralStl = styled.div`...`;
    export const BannerHomeStl = styled.section`...`;
    export const BotaoAcaoStl = styled.button`...`;
    export const TituloSecaoStl = styled.h1`...`;
    export const CardItemStl = styled.article`...`;
    ```
  * **Proibido:** Declarar novos componentes estilizados sem o sufixo `Stl` (como `const Container = styled.div` ou `const Title = styled.h1`).
* **Nomenclatura Geral**:
  * Screens e Componentes: **PascalCase** (ex.: `HomeScreen/index.js`, `WikiLayout.jsx`, `RichText.jsx`).
  * Hooks: **camelCase** iniciando com `use` (ex.: `useDebounce.js`).
  * Contexts: **PascalCase** com sufixo `Context` (ex.: `BuscaContext.js`, `MenuContext.js`).
  * Funções e variáveis: **camelCase** descritivo e sem abreviações obscuras.
* **Styled-components**:
  * Os componentes estilizados específicos de uma página ou componente devem residir no mesmo arquivo ou em um arquivo adjacente `styles.js` na mesma pasta.
  * Utilize propriedades transitórias prefixadas com `$` (ex: `$isActive`, `$primary`, `$gg`) para evitar que props de estilo vazem para o DOM HTML.
* **Git e Commits**:
  * Padrão **Conventional Commits**: `feat(escopo): descrição concisa`, `fix(escopo): correção detalhada`, `test(escopo): testes`, `sec(escopo): segurança`, `docs(escopo): documentação`.
  * Commits pequenos, frequentes e atômicos.
  * Push compulsório da branch no GitHub ao finalizar a tarefa.

---

## 10. Estratégia de Testes Funcionais & E2E (Playwright Inteligente)

Para garantir qualidade e confiabilidade sem burocracia excessiva ou lentidão no desenvolvimento, o projeto adota **testes funcionais pontuais e inteligentes** com Playwright.

### 1. Protocolo de Verificação Dinâmica e Descoberta no Primeiro Acesso
Como este projeto pode ser executado em diferentes computadores, sistemas operacionais (Windows, macOS, Linux/WSL) ou ambientes CI/CD, o agente deve seguir o fluxo de descoberta no **primeiro acesso**:

1. **Checagem da Variável de Ambiente `PLAYWRIGHT_BROWSERS_PATH`**:
   * O agente deve inspecionar se a variável `PLAYWRIGHT_BROWSERS_PATH` já está configurada no ambiente do usuário.
   * Se a variável estiver definida, o Playwright usará esse caminho global automaticamente, **evitando o download repetido de navegadores pesados** dentro da pasta `node_modules`.

2. **Detecção dos Caminhos Padrão por Sistema Operacional**:
   Caso `PLAYWRIGHT_BROWSERS_PATH` não esteja explicitamente definida, verifique se os navegadores já estão instalados no local padrão do SO atual:
   * **Windows**: `%LOCALAPPDATA%\ms-playwright` (ex: `C:\Users\<usuario>\AppData\Local\ms-playwright\`)
   * **Linux / WSL**: `~/.cache/ms-playwright/`
   * **macOS**: `~/Library/Caches/ms-playwright/`

3. **Verificação de Instalação Existente**:
   * O agente deve checar rapidamente a presença do Chromium executando um comando de verificação:
     ```bash
     npx playwright --version
     ```
   * Se nenhum navegador for detectado na nova máquina, o agente deve executar apenas a instalação mínima do Chromium headless:
     ```bash
     npx playwright install chromium
     ```
     *(No Windows, `--with-deps` não é necessário, pois as dependências já vêm inclusas no binário; em distros Linux sem interface gráfica, execute `npx playwright install --with-deps chromium`).*

4. **Atualização Automática dos Dados Deste AGENTS.md**:
   * **REGRA DINÂMICA:** Assim que o agente rodar a verificação no primeiro acesso e identificar a máquina atual (usuário, caminhos reais e versão do Chromium), **ele DEVE atualizar a tabela abaixo** com os dados corretos da máquina atual:

| Parâmetro | Detecção da Máquina Atual (Atualizado Dinamicamente) |
| :--- | :--- |
| **Sistema Operacional Detectado** | Windows 10/11 (PowerShell) |
| **Variável `PLAYWRIGHT_BROWSERS_PATH`** | `C:\Users\renato.lima\AppData\Local\ms-playwright` |
| **Componentes Validados no Ambiente** | `chromium-1248`, `chromium-1254`, `chromium-1255`, `chromium_headless_shell-1248`, `chromium_headless_shell-1254`, `chromium_headless_shell-1255`, `ffmpeg-1013`, `winldd-1007` |
| **Reutilização Global Ativa** | Sim (não requer downloads adicionais no `node_modules`) |

---

### 2. Como Inicializar o Playwright no Projeto
Caso `@playwright/test` ainda não esteja instalado:
```bash
# 1. Instalar o runner do Playwright como dependência de desenvolvimento:
npm install -D @playwright/test

# 2. (Opcional/Verificação) O Playwright detecta automaticamente o Chromium da máquina:
npx playwright install chromium
```

Configuração recomendada agnóstica de SO em `playwright.config.js` (porta padrão Next.js `3000`):
```javascript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    headless: true,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
```

---

### 3. Aplicação Inteligente: Quando (e Quando Não) Escrever Testes Funcionais
O agente NÃO deve criar testes cegamente para cada linha de código alterada. Aplique a seguinte regra de bom senso:

* ❌ **NÃO criar testes funcionais para:**
  - Ajustes cosméticos de styled-components (mudança de cor, padding, fontes).
  - Correção de textos estáticos ou labels.
  - Funções utilitárias puras simples (que preferencialmente usam testes de unidade rápidos ou validação direta).

* **É OBRIGATÓRIO criar ou executar testes funcionais quando:**
  1. **Navegação & Casca Mestre**: Criação ou alteração de rotas principais (`/`, `/posts/[id]`, `/admin`) para garantir que `WikiLayout` (`Header`, `Sidebar`, `ContentArea`, `Footer`) renderiza corretamente sem erros de tela em branco ou hidratação.
  2. **Fluxos Críticos de Entrada (Busca / IA / Moderação)**: Alterações em `ModalBuscar` (`Ctrl + K`), `AssistenteIA`, avaliação de manuais ou painel `/admin`.
  3. **Autenticação & Permissões**: Fluxo de login em `/admin` e proteção das rotas `/api/admin/*`.
  4. **Persistência & Fallback**: Garantir que manuais carregam via Supabase ou fallback `src/data/instalacao.json`.

---

## 11. Estratégia de Segurança (SAST, Auditoria de Dependências & Proteção de Contexto)

Para garantir que o código gerado por agentes seja seguro desde a concepção, o projeto adota verificações automáticas com foco em análise estática rápida, higiene de segredos e validação de contratos de entrada.

### 1. Ferramental Padrão de Verificação

| Camada | Ferramenta / Comando | Objetivo | Quando Executar |
| :--- | :--- | :--- | :--- |
| **Vulnerabilidades em Dependências** | `npm audit` | Identificar CVEs conhecidas nas dependências de produção | Antes de builds e ao instalar novas libs |
| **Análise Estática de Código (SAST)** | **Semgrep** (`npx semgrep scan --config auto`) | Identificar padrões inseguros no código (XSS, injeções, tokens expostos) | Ao criar novos formulários, API routes ou integrações |
| **Higiene de Segredos** | Verificação de `.env.local` e `NEXT_PUBLIC_*` | Garantir que chaves privadas e tokens de API nunca vazem para o bundle client-side | Em qualquer criação/edição de serviços e variáveis |
| **Segurança de IA / Red Teaming** *(se aplicável)* | **Promptfoo** (`npx promptfoo redteam run`) | Testar `/api/ia/diagnostico` contra injeções de prompt e vazamento de instruções | Em alterações significativas de prompts ou fluxos do Assistente IA |

---

### 2. Regras Estritas de Segurança para o Agente (O que NUNCA fazer)

1. **Zero Segredos no Client-Side (Next.js Bundle)**:
   * **NUNCA** insira `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `ADMIN_PASSWORD` ou qualquer segredo dentro de `src/components/`, `src/screens/`, `src/context/` ou variáveis prefixadas com `NEXT_PUBLIC_`.
   * Qualquer operação privilegiada deve ocorrer exclusivamente em `pages/api/` ou `getStaticProps`/`getServerSideProps` usando `src/lib/supabaseAdmin.js`.
2. **Prevenção de XSS (Cross-Site Scripting)**:
   * **Proibido** o uso de `dangerouslySetInnerHTML` sem sanitização prévia explícita (ex: via DOMPurify).
   * **Proibido** concatenar dados de entrada de usuários diretamente em URLs ou elementos `href` como `javascript:...`.
3. **Validação Estrita de Entrada (API Routes e Formulários)**:
   * Todo dado recebido em `pages/api/` (corpo da requisição, query params, headers) deve ser validado antes de ser enviado ao Supabase ou Gemini.
4. **Comunicação Segura e Auth Admin**:
   * Rotas `/api/admin/*` devem sempre verificar a assinatura HMAC-SHA256 em tempo constante (`src/lib/adminAuth.js`) e retornar HTTP `401`/`403` quando inválidas.

---

### 3. Matriz de Decisão: Quando Rodar Auditoria de Segurança

* ❌ **NÃO rodar auditorias pesadas para:**
  * Ajustes de layout, styled-components, temas ou textos estáticos.
  * Refatorações simples de componentes visuais puros.

* **É OBRIGATÓRIO rodar `npm audit` e verificação estática quando:**
  1. Instalar ou atualizar bibliotecas externas no `package.json`.
  2. Implementar novas integrações de API, alterações em `pages/api/admin/*`, `pages/api/ia/*` ou `src/lib/adminAuth.js`.
  3. Adicionar novas variáveis de ambiente em `.env.local.example`.

---

## 12. Cuidados e armadilhas comuns

1. **Arquivos soltos na raiz**: Nunca salve drafts, specs, notas ou relatórios de subagentes/EGM na raiz. Use sempre `00-anything/{sequencial} - {nome} {data}/`.
2. **Alucinação de requisitos**: Nunca invente funcionalidades não solicitadas pelo usuário. Siga estritamente o pedido atual e a documentação deste `AGENTS.md`.
3. **Esquecer o sufixo `Stl`**: Todo novo styled-component deve terminar com `Stl` (ex: `ContainerGeralStl`, `BannerHomeStl`).
4. **Vazamento de CSS externo**: Nunca importe arquivos `.css` crus em `src/` ou `pages/`. Use exclusivamente `src/theme/GlobalStyle.js` e `styled-components`.
5. **Commits na `main`**: Nunca faça commits diretamente na `main`. Crie sempre uma branch `feature/...`, `fix/...` ou `refactor/...` e faça push para `origin`.
6. **Esquecer de atualizar o `AGENTS.md` e o `graphify`**: Finalizar a tarefa sem registrar novos componentes, rotas ou dependências neste arquivo e sem atualizar o mapa do `graphify` fará com que os próximos agentes percam o contexto do projeto.
7. **Trabalhar sem decomposição de etapas**: Quebre demandas grandes em issues funcionais claras (Linear MCP ou bloco copiável) antes/durante a execução.
8. **Caminhos fixos de navegador**: Nunca assuma um caminho absoluto de usuário como imutável. No primeiro acesso em uma nova máquina, verifique `PLAYWRIGHT_BROWSERS_PATH` e o SO atual, atualizando a Seção 10 deste `AGENTS.md`.
9. **Downloads duplicados do Chromium**: Nunca force reinstalação completa de browsers pesados sem checar `PLAYWRIGHT_BROWSERS_PATH` ou as pastas de cache global padrão do SO.
10. **Segredos no bundle client-side (`NEXT_PUBLIC_`)**: Tudo com `NEXT_PUBLIC_` é público no navegador. `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` e `ADMIN_PASSWORD` devem ficar estritamente no servidor (`pages/api/`).
11. **Hidratação SSR com `styled-components`**: Componentes client-only (como modais ou widgets que dependem de `window`/`localStorage`) devem usar `next/dynamic(..., { ssr: false })` como já feito em `pages/_app.js`, mantendo `compiler.styledComponents: true` em `next.config.js`.

---

## 13. Checklist para agentes ao finalizar uma tarefa

Antes de considerar qualquer tarefa ou resposta como concluída, o agente DEVE verificar e marcar os itens abaixo:

* [ ] **Isolamento de artefatos na raiz**: Nenhum rascunho, spec, teste temporário ou relatório EGM solto na raiz do repositório (todos salvos dentro de `00-anything/{sequencial} - {nome} {data}/`).
* [ ] **Escopo estritamente alinhado**: Nenhuma funcionalidade ou tela inventada sem solicitação explícita do usuário.
* [ ] **Sufixo `Stl` em 100% dos novos styled-components**: Todos os styled-components criados ou alterados terminam com `Stl` (ex: `ContainerGeralStl`, `BotaoAcaoStl`).
* [ ] **Tokens do tema respeitados**: Estilos consomem `src/theme/theme.js` e `src/theme/GlobalStyle.js` sem arquivos `.css` importados em `src/` ou `pages/`.
* [ ] **Sincronização com o `graphify` realizada**: O mapa de grafo do `graphify` foi atualizado em paridade com as alterações estruturais do projeto.
* [ ] **Orquestração de comandos verificada**: O script `npm run dev` inicia a aplicação de forma unificada sem exigir múltiplos terminais manuais.
* [ ] As rotas principais (`/`, `/posts/[id]`, `/admin`) e API routes (`pages/api/*`) continuam íntegras e funcionando.
* [ ] `npm run lint` executado sem erros ou alertas novos de sintaxe/formatação.
* [ ] **Ambiente de testes verificado no primeiro acesso**: Caminhos de browser e SO validados e sincronizados na tabela da Seção 10.
* [ ] **Testes funcionais Playwright executados com sucesso** (`npx playwright test`) caso a tarefa tenha criado ou modificado fluxos críticos (rotas, busca, IA, autenticação `/admin`).
* [ ] **Auditoria de segurança e dependências verificada**: `npm audit` sem vulnerabilidades críticas se novas libs foram instaladas, e zero segredos privados em `src/`, `pages/` (client) ou variáveis `NEXT_PUBLIC_`.
* [ ] Variáveis de ambiente novas (se houver) foram documentadas em `.env.local.example` e na tabela da Seção 4.
* [ ] A árvore de pastas da Seção 5 reflete com precisão os arquivos criados/modificados.
* [ ] Este arquivo `AGENTS.md` foi atualizado com todas as mudanças estruturais aplicadas.
* [ ] A nova alteração foi registrada na tabela de **Histórico de alterações deste arquivo** abaixo.
* [ ] Uma branch dedicada (`feature/...`, `fix/...` ou `refactor/...`) foi criada, recebeu commits claros (Conventional Commits) e foi enviada ao GitHub (`git push -u origin <branch>`).

---

## 📜 Histórico de alterações deste arquivo

| Data | Responsável | Alteração Realizada | 
| ----- | ----- | ----- | 
| 2026-12-09 | Agente IA | Inclusão de 17 novos manuais N1 validados (IDs 58–74) em `src/data/instalacao.json` e sincronização com o Supabase nos escopos `OneDrive`, `Outlook`, `Vpn`, `Configurações`, `Criando-User` e `Instalacões`. |
| 2026-12-07 | Agente IA | Espaço no rodapé móvel para o Assistente IA e respeito à preferência de movimento reduzido no letreiro. |
| 2026-12-07 | Agente IA | Busca da home em um botão no mobile, acesso às categorias no cabeçalho e orientação para toque em Como Funciona. |
| 2026-12-07 | Agente IA | Ajuste da largura do letreiro no cabeçalho móvel e verificação de regressão em `00-anything/02 - layout mobile 2026-12-07/verificar.cjs`. |
| 2026-11-03 | Agente IA | Criação inicial do modelo base `AGENTS.md` para novos projetos (Vite + React + styled-components, regras mandatórias 1 e 2, estrutura de pastas, convenções e checklists). | 
| 2026-11-04 | Agente IA | Adição da **Regra Obrigatória 3** (Decomposição em issues com Linear MCP / modo copiável), **Seção 10** (Playwright Inteligente) e **Seção 11** (Segurança SAST / Semgrep / npm audit). | 
| 2026-11-07 | Agente IA | Adição das **Regras Obrigatórias 4, 5 e 6** (`00-anything/`, anti-alucinação, `graphify`), sufixo `Stl` obrigatório, ponteiros multi-IA e orquestração unificada via `npm run dev`. | 
| 2026-12-03 | Agente IA | Adaptação completa do `AGENTS.md` para o projeto **N1 GuidePro (`n1_guide_pro`)**: stack Next.js 14 (Pages Router, SSG/ISR, API Routes), React 18, styled-components 6, Supabase + fallback `instalacao.json`, Google Gemini API, variáveis `NEXT_PUBLIC_*` / server-only, arquitetura real (`WikiLayout`, `/admin`, `RichText`), dados reais do Playwright na máquina e preservação integral de todas as regras obrigatórias. | 
| 2026-12-03 | Agente IA | Implementação da telemetria consolidada por sessão no Telegram (`src/lib/telegramTelemetry.js`, `src/lib/clientTelemetry.js`, `pages/api/telemetria/sessao.js`), tabela `telemetria_sessoes` (RLS), pop-up `CartaoContribuicao`, variáveis `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID` e instrumentação em `_app.js`, `HomeScreen`, `PostScreen`, `ModalBuscar` e `AssistenteIA`. | 
| 2026-12-03 | Agente IA | Adição do relatório diário automático no Telegram (`vercel.json` cron às 23:55 BRT, `pages/api/telemetria/resumo-diario.js`, `enviarResumoDiarioTelegram` em `src/lib/telegramTelemetry.js` e variável `CRON_SECRET`). | 

### 2026-12-08 · Painel do E Pro

A rota privada do painel usa `EPRO_READ_TOKEN` e retorna somente data, total diário e horário do último registro.

Os detalhes do último acesso acompanham o total no painel privado. O N1 envia contagens de buscas, consultas à IA e contribuições.
