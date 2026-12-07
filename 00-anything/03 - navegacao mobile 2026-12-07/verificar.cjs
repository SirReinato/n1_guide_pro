const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function verificar() {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    try {
        const url = process.env.TEST_URL || "http://localhost:3127";
        for (const width of [320, 430, 768]) {
            const page = await browser.newPage({
                viewport: { width, height: 850 },
                isMobile: true,
                hasTouch: true,
            });
            await page.route("**/api/telemetria/**", route => route.fulfill({ status: 204 }));
            await page.goto(url);
            await page.getByText("Toque em Buscar um manual ou abra Categorias").waitFor({ timeout: 5000 });
            assert.equal(await page.locator("#input-busca-principal").isVisible(), false);
            await page.getByRole("button", { name: "Buscar um manual" }).tap({ timeout: 5000 });
            const busca = page.getByRole("dialog", { name: "Pesquisar manuais" });
            await busca.getByRole("textbox").fill("Outlook");
            await busca.locator('a[href^="/posts/"]').first().tap();
            await page.waitForURL("**/posts/**");
            console.log(`Busca por toque em ${width}px OK`);

            await page.goto(url);
            const categorias = page.locator("header").getByRole("button", { name: "Categorias" });
            await categorias.tap({ timeout: 5000 });
            assert.equal(await categorias.getAttribute("aria-expanded"), "true");
            const drawer = page.locator("#categorias-mobile");
            await drawer.locator("nav button").first().tap();
            await drawer.locator('a[href^="/posts/"]').first().tap();
            await page.waitForURL("**/posts/**");
            assert.equal(await drawer.count(), 0);
            console.log(`Categorias por toque em ${width}px OK`);
            await page.close();
        }
        const desktop = await browser.newPage({ viewport: { width: 1024, height: 850 } });
        await desktop.goto(url);
        await desktop.locator("#input-busca-principal").waitFor();
        assert.equal(await desktop.getByRole("button", { name: "Categorias" }).isVisible(), false);
        console.log("Controles desktop OK");
    } finally {
        await browser.close();
    }
}

verificar().catch(error => { console.error(error); process.exitCode = 1; });
