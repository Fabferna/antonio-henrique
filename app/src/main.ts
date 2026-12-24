import './styles.css';
import gsap from 'gsap';
import { clients, series } from './data.ts';
import { initIdent } from './ident.ts';
import { initInfo } from './info.ts';
import { initLayers, openLayer } from './layers.ts';
import { closeLightbox, initLightbox, openLightbox, stepLightbox } from './lightbox.ts';
import { initMural } from './mural.ts';
import { initMusic } from './music.ts';
import { initProjects } from './projects.ts';
import { initReel } from './reel.ts';
import { initStrip } from './strip.ts';
import { $, $$, finePointer, reduceMotion } from './util.ts';
import { initWall } from './wall.ts';

const initClock = () => {
    const zone = { timeZone: 'America/Sao_Paulo' } as const;
    const date = new Intl.DateTimeFormat('pt-BR', { ...zone, day: '2-digit', month: '2-digit', year: 'numeric' });
    const time = new Intl.DateTimeFormat('pt-BR', { ...zone, hour: '2-digit', minute: '2-digit' });
    const update = () => {
        const now = new Date();
        $('[data-date]').textContent = date.format(now).replaceAll('/', '.');
        $('[data-time]').textContent = `${time.format(now)} SP`;
    };
    update();
    setInterval(update, 1000);
};

/** Etiqueta com o nome da peça, que acompanha o cursor sobre o mural */
const initTag = () => {
    if (!finePointer()) return;
    const tag = $('[data-tag]');
    const x = gsap.quickTo(tag, 'x', { duration: 0.25, ease: 'power3' });
    const y = gsap.quickTo(tag, 'y', { duration: 0.25, ease: 'power3' });
    window.addEventListener('pointermove', e => {
        const piece = (e.target as Element).closest?.<HTMLElement>('[data-title]');
        tag.classList.toggle('is-visible', !!piece);
        if (piece) tag.textContent = piece.dataset.title ?? '';
        const edge = window.innerWidth - tag.offsetWidth - 10;
        x(Math.min(e.clientX + 14, edge)); y(e.clientY + 16);
    }, { passive: true });
};

const initIntro = () => {
    $('[data-ident]').addEventListener('click', () => openLayer('mural'));
    if (!finePointer()) $('[data-hint] .pill').textContent = 'Toque para abrir o mural';
    if (reduceMotion()) return;
    gsap.from([...$$('.nav__toggle, .nav__list > li'), $('.topbar__info')], { y: -30, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, delay: 0.25, clearProps: 'transform,opacity' });
    gsap.from('.clock > *', { y: 24, opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, delay: 0.5, clearProps: 'transform,opacity' });
    gsap.from('[data-hint] .pill', { opacity: 0, duration: 0.6, delay: 1.6 });
};

/** Funções globais que o site anterior já expunha */
const galleries = Object.fromEntries(series.map(s => [s.id, s.images]));
Object.assign(window, {
    openMediaModal: (src: string, title = '', kind: 'image' | 'video' = 'image') =>
        openLightbox([{ title, meta: '', alt: title, kind, full: src, thumb: kind === 'image' ? src : '', ratio: 1 }]),
    openGallery: (id: string, start = 0) => { if (galleries[id]) openLightbox(galleries[id], Math.min(start, galleries[id].length - 1)); },
    changeGalleryImage: stepLightbox,
    closeModal: closeLightbox,
    openClientModal: (id: keyof typeof clients) => { if (clients[id]) openLightbox(clients[id].images); },
    closeClientModal: closeLightbox
});

initClock();
initLightbox();
initReel();
initMural();
initStrip();
initWall();
initProjects();
initMusic();
initInfo();
initIntro();
initTag();
initLayers();
void initIdent();
