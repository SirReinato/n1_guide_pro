const STORAGE_KEY = "n1_telemetria_sessao";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

let memoriaSessao = null;
let filaEnvio = Promise.resolve();

function gerarSessionId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`.slice(0, 64);
}

function lerSessaoArmazenada() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch {
        // Fallback para sessionStorage
    }
    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch {
        // Fallback para memória
    }
    return memoriaSessao;
}

function salvarSessaoArmazenada(sessao) {
    memoriaSessao = sessao;
    const serializado = JSON.stringify(sessao);
    try {
        window.localStorage.setItem(STORAGE_KEY, serializado);
        return;
    } catch {
        // Fallback para sessionStorage
    }
    try {
        window.sessionStorage.setItem(STORAGE_KEY, serializado);
    } catch {
        // Permanece apenas em memória
    }
}

function obterOuCriarSessao() {
    const agora = Date.now();
    const existente = lerSessaoArmazenada();

    const expirada =
        !existente ||
        typeof existente.sessionId !== "string" ||
        !existente.sessionId ||
        typeof existente.lastActivityAt !== "number" ||
        agora - existente.lastActivityAt > SESSION_TIMEOUT_MS;

    if (expirada) {
        const novaSessao = {
            sessionId: gerarSessionId(),
            lastActivityAt: agora,
        };
        salvarSessaoArmazenada(novaSessao);
        return { sessionId: novaSessao.sessionId, isNewSession: true };
    }

    const atualizada = {
        sessionId: existente.sessionId,
        lastActivityAt: agora,
    };
    salvarSessaoArmazenada(atualizada);
    return { sessionId: atualizada.sessionId, isNewSession: false };
}

function deveIgnorarAmbiente() {
    if (typeof window === "undefined") return true;
    if (window.location?.pathname?.startsWith("/admin")) return true;
    if (typeof navigator !== "undefined" && navigator.webdriver === true) return true;
    return false;
}

function detectarDispositivo() {
    if (typeof navigator === "undefined") return "Desktop";
    return /Mobi|Android/i.test(navigator.userAgent || "") ? "Mobile" : "Desktop";
}

function enfileirarEnvio(payload) {
    filaEnvio = filaEnvio
        .then(() =>
            fetch("/api/telemetria/sessao", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                keepalive: true,
            }).catch(() => {}),
        )
        .catch(() => {});
}

/**
 * Inicializa ou renova a sessão caso a janela de 30 minutos tenha expirado.
 * Dispara `session_start` apenas quando uma nova sessão é criada.
 */
export function iniciarSessaoTelemetria(path) {
    if (deveIgnorarAmbiente()) return;

    const { sessionId, isNewSession } = obterOuCriarSessao();
    if (!isNewSession) return;

    const caminho = path || window.location.pathname || "/";
    if (String(caminho).startsWith("/admin")) return;

    enfileirarEnvio({
        sessionId,
        eventType: "session_start",
        data: {
            path: caminho,
            referrer: typeof document !== "undefined" ? document.referrer || "Direto" : "Direto",
            device: detectarDispositivo(),
        },
    });
}

/**
 * Envia um evento de telemetria de forma não bloqueante e serializada na aba.
 */
export function enviarEventoTelemetria(eventType, data = {}) {
    if (deveIgnorarAmbiente()) return;

    const { sessionId, isNewSession } = obterOuCriarSessao();
    const caminho = data?.path || window.location.pathname || "/";
    if (String(caminho).startsWith("/admin")) return;

    const dadosCompletos = {
        ...data,
        path: caminho,
    };

    if (isNewSession) {
        dadosCompletos.referrer =
            dadosCompletos.referrer ||
            (typeof document !== "undefined" ? document.referrer || "Direto" : "Direto");
        dadosCompletos.device = dadosCompletos.device || detectarDispositivo();
    }

    enfileirarEnvio({
        sessionId,
        eventType,
        data: dadosCompletos,
    });
}
