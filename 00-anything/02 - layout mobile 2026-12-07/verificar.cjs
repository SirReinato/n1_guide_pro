const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function verificar() {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        for (const width of [320, 360, 390, 430, 480, 481, 1024]) {
            const page = await browser.newPage({
                viewport: { width, height: 800 },
                isMobile: width <= 480,
                hasTouch: width <= 480,
            });
            await page.route("**/api/telemetria/**", route => route.fulfill({ status: 204 }));
            await page.goto(process.env.TEST_URL || "http://localhost:3127");
            const ticker = page.getByLabel("Categorias disponíveis na base de conhecimento");
            await ticker.waitFor();
            for (const scroll of [0, 500]) {
                await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), scroll);
                const bounds = await ticker.boundingBox();
                const dimensions = await page.evaluate(() => ({
                    viewport: document.documentElement.clientWidth,
                    pagina: document.documentElement.scrollWidth,
                }));
                console.log({ width, scroll, bounds, ...dimensions });
                assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1);
                assert.ok(dimensions.pagina <= dimensions.viewport + 1);
            }
            await page.close();
        }
    } finally {
        await browser.close();
    }
}

verificar().catch(error => { console.error(error); process.exitCode = 1; });
