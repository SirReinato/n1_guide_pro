import { createHash, timingSafeEqual } from 'node:crypto';
import { adminClient } from '../../../src/lib/supabaseAdmin';

const day = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
});
const digest = (value) => createHash('sha256').update(value).digest();

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).end();
    }
    const token = process.env.EPRO_READ_TOKEN;
    const authorization = req.headers.authorization || '';
    if (!token || !timingSafeEqual(digest(authorization), digest('Bearer ' + token))) {
        return res.status(401).end();
    }
    if (!adminClient || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).end();

    const date = day.format(new Date());
    const start = new Date(date + 'T00:00:00-03:00');
    const end = new Date(start.getTime() + 86400000);
    try {
        const result = await adminClient.from('telemetria_sessoes')
            .select('created_at, updated_at, payload', { count: 'exact' })
            .gte('created_at', start.toISOString())
            .lt('created_at', end.toISOString())
            .order('created_at', { ascending: false })
            .limit(1)
            .abortSignal(AbortSignal.timeout(5000));
        if (result.error || result.count === null) return res.status(503).end();
        const session = result.data[0];
        const payload = session?.payload;
        const details = payload ? {
            startedAt: payload.startedAt || session.created_at,
            lastActivityAt: payload.lastActivityAt || session.updated_at,
            device: String(payload.device || 'Desconhecido').slice(0, 40),
            referrer: String(payload.referrer || 'Direto').slice(0, 200),
            articles: Array.isArray(payload.articles)
                ? payload.articles.slice(-12).map((item) => String(item?.title || '').slice(0, 150)).filter(Boolean) : [],
            ticketCopies: Number(payload.ticketCopies) || 0,
            positive: Number(payload.votes?.positivo) || 0,
            negative: Number(payload.votes?.negativo) || 0,
            zeroSearches: Array.isArray(payload.zeroSearches) ? payload.zeroSearches.length : 0,
            aiPrompts: Array.isArray(payload.aiPrompts) ? payload.aiPrompts.length : 0,
            feedbacks: Array.isArray(payload.feedbacks) ? payload.feedbacks.length : 0,
        } : null;
        return res.status(200).json({date, total: result.count, latest: session?.created_at ?? null, details});
    } catch {
        return res.status(503).end();
    }
}
