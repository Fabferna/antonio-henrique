import gsap from 'gsap';
import { brands, posters, series, type Media } from './data.ts';
import { isCovered, isOpen, registerLayer } from './layers.ts';
import { openLightbox } from './lightbox.ts';
import { Pan } from './pan.ts';
import { $, clamp, compactScreen, onDrag, playVideo, reduceMotion, wrap } from './util.ts';

type Piece = { el: HTMLButtonElement; media: Media; video: HTMLVideoElement | null; w: number; h: number; x: number; y: number; depth: number };

/** Sorteio com semente: a colagem é irregular, mas igual em toda visita */
const random = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const collection = (): Media[] => {
    const covers = brands.map(b => ({ ...b.images[0], thumb: b.cover, alt: b.alt, ratio: 4 / 3 }));
    const rest = series.filter(s => !brands.some(b => b.name === s.title)).flatMap(s => s.images);
    // Intercala cartazes (em pé) com o resto (deitado) para a colagem não formar blocos
    const others = [...covers, ...rest];
    return posters.flatMap((p, i) => [p, ...others.slice(i, i + 1)]).concat(others.slice(posters.length));
};

export const initMural = () => {
    const canvas = $('[data-mural]');
    const pan = new Pan(0.3, -1);
    let pieces: Piece[] = [];
    let world = { w: 0, h: 0 };

    const build = () => {
        const media = collection();
        pieces = media.map(m => {
            const el = document.createElement('button');
            el.type = 'button';
            el.tabIndex = -1;
            el.className = 'mural__piece';
            el.dataset.title = m.title;
            el.innerHTML = m.kind === 'video'
                ? `<video muted loop playsinline preload="none" poster="${m.thumb}" data-src="${m.full}"></video>`
                : `<img src="${m.thumb}" alt="" decoding="async" draggable="false">`;
            el.addEventListener('click', () => openLightbox(media, media.indexOf(m), el));
            canvas.append(el);
            return { el, media: m, video: el.querySelector('video'), w: 0, h: 0, x: 0, y: 0, depth: 1 };
        });
        layout();
    };

    /** Espalha as peças num mundo maior que a tela, escolhendo sempre o ponto mais vazio */
    const layout = () => {
        const next = random(98);
        const base = compactScreen() ? 150 : clamp(window.innerWidth * 0.235, 260, 430);
        world = { w: Math.max(window.innerWidth * 1.2, window.innerWidth + base * 1.3), h: Math.max(window.innerHeight * 1.2, window.innerHeight + base * 1.8) };
        const placed: { x: number; y: number }[] = [];
        pieces.forEach(p => {
            p.w = base * (p.media.ratio > 1 ? 1.05 : 0.78) * (0.8 + next() * 0.4);
            p.h = p.w / p.media.ratio;
            let best = { x: 0, y: 0 }, bestDistance = -1;
            for (let i = 0; i < 14; i++) {
                const c = { x: next() * world.w, y: next() * world.h };
                const d = Math.min(...placed.map(q => {
                    const dx = Math.abs(q.x - c.x), dy = Math.abs(q.y - c.y);
                    return Math.hypot(Math.min(dx, world.w - dx), Math.min(dy, world.h - dy));
                }), 1e9);
                if (d > bestDistance) { best = c; bestDistance = d; }
            }
            placed.push(best);
            p.x = best.x; p.y = best.y;
            // As peças maiores correm mais, como se estivessem mais perto
            p.depth = 0.75 + (p.w / base) * 0.35;
            p.el.style.width = `${p.w}px`;
            p.el.style.height = `${p.h}px`;
            p.el.style.zIndex = String(Math.round(p.depth * 100));
        });
    };

    const tick = (_t: number, dt: number) => {
        if (isCovered('mural')) { pieces.forEach(p => p.video?.pause()); return; }
        pan.step(Math.min(dt, 50));
        pieces.forEach(p => {
            const x = wrap(p.x + pan.x * p.depth, world.w) - (world.w - window.innerWidth) / 2;
            const y = wrap(p.y + pan.y * p.depth, world.h) - (world.h - window.innerHeight) / 2;
            p.el.style.transform = `translate3d(${x - p.w / 2}px, ${y - p.h / 2}px, 0)`;
            if (p.video && !compactScreen()) {
                const visible = x > -p.w / 2 && x < window.innerWidth + p.w / 2 && y > -p.h / 2 && y < window.innerHeight + p.h / 2;
                if (visible) playVideo(p.video); else p.video.pause();
            }
        });
    };

    canvas.addEventListener('pointerover', e => { pan.slow = e.pointerType === 'mouse' && !!(e.target as Element).closest('.mural__piece'); });
    canvas.addEventListener('pointerleave', () => { pan.slow = false; });
    onDrag(canvas, {
        onStart: () => pan.hold(true),
        onMove: (dx, dy) => pan.push(dx, dy),
        onRelease: (vx, vy) => pan.fling(vx, vy)
    });
    const release = () => pan.hold(false);
    // capture: roda antes do onRelease, que precisa do impulso intacto
    window.addEventListener('pointerup', release, { capture: true });
    window.addEventListener('pointercancel', release, { capture: true });
    window.addEventListener('resize', () => { if (isOpen('mural')) layout(); });

    registerLayer('mural', {
        opaque: true,
        open: () => {
            if (pieces.length) layout(); else build();
            gsap.ticker.remove(tick);
            tick(0, 16);
            gsap.ticker.add(tick);
            if (!reduceMotion()) {
                gsap.fromTo(pieces.map(p => p.el.firstElementChild), { scale: 0.82, opacity: 0 }, {
                    scale: 1, opacity: 1, duration: 0.6, ease: 'expo.out', overwrite: true, clearProps: 'transform,opacity',
                    stagger: { amount: 0.55, from: 'random' }
                });
            }
        },
        close: () => { gsap.ticker.remove(tick); pieces.forEach(p => p.video?.pause()); },
        wheel: (dx, dy) => pan.fling(clamp(-dx * 0.012, -2, 2), clamp(-dy * 0.012, -2, 2))
    });
};
