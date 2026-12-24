import { brands, films, layers, posters, series, type Media } from './data.ts';

/** Funções puras que devolvem HTML. Rodam no build (vite.config.ts), não no navegador. */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const thumb = (m: Media) => m.kind === 'video'
    ? `<video muted loop playsinline preload="none" poster="${m.thumb}" data-src="${m.full}" aria-hidden="true"></video><span class="sr-only">${esc(m.title)} (vídeo)</span>`
    : `<img src="${m.thumb}" alt="${esc(m.alt)}" loading="lazy" decoding="async" draggable="false">`;

export const renderNav = () => `
        <a class="skip pill" href="#conteudo">Pular para o conteúdo</a>
        <nav class="nav" aria-label="Principal" data-nav>
            <button type="button" class="pill nav__toggle" data-menu aria-expanded="false" aria-controls="nav-list">Menu</button>
            <ul class="nav__list" id="nav-list">
                ${layers.map(l => `<li><a class="pill" href="#${l.id}" role="button" data-layer="${l.id}" aria-expanded="false" aria-controls="${l.id}">${l.label}</a></li>`).join('\n                ')}
            </ul>
        </nav>
        <a class="pill topbar__info" href="#info" role="button" data-layer="info" aria-expanded="false" aria-controls="info">Informações</a>`;

const showreel = () => `
        <section class="layer reel" id="showreel" aria-label="Showreel">
            <div class="reel__screen">
                <video class="reel__preview" muted loop playsinline preload="none" poster="src/img/opt/reel-preview-poster.webp" data-src="src/img/reel-preview.mp4" aria-hidden="true"></video>
                <div class="reel__player" data-player></div>
                <button type="button" class="reel__expand" data-expand><span class="pill">Assistir em tela cheia</span></button>
            </div>
            <button type="button" class="pill reel__close" data-reel-close hidden>Fechar</button>
            <ul class="reel__films" aria-label="Filmes">
                ${films.map((f, i) => `<li><button type="button" class="pill" data-film="${f.id}" aria-pressed="${i === 0}">${esc(f.title)}<span class="sr-only">, ${esc(f.meta)}</span></button></li>`).join('\n                ')}
            </ul>
        </section>`;

const mural = () => `
        <section class="layer mural" id="mural" aria-label="Mural: colagem com todos os trabalhos. As mesmas peças estão em Cartazes, Marcas e Projetos."><div class="mural__canvas" data-mural aria-hidden="true"></div></section>`;

const strip = () => `
        <section class="layer strip" id="cartazes" aria-label="Cartazes e motion posters">
            <ol class="strip__track" data-strip>
                ${posters.map((m, i) => `<li class="strip__item" style="--ratio:${m.ratio.toFixed(4)}"><button type="button" data-poster="${i}">${thumb(m)}</button><p class="strip__caption" aria-hidden="true">${esc(m.title)}<span>${m.meta}</span></p></li>`).join('\n                ')}
            </ol>
            <div class="strip__controls">
                <button type="button" class="pill" data-strip-prev aria-label="Cartaz anterior">Anterior</button>
                <span class="pill is-static"><span data-strip-current>01</span>/${posters.length}</span>
                <button type="button" class="pill" data-strip-next aria-label="Próximo cartaz">Próximo</button>
            </div>
        </section>`;

const wall = () => `
        <section class="layer wall" id="marcas" aria-label="Marcas e clientes">
            <ul class="wall__grid" data-wall>
                ${brands.map((b, i) => `<li class="wall__tile"><button type="button" class="card-photo" data-brand="${i}"><img src="${b.cover}" alt="${esc(b.alt)}" width="800" height="600" loading="lazy" decoding="async" draggable="false"><span class="card-photo__name">${esc(b.name)}</span><span class="card-photo__field">${esc(b.field)}</span></button></li>`).join('\n                ')}
            </ul>
        </section>`;

const projects = () => `
        <section class="layer projects" id="projetos" aria-label="Projetos" tabindex="-1">
            <ul class="projects__grid">
                ${series.map((s, i) => `<li><button type="button" class="project" data-series="${i}"><span class="project__image">${s.images.map((m, n) => `<img src="${m.thumb}" alt="${n ? '' : esc(m.alt)}" loading="lazy" decoding="async"${n ? '' : ' class="is-on"'}>`).join('')}${s.images.length > 1 ? `<span class="project__ticks" aria-hidden="true">${s.images.map((_, n) => `<i${n ? '' : ' class="is-on"'}></i>`).join('')}</span>` : ''}</span><span class="project__title">${esc(s.title)}</span><span class="project__meta">${esc(s.meta)}</span><span class="project__text">${esc(s.text)}</span></button></li>`).join('\n                ')}
            </ul>
        </section>`;

const music = () => `
        <section class="layer music" id="musica" aria-labelledby="music-title">
            <div class="music__bar" data-music-handle><h2 id="music-title">Pizzadelic</h2><button type="button" class="pill" data-close-layer="musica">Fechar</button></div>
            <p>O alter ego musical de Antônio: compositor e produtor que mistura alternativo, eletrônico e pop experimental. Cada lançamento é coletivo, com amigos e artistas convidados somando camadas às faixas.</p>
            <div class="music__player" data-spotify="https://open.spotify.com/embed/artist/42GRQ5uDSeHGl1qAf5bIxj?utm_source=generator&amp;theme=0"></div>
            <a href="https://open.spotify.com/artist/42GRQ5uDSeHGl1qAf5bIxj" target="_blank" rel="noopener noreferrer">Ouvir no Spotify ↗<span class="sr-only"> (abre em nova aba)</span></a>
        </section>`;

export const renderLayers = () => [showreel(), mural(), strip(), wall(), projects(), music()].join('\n');

const link = (href: string, name: string, handle: string) =>
    `<li><a href="${href}" target="_blank" rel="noopener noreferrer">${name}<span>${handle} ↗</span><span class="sr-only"> (abre em nova aba)</span></a></li>`;

export const renderInfo = () => `
        <aside class="layer info" id="info" aria-label="Informações">
            <div class="info__card">
                <button type="button" class="pill info__close" data-close-layer="info">Fechar</button>
                <img class="info__photo" src="src/img/opt/me-800.webp" alt="Antônio Henrique sorrindo, de gorro amarelo, sobre fundo amarelo" width="800" height="1067" loading="lazy" decoding="async">
                <p>Antônio Henrique é diretor de arte com foco em branding e design digital. Faz a ponte entre a estratégia do cliente e uma estética que se lembra, do briefing à última entrega.</p>
                <p>Trabalha o ciclo completo: planejamento, criação, produção e gestão de peças nos canais digitais. Formação em Publicidade &amp; Propaganda e domínio das ferramentas do mercado.</p>
                <p>8+ anos de estrada, 60+ projetos entregues.</p>
            </div>
            <div class="info__card"><h2>Contato</h2>
                <p>Disponível para freelas, colaborações e projetos de longa duração.</p>
                <ul class="info__links">${link('https://www.instagram.com/nuvensgordas/', 'Instagram', '@nuvensgordas')}${link('https://www.linkedin.com/in/antoniohenriquedesign/', 'LinkedIn', 'antoniohenriquedesign')}${link('https://www.behance.net/nuvensgordas', 'Behance', 'nuvensgordas')}</ul>
            </div>
            <div class="info__card"><h2>Faz</h2><ul><li>Direção de arte</li><li>Branding</li><li>Motion graphics</li><li>Vídeo</li><li>Fotografia</li><li>Social media</li></ul></div>
            <div class="info__card"><h2>Ferramentas</h2><ul><li>Adobe Suite</li><li>Figma</li><li>Blender</li><li>CapCut</li><li>Meta Ads</li></ul></div>
            <div class="info__card"><h2>Marcas</h2><ul>${brands.map(b => `<li>${esc(b.name)}</li>`).join('')}</ul></div>
            <div class="info__card"><h2>Base</h2><p>São Paulo, Brasil</p><p>© ${new Date().getFullYear()} Antônio Henrique<br>Desenvolvimento: Fabio Javarrotti</p></div>
        </aside>`;
