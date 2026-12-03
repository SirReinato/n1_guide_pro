import { registrarEventoTelegram } from "../../../src/lib/telegramTelemetry";

const EVENTOS_PERMITIDOS = new Set([
    "session_start",
    "article_view",
    "zero_search",
    "copy_ticket",
    "vote",
    "ai_prompt",
    "feedback",
]);

export const config = {
    api: {
        bodyParser: {
            sizeLimit: "16kb",
        },
    },
};

function truncar(valor, maxLen) {
    if (valor === undefined || valor === null) return undefined;
    return String(valor).trim().slice(0, maxLen);
}

function sanitizarDadosEvento(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return {};
    }

    return {
        id: truncar(raw.id, 40),
        title: truncar(raw.title ?? raw.titulo, 150),
        termo: truncar(raw.termo, 100),
        tipo: truncar(raw.tipo, 20),
        prompt: truncar(raw.prompt, 100),
        nome: truncar(raw.nome, 80),
        origem: truncar(raw.origem, 100),
        mensagem: truncar(raw.mensagem, 500),
        path: truncar(raw.path, 200),
        referrer: truncar(raw.referrer, 200),
        device: truncar(raw.device, 40),
    };
}

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Método não permitido" });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const { sessionId, eventType, data } = body;

    if (
        typeof sessionId !== "string" ||
        !sessionId.trim() ||
        sessionId.length > 64 ||
        typeof eventType !== "string" ||
        !EVENTOS_PERMITIDOS.has(eventType) ||
        (data !== undefined && (typeof data !== "object" || data === null || Array.isArray(data)))
    ) {
        return res.status(400).json({ error: "Payload inválido" });
    }

    const dadosSanitizados = sanitizarDadosEvento(data);

    if (typeof dadosSanitizados.path === "string" && dadosSanitizados.path.startsWith("/admin")) {
        return res.status(200).json({ ok: true, ignored: true });
    }

    const resultado = await registrarEventoTelegram({
        sessionId: sessionId.trim(),
        eventType,
        data: dadosSanitizados,
        userAgent: req.headers["user-agent"] || "",
    });

    return res.status(200).json({ ok: true, ...resultado });
}
