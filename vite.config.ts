import { defineConfig, type Plugin } from 'vite';
import { renderInfo, renderLayers, renderNav } from './app/src/render.ts';

/**
 * Escreve o conteúdo no HTML durante o build, a partir de app/src/data.ts.
 * Assim o site continua legível para buscadores e sem JavaScript.
 */
const prerender = (): Plugin => ({
    name: 'prerender',
    transformIndexHtml: {
        order: 'post',
        handler: html => html
            .replace('<!--fontes-->', '<link rel="preload" href="./assets/archivo-var.woff2" as="font" type="font/woff2" crossorigin>')
            .replace('<!--navegacao-->', renderNav())
            .replace('<!--camadas-->', renderLayers())
            .replace('<!--informacoes-->', renderInfo())
    }
});

// O build sai na raiz do repositório porque é de lá que o GitHub Pages publica.
export default defineConfig({
    root: 'app',
    base: './',
    publicDir: false,
    plugins: [prerender()],
    build: {
        outDir: '..',
        emptyOutDir: false,
        assetsInlineLimit: 0,
        modulePreload: false,
        rollupOptions: {
            output: {
                entryFileNames: 'assets/app.js',
                assetFileNames: info => info.names?.[0]?.endsWith('.css') ? 'assets/app.css' : 'assets/[name][extname]'
            }
        }
    }
});
