// @ts-check
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

// Embeds externos não fazem parte do que testamos aqui
const EXTERNAL = /spotify|vimeo|scdn|ERR_|net::/i;
const LAYERS = ['showreel', 'mural', 'cartazes', 'marcas', 'projetos', 'musica', 'info'];

async function open(page, hash = '') {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !EXTERNAL.test(m.text())) errors.push(m.text()); });
    await page.route(/open\.spotify\.com|player\.vimeo\.com/, r => r.abort());
    await page.goto('/' + hash);
    return errors;
}

const isMobile = testInfo => testInfo.project.name === 'mobile';

/** Clica na etiqueta da camada, abrindo antes o menu no mobile */
async function toggle(page, id, testInfo) {
    if (isMobile(testInfo) && id !== 'info') await page.locator('[data-menu]').click();
    await page.locator(`[data-layer="${id}"]`).click();
}
const layer = (page, id) => page.locator(`#${id}`);
const transform = locator => locator.evaluate(el => el.style.transform);

test.describe('Estrutura', () => {
    test('carrega sem erros, com um h1 e sem rolagem na página', async ({ page }) => {
        const errors = await open(page);
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('h1')).toContainText('Antônio Henrique');
        const overflow = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]);
        expect(Math.max(...overflow)).toBeLessThanOrEqual(0);
        expect(errors).toEqual([]);
    });

    test('todas as imagens e vídeos citados existem', async ({ page, request }) => {
        await open(page, '#mural');
        await expect(page.locator('.mural__piece').first()).toBeAttached();
        const urls = await page.evaluate(() => [...new Set([...document.querySelectorAll('[src], [poster], [data-src]')]
            .flatMap(el => [el.getAttribute('src'), el.getAttribute('poster'), el.getAttribute('data-src')])
            .filter(u => u && u.startsWith('src/')))]);
        expect(urls.length).toBeGreaterThan(50);
        const missing = [];
        await Promise.all(urls.map(async u => { if (!(await request.head('/' + u)).ok()) missing.push(u); }));
        expect(missing).toEqual([]);
    });

    test('sem JavaScript o conteúdo continua acessível', async ({ browser }) => {
        const context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        await page.goto('http://localhost:4173/');
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.locator('.strip__item')).toHaveCount(22);
        await expect(page.locator('.strip__item img').first()).toBeVisible();
        await expect(page.getByText('@nuvensgordas')).toBeVisible();
        await context.close();
    });

    for (const id of ['', ...LAYERS]) {
        test(`axe: ${id || 'início'} sem violações sérias`, async ({ page }) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await open(page, id && `#${id}`);
            await page.waitForTimeout(500);
            const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).exclude('iframe').analyze();
            const serious = violations.filter(v => ['serious', 'critical'].includes(v.impact || ''));
            expect(serious.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
        });
    }
});

test.describe('Camadas', () => {
    test('empilham no desktop; no mobile só uma fica aberta', async ({ page }, testInfo) => {
        await open(page);
        await toggle(page, 'mural', testInfo);
        await expect(layer(page, 'mural')).toBeVisible();
        await toggle(page, 'cartazes', testInfo);
        await expect(layer(page, 'cartazes').locator('.strip__track')).toBeVisible();
        if (isMobile(testInfo)) await expect(layer(page, 'mural')).toBeHidden();
        else await expect(layer(page, 'mural')).toBeVisible();
        await expect(page).toHaveURL(/#cartazes$/);
    });

    test('Esc fecha da mais nova para a mais antiga', async ({ page }, testInfo) => {
        test.skip(isMobile(testInfo), 'Pilha só existe no desktop');
        await open(page);
        await toggle(page, 'mural', testInfo);
        await toggle(page, 'marcas', testInfo);
        await page.keyboard.press('Escape');
        await expect(layer(page, 'marcas')).toBeHidden();
        await expect(layer(page, 'mural')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(layer(page, 'mural')).toBeHidden();
    });

    test('camada escondida volta para a frente em vez de fechar', async ({ page }, testInfo) => {
        test.skip(isMobile(testInfo), 'Pilha só existe no desktop');
        await open(page);
        await toggle(page, 'mural', testInfo);
        await toggle(page, 'marcas', testInfo);
        await toggle(page, 'mural', testInfo);
        await expect(page.locator('[data-layer="mural"]')).toHaveAttribute('aria-expanded', 'true');
        const [mural, marcas] = await Promise.all(['mural', 'marcas'].map(id => layer(page, id).evaluate(el => Number(el.style.zIndex))));
        expect(mural).toBeGreaterThan(marcas);
    });

    test('rolar na tela inicial abre o mural', async ({ page }, testInfo) => {
        test.skip(isMobile(testInfo), 'Sem roda no toque');
        await open(page);
        await page.mouse.move(700, 450);
        await page.mouse.wheel(0, 200);
        await expect(layer(page, 'mural')).toBeVisible();
    });

    test('âncoras do site antigo abrem a camada certa', async ({ page }) => {
        await open(page, '#contato');
        await expect(layer(page, 'info')).toBeVisible();
    });

    test('o mural desliza com o cursor e para com movimento reduzido', async ({ page }, testInfo) => {
        test.skip(isMobile(testInfo), 'Depende do mouse');
        await open(page, '#mural');
        const piece = page.locator('.mural__piece').first();
        await page.mouse.move(1430, 450);
        const before = await transform(piece);
        await expect.poll(() => transform(piece)).not.toBe(before);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForTimeout(1800);
        const still = await transform(piece);
        await page.waitForTimeout(300);
        expect(await transform(piece)).toBe(still);
    });

    test('Marcas mostra cada marca uma única vez para leitores de tela', async ({ page }) => {
        await open(page, '#marcas');
        await expect(layer(page, 'marcas').getByRole('button')).toHaveCount(10);
    });
});

test.describe('Cartazes', () => {
    test('botões avançam e voltam um cartaz', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, '#cartazes');
        const current = page.locator('[data-strip-current]');
        await expect(current).toHaveText('01');
        await page.getByRole('button', { name: 'Próximo cartaz' }).click();
        await expect(current).toHaveText('02');
        await page.getByRole('button', { name: 'Cartaz anterior' }).click();
        await page.getByRole('button', { name: 'Cartaz anterior' }).click();
        await expect(current).toHaveText('22');
    });

    test('arrastar move a fita sem abrir o visualizador', async ({ page }, testInfo) => {
        test.skip(isMobile(testInfo), 'Arrasto com mouse');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, '#cartazes');
        await page.waitForTimeout(400);
        await page.mouse.move(1000, 450);
        await page.mouse.down();
        await page.mouse.move(300, 450, { steps: 10 });
        await page.mouse.up();
        await expect(page.locator('[data-strip-current]')).not.toHaveText('01');
        await expect(page.getByTestId('lightbox')).toBeHidden();
    });

    test('abrir um cartaz, navegar com as setas e devolver o foco', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, '#cartazes');
        await page.getByRole('button', { name: 'Próximo cartaz' }).click();
        const poster = page.locator('[data-poster="1"]');
        await poster.click();
        const box = page.getByTestId('lightbox');
        await expect(box.locator('img')).toHaveAttribute('src', /artorias-poster-4-1600/);
        await page.keyboard.press('ArrowRight');
        await expect(box.locator('[data-count]')).toHaveText('3/22');
        await page.keyboard.press('Escape');
        await expect(box).toBeHidden();
        await expect(poster).toBeFocused();
        await expect(layer(page, 'cartazes')).toBeVisible();
    });

    test('vídeos não tocam com movimento reduzido', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await open(page, '#cartazes');
        await page.waitForTimeout(600);
        expect(await page.locator('#cartazes video').evaluateAll(vs => vs.filter(v => !(/** @type {HTMLVideoElement} */ (v).paused)).length)).toBe(0);
    });
});

test.describe('Projetos, showreel e música', () => {
    test('passar o mouse folheia as imagens da série', async ({ page }, testInfo) => {
        test.skip(isMobile(testInfo), 'Depende do mouse');
        await open(page, '#projetos');
        await page.waitForTimeout(1300);
        const image = page.locator('[data-series="0"] .project__image');
        const box = await image.boundingBox();
        if (!box) throw new Error('sem caixa');
        await page.mouse.move(box.x + box.width * 0.9, box.y + 50);
        await expect(image.locator('img').nth(4)).toHaveClass(/is-on/);
        await image.click({ position: { x: box.width * 0.9, y: 50 } });
        await expect(page.getByTestId('lightbox').locator('[data-count]')).toHaveText('5/5');
    });

    test('showreel cresce até a tela inteira, troca de filme e volta', async ({ page }) => {
        await open(page, '#showreel');
        await page.getByRole('button', { name: 'Assistir em tela cheia' }).click();
        const frame = page.locator('#showreel iframe');
        await expect(frame).toHaveAttribute('src', /video\/1187397152/);
        await expect.poll(() => page.locator('#showreel').evaluate(el => el.clientWidth - innerWidth)).toBe(0);
        await page.getByRole('button', { name: /Sumahaze/ }).click();
        await expect(frame).toHaveAttribute('src', /video\/452013643/);
        await page.locator('[data-reel-close]').click();
        await expect(frame).toHaveCount(0);
        await expect(page.getByRole('button', { name: 'Assistir em tela cheia' })).toBeFocused();
    });

    test('Spotify só carrega quando a janela abre', async ({ page }, testInfo) => {
        await open(page);
        await expect(page.locator('#musica iframe')).toHaveCount(0);
        await toggle(page, 'musica', testInfo);
        await expect(page.locator('#musica iframe')).toHaveAttribute('src', /open\.spotify\.com/);
    });

    test('funções globais antigas continuam funcionando', async ({ page }) => {
        await open(page);
        const count = page.getByTestId('lightbox').locator('[data-count]');
        await page.evaluate(() => /** @type {any} */ (window).openGallery('foto', 2));
        await expect(count).toHaveText('3/3');
        await page.evaluate(() => /** @type {any} */ (window).changeGalleryImage(1));
        await expect(count).toHaveText('1/3');
        await page.evaluate(() => { /** @type {any} */ (window).closeModal(); /** @type {any} */ (window).openClientModal('ciee'); });
        await expect(page.locator('#lightbox-title')).toContainText('CIEE RS');
    });
});
