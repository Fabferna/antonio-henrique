export const $ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T => {
    const el = root.querySelector<T>(selector);
    if (!el) throw new Error(`Elemento não encontrado: ${selector}`);
    return el;
};
export const $$ = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document): T[] =>
    Array.from(root.querySelectorAll<T>(selector));

export const wrap = (value: number, size: number) => ((value % size) + size) % size;
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
const compact = window.matchMedia('(max-width: 1024px)');
export const reduceMotion = () => reduced.matches;
export const finePointer = () => fine.matches;
/** Telas onde só uma camada fica aberta por vez */
export const compactScreen = () => compact.matches;

/** Toca o vídeo, carregando o arquivo só na primeira vez */
export const playVideo = (video: HTMLVideoElement) => {
    if (reduceMotion()) return;
    if (!video.src && video.dataset.src) video.src = video.dataset.src;
    if (video.paused) video.play().catch(() => {});
};

type DragOptions = {
    onMove: (dx: number, dy: number) => void;
    onStart?: () => void;
    /** Velocidade no momento de soltar, em px por ms */
    onRelease?: (vx: number, vy: number) => void;
};

/** Arrasto com mouse, caneta ou dedo. Um arrasto nunca vira clique. */
export const onDrag = (el: HTMLElement, { onMove, onStart, onRelease }: DragOptions) => {
    let id: number | null = null;
    let dragging = false;
    let x = 0, y = 0, vx = 0, vy = 0, last = 0;

    el.addEventListener('pointerdown', e => {
        if (e.button !== 0 || id !== null) return;
        id = e.pointerId; dragging = false;
        x = e.clientX; y = e.clientY; vx = vy = 0; last = e.timeStamp;
        onStart?.();
    });
    window.addEventListener('pointermove', e => {
        if (e.pointerId !== id) return;
        const dx = e.clientX - x, dy = e.clientY - y;
        if (!dragging) {
            if (Math.hypot(dx, dy) < 6) return;
            dragging = true;
            el.classList.add('is-dragging');
        }
        const dt = Math.max(1, e.timeStamp - last);
        vx = vx * 0.6 + (dx / dt) * 0.4;
        vy = vy * 0.6 + (dy / dt) * 0.4;
        x = e.clientX; y = e.clientY; last = e.timeStamp;
        onMove(dx, dy);
    });
    const end = (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        id = null;
        if (!dragging) return;
        el.classList.remove('is-dragging');
        if (e.timeStamp - last < 90 && !reduceMotion()) onRelease?.(vx, vy);
        // O clique chega logo depois do pointerup; se não chegar, a trava expira sozinha
        const block = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); };
        el.addEventListener('click', block, { capture: true, once: true });
        setTimeout(() => el.removeEventListener('click', block, { capture: true }), 50);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    el.addEventListener('dragstart', e => e.preventDefault());
};
