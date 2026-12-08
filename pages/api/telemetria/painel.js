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
            .select('created_at', { count: 'exact' })
            .gte('created_at', start.toISOString())
            .lt('created_at', end.toISOString())
            .order('created_at', { ascending: false })
            .limit(1)
            .abortSignal(AbortSignal.timeout(5000));
        if (result.error || result.count === null) return res.status(503).end();
        return res.status(200).json({date, total: result.count, latest: result.data[0]?.created_at ?? null});
    } catch {
        return res.status(503).end();
    }
}
