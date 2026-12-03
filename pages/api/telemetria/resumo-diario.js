import crypto from "crypto";
import { enviarResumoDiarioTelegram } from "../../../src/lib/telegramTelemetry";

function autenticarCron(req) {
    const segredo = process.env.CRON_SECRET;
    if (!segredo) {
        return process.env.NODE_ENV !== "production";
    }

    const authHeader = req.headers.authorization || "";
    const esperado = `Bearer ${segredo}`;

    const bufRecebido = Buffer.from(authHeader);
    const bufEsperado = Buffer.from(esperado);
    if (bufRecebido.length !== bufEsperado.length) return false;

    return crypto.timingSafeEqual(bufRecebido, bufEsperado);
}

export default async function handler(req, res) {
    if (req.method !== "GET" && req.method !== "POST") {
        return res.status(405).json({ error: "Método não permitido" });
    }

    if (!autenticarCron(req)) {
        return res.status(401).json({ error: "Não autorizado" });
    }

    const dataQuery = typeof req.query?.data === "string" ? req.query.data : undefined;
    const resultado = await enviarResumoDiarioTelegram(dataQuery);

    if (!resultado.ok) {
        return res.status(500).json(resultado);
    }

    return res.status(200).json(resultado);
}
