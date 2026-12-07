const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function verificar() {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        for (const [width, reducedMotion] of [[320, "reduce"], [390, "no-preference"], [768, "reduce"]]) {
            const page = await browser.newPage({
                viewport: { width, height: 700 },
                isMobile: true,
                hasTouch: true,
                reducedMotion,
            });
            await page.route("**/api/telemetria/**", route => route.fulfill({ status: 204 }));
            await page.goto(process.env.TEST_URL || "http://localhost:3127");
            const assistente = page.getByRole("button", { name: "Abrir assistente de IA" });
            await assistente.waitFor();
            await page.evaluate(() => document.fonts.ready);
            await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
            const texto = await page.locator("footer .ajustesTitlo").boundingBox();
            const botao = await assistente.boundingBox();
            const letreiro = page.getByLabel("Categorias disponíveis na base de conhecimento");
            const animado = await letreiro.evaluate(elemento =>
                getComputedStyle(elemento.firstElementChild).animationName !== "none"
            );
            console.log({ width, reducedMotion, animado, espaco: botao.y - texto.y - texto.height });
            assert.equal(animado, reducedMotion === "no-preference");
            assert.ok(texto.y + texto.height <= botao.y, "O texto do rodapé deve ficar acima do Assistente IA");
            await page.close();
        }
    } finally {
        await browser.close();
    }
}

verificar().catch(error => { console.error(error); process.exitCode = 1; });
