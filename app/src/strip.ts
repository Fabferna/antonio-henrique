import gsap from 'gsap';
import { posters } from './data.ts';
import { registerLayer } from './layers.ts';
import { openLightbox } from './lightbox.ts';
import { $, $$, clamp, onDrag, playVideo, reduceMotion, wrap } from './util.ts';

/** Fita de cartazes: rolagem livre, em loop, com inércia. Flutua sobre as outras camadas. */
export const initStrip = () => {
    const track = $('[data-strip]');
    const items = $$('.strip__item', track);
    const current = $('[data-strip-current]');
    let boxes: { left: number; width: number }[] = [];
    let total = 0;
    let x = 0, v = 0, skew = 0, lastX = 0;
    let held = false;
    let glide: gsap.core.Tween | null = null;

    const measure = () => {
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        total = 0;
        boxes = items.map(el => {
            const box = { left: total, width: el.offsetWidth };
            total += box.width + gap;
            return box;
        });
    };

    const center = () => window.innerWidth / 2;
    const itemCenter = (i: number) => boxes[i].left + boxes[i].width / 2;
    /** Distância, no sentido mais curto do loop, até a peça ficar no centro */
    const offsetTo = (i: number) => wrap(center() - itemCenter(i) - x + total / 2, total) - total / 2;
    const nearest = () => boxes.reduce((best, _, i) => Math.abs(offsetTo(i)) < Math.abs(offsetTo(best)) ? i : best, 0);

    const goTo = (i: number, duration = 0.7) => {
        v = 0;
        glide?.kill();
        const state = { x };
        glide = gsap.to(state, { x: x + offsetTo(i), duration: reduceMotion() ? 0 : duration, ease: 'expo.out', onUpdate: () => { x = state.x; }, onComplete: () => { glide = null; } });
    };
    const step = (dir: 1 | -1) => goTo(wrap(nearest() + dir, items.length));

    const render = (force = false) => {
        const speed = x - lastX;
        if (!force && Math.abs(speed) < 0.01 && Math.abs(skew) < 0.01) return;
        lastX = x;
        skew = reduceMotion() ? 0 : skew + (clamp(speed * -0.16, -7, 7) - skew) * 0.16;
        items.forEach((el, i) => {
            const b = boxes[i];
            // Cada peça dá a volta sozinha, fora da tela
            const left = wrap(b.left + x + b.width + 40, total) - b.width - 40;
            el.style.transform = `translate3d(${left}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
            const video = el.querySelector('video');
            if (video) { if (left < window.innerWidth && left + b.width > 0) playVideo(video); else video.pause(); }
        });
        const n = String(nearest() + 1).padStart(2, '0');
        if (current.textContent !== n) current.textContent = n;
    };

    const tick = (_t: number, dt: number) => {
        if (!held && !glide) { v *= Math.exp(-dt / 380); x += v * Math.min(dt, 50); }
        render();
    };

    onDrag(track, {
        onStart: () => { held = true; v = 0; glide?.kill(); glide = null; },
        onMove: dx => { x += dx; },
        onRelease: vx => { v = clamp(vx, -5, 5); }
    });
    const release = () => { held = false; };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('resize', () => { if (boxes.length) { const i = nearest(); measure(); x += offsetTo(i); render(true); } });

    track.addEventListener('click', e => {
        const button = (e.target as Element).closest<HTMLElement>('[data-poster]');
        if (button) openLightbox(posters, Number(button.dataset.poster), button);
    });
    // Tab traz a peça focada para o centro
    track.addEventListener('focusin', e => {
        const button = (e.target as Element).closest<HTMLElement>('[data-poster]');
        if (button?.matches(':focus-visible')) goTo(Number(button.dataset.poster));
    });
    $('#cartazes').addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    $('[data-strip-next]').addEventListener('click', () => step(1));
    $('[data-strip-prev]').addEventListener('click', () => step(-1));

    registerLayer('cartazes', {
        open: () => {
            const first = !boxes.length;
            measure();
            if (first) x = center() - itemCenter(0);
            render(true);
            gsap.ticker.remove(tick);
            gsap.ticker.add(tick);
            if (!reduceMotion()) v = -2.6; // entra correndo e desacelera
        },
        close: () => { gsap.ticker.remove(tick); $$<HTMLVideoElement>('video', track).forEach(el => el.pause()); },
        wheel: (dx, dy) => { glide?.kill(); glide = null; v = clamp(v - (Math.abs(dx) > Math.abs(dy) ? dx : dy) * 0.0045, -4, 4); }
    });
};
