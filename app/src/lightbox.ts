import gsap from 'gsap';
import type { Media } from './data.ts';
import { $, onDrag, reduceMotion, wrap } from './util.ts';

const dialog = $<HTMLDialogElement>('.lightbox');
const stage = $('[data-stage]', dialog);
const title = $('#lightbox-title', dialog);
const count = $('[data-count]', dialog);
const prev = $('[data-prev]', dialog);
const next = $('[data-next]', dialog);
let items: Media[] = [];
let index = 0;
let trigger: HTMLElement | null = null;

const create = (m: Media) => {
    if (m.kind === 'video') {
        const video = document.createElement('video');
        Object.assign(video, { src: m.full, poster: m.thumb, controls: true, loop: true, playsInline: true, autoplay: !reduceMotion() });
        video.setAttribute('aria-label', m.title);
        return video;
    }
    const img = new Image();
    img.src = m.full; img.alt = m.alt; img.draggable = false;
    // A miniatura, já em cache, aparece enquanto a versão grande carrega
    img.style.backgroundImage = `url("${m.thumb}")`;
    return img;
};

const render = () => {
    const m = items[index];
    const el = create(m);
    el.classList.add('lightbox__media');
    el.style.setProperty('--ratio', String(m.kind === 'image' && m.full.includes('client-') ? 16 / 9 : fullRatio(m)));
    stage.replaceChildren(el);
    title.textContent = `${m.title} · ${m.meta}`;
    count.textContent = `${index + 1}/${items.length}`;
    count.hidden = prev.hidden = next.hidden = items.length < 2;
    return el;
};

/** As capas de marca são 4:3, mas a peça que elas abrem é 16:9 */
const fullRatio = (m: Media) => m.full.includes('branding--') ? 16 / 9 : m.ratio;

/** Abre o visualizador; a peça cresce a partir de onde estava na tela */
export const openLightbox = (list: Media[], start = 0, from: HTMLElement | null = null) => {
    items = list; index = start; trigger = from;
    const source = from?.querySelector('img.is-on, img, video')?.getBoundingClientRect();
    const el = render();
    if (!dialog.open) dialog.showModal();
    if (reduceMotion()) return;
    gsap.fromTo(dialog, { '--veil': 0 }, { '--veil': 1, duration: 0.35, ease: 'power1.out' });
    if (source?.width) {
        const box = el.getBoundingClientRect();
        gsap.fromTo(el, {
            x: source.left + source.width / 2 - (box.left + box.width / 2),
            y: source.top + source.height / 2 - (box.top + box.height / 2),
            scale: source.width / box.width
        }, { x: 0, y: 0, scale: 1, duration: 0.6, ease: 'expo.out', clearProps: 'transform' });
    }
};

export const stepLightbox = (dir: number) => {
    if (items.length < 2) return;
    index = wrap(index + dir, items.length);
    const el = render();
    if (!reduceMotion()) gsap.from(el, { x: dir * 60, opacity: 0, duration: 0.4, ease: 'expo.out', clearProps: 'transform,opacity' });
};

export const closeLightbox = () => { if (dialog.open) dialog.close(); };

export const initLightbox = () => {
    prev.addEventListener('click', () => stepLightbox(-1));
    next.addEventListener('click', () => stepLightbox(1));
    dialog.addEventListener('click', e => {
        const t = e.target as Element;
        if (t.closest('[data-close]') || t === dialog || t === stage) closeLightbox();
    });
    dialog.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    });
    dialog.addEventListener('close', () => { stage.replaceChildren(); trigger?.focus({ preventScroll: true }); });
    let travelled = 0;
    onDrag(stage, { onStart: () => { travelled = 0; }, onMove: dx => { travelled += dx; } });
    window.addEventListener('pointerup', () => {
        if (dialog.open && Math.abs(travelled) > 50) stepLightbox(travelled < 0 ? 1 : -1);
        travelled = 0;
    });
};
