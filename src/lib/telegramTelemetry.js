import { adminClient } from "./supabaseAdmin";

const BOT_UA_REGEX =
    /bot|crawl|spider|slurp|bingpreview|lighthouse|vercel|uptime|headlesschrome|playwright|puppeteer|curl|wget|python-requests/i;

const TELEGRAM_TIMEOUT_MS = 4000;
const MAX_MESSAGE_LENGTH = 3900;
const MAX_ARTICLES = 10;
const MAX_SEARCHES = 5;
const MAX_PROMPTS = 5;
const MAX_FEEDBACKS = 5;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Retorna true se o User-Agent estiver vazio ou corresponder a bots/crawlers conhecidos.
 */
export function isBotUserAgent(userAgent) {
    if (!userAgent || typeof userAgent !== "string" || !userAgent.trim()) {
        return true;
    }
    return BOT_UA_REGEX.test(userAgent);
}

function mascararDadosSensiveis(texto) {
    if (!texto || typeof texto !== "string") return "";
    return texto
        .replace(/[\w.-]+@[\w.-]+\.\w+/g, "[email]")
        .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[cpf]");
}

function escaparHtml(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function formatarHorarioBR(iso) {
    try {
        const data = iso ? new Date(iso) : new Date();
        return new Intl.DateTimeFormat("pt-BR", {
            timeZone: "America/Sao_Paulo",
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
        }).format(data);
    } catch {
        return "--/-- --:--";
    }
}

function limparTexto(valor, maxLen) {
    if (valor === undefined || valor === null) return "";
    return String(valor).trim().slice(0, maxLen);
}

function criarPayloadBase(data = {}, agoraIso = new Date().toISOString()) {
    return {
        startedAt: agoraIso,
        lastActivityAt: agoraIso,
        device: limparTexto(data.device, 40) || "Desconhecido",
        referrer: limparTexto(data.referrer, 200) || "Direto",
        articles: [],
        zeroSearches: [],
        ticketCopies: 0,
        votes: { positivo: 0, negativo: 0 },
        aiPrompts: [],
        feedbacks: [],
    };
}

function mesclarEventoNoPayload(payloadAtual, eventType, data = {}, agoraIso = new Date().toISOString()) {
    const base = payloadAtual && typeof payloadAtual === "object"
        ? { ...criarPayloadBase(data, payloadAtual.startedAt || agoraIso), ...payloadAtual }
        : criarPayloadBase(data, agoraIso);

    base.lastActivityAt = agoraIso;
    base.articles = Array.isArray(base.articles) ? [...base.articles] : [];
    base.zeroSearches = Array.isArray(base.zeroSearches) ? [...base.zeroSearches] : [];
    base.aiPrompts = Array.isArray(base.aiPrompts) ? [...base.aiPrompts] : [];
    base.feedbacks = Array.isArray(base.feedbacks) ? [...base.feedbacks] : [];
    base.votes = {
        positivo: Number(base.votes?.positivo) || 0,
        negativo: Number(base.votes?.negativo) || 0,
    };
    base.ticketCopies = Number(base.ticketCopies) || 0;

    if (data.device && base.device === "Desconhecido") {
        base.device = limparTexto(data.device, 40) || "Desconhecido";
    }
    if (data.referrer && base.referrer === "Direto") {
        base.referrer = limparTexto(data.referrer, 200) || "Direto";
    }

    switch (eventType) {
        case "session_start": {
            if (data.device) base.device = limparTexto(data.device, 40) || base.device;
            if (data.referrer) base.referrer = limparTexto(data.referrer, 200) || base.referrer;
            break;
        }
        case "article_view": {
            const id = limparTexto(data.id, 40);
            const title = limparTexto(data.title || data.titulo, 150) || (id ? `Manual #${id}` : "");
            if (id && !base.articles.some((item) => String(item.id) === id)) {
                base.articles.push({ id, title });
            }
            break;
        }
        case "zero_search": {
            const termo = mascararDadosSensiveis(limparTexto(data.termo, 100));
            if (termo && !base.zeroSearches.some((item) => item.toLowerCase() === termo.toLowerCase())) {
                base.zeroSearches.push(termo);
            }
            break;
        }
        case "copy_ticket": {
            base.ticketCopies += 1;
            break;
        }
        case "vote": {
            if (data.tipo === "positivo") {
                base.votes.positivo += 1;
            } else if (data.tipo === "negativo") {
                base.votes.negativo += 1;
            }
            break;
        }
        case "ai_prompt": {
            const prompt = mascararDadosSensiveis(limparTexto(data.prompt, 100));
            if (prompt && !base.aiPrompts.includes(prompt)) {
                base.aiPrompts.push(prompt);
            }
            break;
        }
        case "feedback": {
            const nome = mascararDadosSensiveis(limparTexto(data.nome, 80));
            const origem = mascararDadosSensiveis(limparTexto(data.origem, 100));
            const mensagem = mascararDadosSensiveis(limparTexto(data.mensagem, 500));
            if (nome || origem || mensagem) {
                base.feedbacks.push({ nome, origem, mensagem });
                if (base.feedbacks.length > MAX_FEEDBACKS) {
                    base.feedbacks = base.feedbacks.slice(-MAX_FEEDBACKS);
                }
            }
            break;
        }
        default:
            break;
    }

    return base;
}

function renderizarMensagemHtml(payload, { isFallback = false, eventType = "" } = {}) {
    const inicio = formatarHorarioBR(payload.startedAt);
    const ultima = formatarHorarioBR(payload.lastActivityAt);
    const device = escaparHtml(payload.device || "Desconhecido");
    const referrer = escaparHtml(payload.referrer || "Direto");

    const linhas = [
        isFallback
            ? "📊 <b>Sessão — N1 GuidePro</b> <i>[Modo direto]</i>"
            : "📊 <b>Sessão — N1 GuidePro</b>",
        "",
        `🕒 <b>Início:</b> ${inicio}`,
        `🔄 <b>Última atividade:</b> ${ultima}`,
        `💻 <b>Dispositivo:</b> ${device}`,
        `🌐 <b>Origem:</b> ${referrer}`,
    ];

    if (isFallback && eventType) {
        linhas.push(`⚡ <b>Evento:</b> ${escaparHtml(eventType)}`);
    }

    const artigos = (payload.articles || []).slice(-MAX_ARTICLES);
    const buscas = (payload.zeroSearches || []).slice(-MAX_SEARCHES);
    const copias = Number(payload.ticketCopies) || 0;
    const pos = Number(payload.votes?.positivo) || 0;
    const neg = Number(payload.votes?.negativo) || 0;
    const prompts = (payload.aiPrompts || []).slice(-MAX_PROMPTS);
    const feedbacks = (payload.feedbacks || []).slice(-MAX_FEEDBACKS);

    const temDetalhes =
        artigos.length > 0 ||
        buscas.length > 0 ||
        copias > 0 ||
        pos > 0 ||
        neg > 0 ||
        prompts.length > 0 ||
        feedbacks.length > 0;

    if (temDetalhes) {
        linhas.push("");
        linhas.push("────────────────────");
    }

    if (artigos.length > 0) {
        linhas.push("");
        linhas.push(`📖 <b>Artigos lidos (${payload.articles.length}):</b>`);
        for (const art of artigos) {
            linhas.push(`  • ${escaparHtml(art.title || `Manual #${art.id}`)}`);
        }
    }

    if (buscas.length > 0) {
        linhas.push("");
        linhas.push("🔍 <b>Buscas sem resultado:</b>");
        for (const b of buscas) {
            linhas.push(`  • ${escaparHtml(b)}`);
        }
    }

    if (copias > 0 || pos > 0 || neg > 0) {
        linhas.push("");
        linhas.push(`📋 <b>Copiado p/ chamado:</b> ${copias}x`);
        linhas.push(`👍 <b>Votos:</b> ${pos} positivo(s) | ${neg} negativo(s)`);
    }

    if (prompts.length > 0) {
        linhas.push("");
        linhas.push("🤖 <b>Consultas à IA:</b>");
        for (const p of prompts) {
            linhas.push(`  • "${escaparHtml(p)}"`);
        }
    }

    if (feedbacks.length > 0) {
        linhas.push("");
        linhas.push("💬 <b>Cartão de Contribuição:</b>");
        for (const fb of feedbacks) {
            const nome = escaparHtml(fb.nome || "Anônimo");
            const origem = escaparHtml(fb.origem || "Não informado");
            const msg = escaparHtml(fb.mensagem || "-");
            linhas.push(`  • <b>${nome}</b> (${origem}):`);
            linhas.push(`    ${msg}`);
        }
    }

    const html = linhas.join("\n");
    if (html.length <= MAX_MESSAGE_LENGTH) {
        return { text: html, parseMode: "HTML" };
    }

    // Fallback seguro em texto puro para nunca quebrar tags HTML no limite de 4096 caracteres
    const textoPuro = html.replace(/<[^>]+>/g, "").slice(0, MAX_MESSAGE_LENGTH - 3) + "...";
    return { text: textoPuro, parseMode: null };
}

async function chamarTelegram(endpoint, body) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const res = await fetch(`https://api.telegram.org/bot${token}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
    });

    const json = await res.json().catch(() => ({}));
    return { ok: res.ok && json.ok !== false, status: res.status, data: json };
}

async function enviarNovaMensagem(chatId, rendered) {
    const body = {
        chat_id: chatId,
        text: rendered.text,
        disable_web_page_preview: true,
    };
    if (rendered.parseMode) body.parse_mode = rendered.parseMode;

    const resp = await chamarTelegram("sendMessage", body);
    return {
        ok: resp.ok,
        messageId: resp.data?.result?.message_id ?? null,
        description: resp.data?.description || "",
    };
}

async function editarMensagemExistente(chatId, messageId, rendered) {
    const body = {
        chat_id: chatId,
        message_id: messageId,
        text: rendered.text,
        disable_web_page_preview: true,
    };
    if (rendered.parseMode) body.parse_mode = rendered.parseMode;

    const resp = await chamarTelegram("editMessageText", body);
    const desc = String(resp.data?.description || "").toLowerCase();

    if (resp.ok || desc.includes("message is not modified")) {
        return { ok: true, notFound: false };
    }
    if (desc.includes("message to edit not found") || desc.includes("message can't be edited")) {
        return { ok: false, notFound: true };
    }
    return { ok: false, notFound: false };
}

/**
 * Registra um evento de sessão e envia/atualiza a notificação consolidada no Telegram.
 * Nunca lança exceção para não impactar a experiência do usuário.
 */
export async function registrarEventoTelegram({ sessionId, eventType, data = {}, userAgent = "" }) {
    if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
        return { ok: true, skipped: true };
    }

    if (isBotUserAgent(userAgent)) {
        return { ok: true, skippedBot: true };
    }

    const chatId = process.env.TELEGRAM_CHAT_ID;
    const agoraIso = new Date().toISOString();
    const canUseSupabase = Boolean(adminClient && process.env.SUPABASE_SERVICE_ROLE_KEY);
    let messageSent = false;

    try {
        if (canUseSupabase) {
            const { data: sessaoExistente, error: erroLeitura } = await adminClient
                .from("telemetria_sessoes")
                .select("session_id, telegram_message_id, payload")
                .eq("session_id", sessionId)
                .maybeSingle();

            if (!erroLeitura) {
                const payloadAtualizado = mesclarEventoNoPayload(
                    sessaoExistente?.payload,
                    eventType,
                    data,
                    agoraIso,
                );
                const rendered = renderizarMensagemHtml(payloadAtualizado);

                let messageId = sessaoExistente?.telegram_message_id ?? null;

                if (messageId) {
                    const editResp = await editarMensagemExistente(chatId, messageId, rendered);
                    if (editResp.notFound) {
                        const novoEnvio = await enviarNovaMensagem(chatId, rendered);
                        if (novoEnvio.ok) {
                            messageSent = true;
                            messageId = novoEnvio.messageId;
                        }
                    }
                } else {
                    const novoEnvio = await enviarNovaMensagem(chatId, rendered);
                    if (novoEnvio.ok) {
                        messageSent = true;
                        messageId = novoEnvio.messageId;
                    }
                }

                const tasks = [
                    adminClient.from("telemetria_sessoes").upsert(
                        {
                            session_id: sessionId,
                            telegram_message_id: messageId,
                            payload: payloadAtualizado,
                            updated_at: agoraIso,
                        },
                        { onConflict: "session_id" },
                    ),
                ];

                // Limpeza de sessões com mais de 7 dias apenas na criação de nova sessão
                if (!sessaoExistente) {
                    const cutoffIso = new Date(Date.now() - SEVEN_DAYS_MS).toISOString();
                    tasks.push(adminClient.from("telemetria_sessoes").delete().lt("updated_at", cutoffIso));
                }

                await Promise.allSettled(tasks);
                return { ok: true, mode: "consolidated" };
            }
        }

        // Fallback direto sem persistência quando Supabase não está configurado ou falhou
        if (!messageSent) {
            const payloadFallback = mesclarEventoNoPayload(null, eventType, data, agoraIso);
            const renderedFallback = renderizarMensagemHtml(payloadFallback, {
                isFallback: true,
                eventType,
            });
            await enviarNovaMensagem(chatId, renderedFallback);
        }

        return { ok: true, mode: "fallback" };
    } catch (err) {
        console.warn("Aviso: Falha silenciosa na telemetria Telegram:", err?.message || err);
        return { ok: true, degraded: true };
    }
}

function obterDataAtualSaoPaulo() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

/**
 * Consolida as sessões do dia (fuso America/Sao_Paulo) e envia o relatório diário no Telegram.
 */
export async function enviarResumoDiarioTelegram(dataOpcional) {
    if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
        return { ok: true, skipped: true };
    }

    const canUseSupabase = Boolean(adminClient && process.env.SUPABASE_SERVICE_ROLE_KEY);
    if (!canUseSupabase) {
        return { ok: false, error: "Supabase service role não configurada" };
    }

    const dataRef =
        typeof dataOpcional === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dataOpcional.trim())
            ? dataOpcional.trim()
            : obterDataAtualSaoPaulo();

    const inicioIso = new Date(`${dataRef}T00:00:00.000-03:00`).toISOString();
    const fimIso = new Date(`${dataRef}T23:59:59.999-03:00`).toISOString();
    const [ano, mes, dia] = dataRef.split("-");
    const dataFormatada = `${dia}/${mes}/${ano}`;

    const { data: sessoes, error } = await adminClient
        .from("telemetria_sessoes")
        .select("payload")
        .gte("created_at", inicioIso)
        .lte("created_at", fimIso);

    if (error) {
        return { ok: false, error: error.message };
    }

    const lista = Array.isArray(sessoes) ? sessoes : [];
    const totalAcessos = lista.length;

    let totalCopias = 0;
    let totalPos = 0;
    let totalNeg = 0;
    let totalIa = 0;
    let totalBuscasZero = 0;
    let totalFeedbacks = 0;
    const contagemArtigos = new Map();

    for (const row of lista) {
        const p = row?.payload || {};
        totalCopias += Number(p.ticketCopies) || 0;
        totalPos += Number(p.votes?.positivo) || 0;
        totalNeg += Number(p.votes?.negativo) || 0;
        totalIa += Array.isArray(p.aiPrompts) ? p.aiPrompts.length : 0;
        totalBuscasZero += Array.isArray(p.zeroSearches) ? p.zeroSearches.length : 0;
        totalFeedbacks += Array.isArray(p.feedbacks) ? p.feedbacks.length : 0;

        if (Array.isArray(p.articles)) {
            for (const art of p.articles) {
                const titulo = String(art?.title || `Manual #${art?.id || "?"}`);
                contagemArtigos.set(titulo, (contagemArtigos.get(titulo) || 0) + 1);
            }
        }
    }

    const linhas = [
        "📅 <b>Resumo Diário — N1 GuidePro</b>",
        `📆 <b>Data:</b> ${dataFormatada}`,
        "",
        "────────────────────",
        "",
        `👥 <b>Total de acessos (sessões):</b> ${totalAcessos}`,
    ];

    if (totalAcessos > 0) {
        linhas.push("");
        linhas.push(`📋 <b>Cópias p/ chamado:</b> ${totalCopias}`);
        linhas.push(`👍 <b>Votos positivos:</b> ${totalPos}`);
        linhas.push(`👎 <b>Votos negativos:</b> ${totalNeg}`);
        linhas.push(`🤖 <b>Consultas à IA:</b> ${totalIa}`);
        linhas.push(`🔍 <b>Buscas sem resultado:</b> ${totalBuscasZero}`);

        if (totalFeedbacks > 0) {
            linhas.push(`💬 <b>Contribuições enviadas:</b> ${totalFeedbacks}`);
        }

        const topArtigos = Array.from(contagemArtigos.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        if (topArtigos.length > 0) {
            linhas.push("");
            linhas.push("────────────────────");
            linhas.push("");
            linhas.push("📖 <b>Artigos mais acessados:</b>");
            for (const [titulo, qtd] of topArtigos) {
                linhas.push(`  • ${escaparHtml(titulo)} (${qtd}x)`);
            }
        }
    }

    const html = linhas.join("\n");
    const rendered =
        html.length <= MAX_MESSAGE_LENGTH
            ? { text: html, parseMode: "HTML" }
            : { text: html.replace(/<[^>]+>/g, "").slice(0, MAX_MESSAGE_LENGTH - 3) + "...", parseMode: null };

    const envio = await enviarNovaMensagem(process.env.TELEGRAM_CHAT_ID, rendered);
    return {
        ok: envio.ok,
        data: dataRef,
        totalAcessos,
    };
}
