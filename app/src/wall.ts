import gsap from 'gsap';
import { brands } from './data.ts';
import { isCovered, isOpen, registerLayer } from './layers.ts';
import { openLightbox } from './lightbox.ts';
import { Pan } from './pan.ts';
import { $, $$, clamp, compactScreen, onDrag, reduceMotion, wrap } from './util.ts';

type Tile = { el: HTMLElement; col: number; row: number };

/** Parede infinita de fotos: a grade é clonada até cobrir a tela e cada célula dá a volta sozinha. */
export const initWall = () => {
    const grid = $('[data-wall]');
    const originals = $$('.wall__tile', grid);
    const pan = new Pan(0.24, 1);
    let tiles: Tile[] = [];
    let cell = { w: 0, h: 0 };
    let cols = 0, rows = 0;

    const layout = () => {
        $$('[data-clone]', grid).forEach(el => el.remove());
        cell = compactScreen() ? { w: 190, h: 206 } : { w: 296, h: 296 };
        cols = Math.ceil(window.innerWidth / cell.w) + 2;
        rows = Math.ceil(window.innerHeight / cell.h) + 2;
        grid.style.setProperty('--cell-w', `${cell.w}px`);
        grid.style.setProperty('--cell-h', `${cell.h}px`);
        const used = new Set<number>();
        tiles = Array.from({ length: cols * rows }, (_, i) => {
            const col = i % cols, row = Math.floor(i / cols);
            // O salto por linha afasta as repetições da mesma marca
            const n = (col + row * 3) % originals.length;
            if (!used.has(n)) { used.add(n); return { el: originals[n], col, row }; }
            const el = originals[n].cloneNode(true) as HTMLElement;
            el.dataset.clone = '';
            el.setAttribute('aria-hidden', 'true');
            $('button', el).tabIndex = -1;
            grid.append(el);
            return { el, col, row };
        });
    };

    const position = (t: Tile) => ({
        x: wrap(t.col * cell.w + pan.x + cell.w, cols * cell.w) - cell.w,
        y: wrap(t.row * cell.h + pan.y + cell.h, rows * cell.h) - cell.h
    });

    const tick = (_t: number, dt: number) => {
        if (isCovered('marcas')) return;
        pan.step(Math.min(dt, 50));
        tiles.forEach(t => {
            const { x, y } = position(t);
            t.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });
    };

    grid.addEventListener('pointerover', e => { pan.slow = e.pointerType === 'mouse' && !!(e.target as Element).closest('button'); });
    grid.addEventListener('pointerleave', () => { pan.slow = false; });
    grid.addEventListener('focusin', e => {
        const tile = tiles.find(t => t.el.contains(e.target as Node));
        if (!tile || !(e.target as Element).matches(':focus-visible')) return;
        const { x, y } = position(tile);
        pan.push((window.innerWidth - cell.w) / 2 - x, (window.innerHeight - cell.h) / 2 - y);
    });
    grid.addEventListener('click', e => {
        const button = (e.target as Element).closest<HTMLElement>('[data-brand]');
        if (button) openLightbox(brands[Number(button.dataset.brand)].images, 0, button);
    });
    onDrag(grid, {
        onStart: () => pan.hold(true),
        onMove: (dx, dy) => pan.push(dx, dy),
        onRelease: (vx, vy) => pan.fling(vx, vy)
    });
    const release = () => pan.hold(false);
    window.addEventListener('pointerup', release, { capture: true });
    window.addEventListener('pointercancel', release, { capture: true });
    window.addEventListener('resize', () => { if (isOpen('marcas')) layout(); });

    registerLayer('marcas', {
        opaque: true,
        open: () => {
            layout();
            gsap.ticker.remove(tick);
            tick(0, 16);
            gsap.ticker.add(tick);
            if (!reduceMotion()) {
                gsap.fromTo(tiles.map(t => t.el.firstElementChild), { y: 40, rotation: () => gsap.utils.random(-7, 7), opacity: 0 }, {
                    y: 0, rotation: 0, opacity: 1, duration: 0.7, ease: 'expo.out', clearProps: 'transform,opacity',
                    stagger: { amount: 0.4, grid: [rows, cols], from: 'center' }
                });
            }
        },
        close: () => gsap.ticker.remove(tick),
        wheel: (dx, dy) => pan.fling(clamp(-dx * 0.012, -2, 2), clamp(-dy * 0.012, -2, 2))
    });
};
