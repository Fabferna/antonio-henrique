import { finePointer, reduceMotion } from './util.ts';

/**
 * Direção da deriva das camadas infinitas.
 * Com mouse: posição do cursor em relação ao centro, de -1 a 1, com zona morta no meio.
 * No toque: uma deriva lenta e constante, que o dedo pode empurrar.
 */
const pointer = { x: 0, y: 0 };
window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

const DEAD_ZONE = 0.14;
const axis = (v: number) => Math.abs(v) < DEAD_ZONE ? 0 : (v - Math.sign(v) * DEAD_ZONE) / (1 - DEAD_ZONE);

export class Pan {
    x = 0;
    y = 0;
    private vx = 0;
    private vy = 0;
    /** Impulso de arrasto ou rolagem, que se dissipa */
    private ix = 0;
    private iy = 0;
    private held = false;
    private angle = Math.random() * Math.PI * 2;
    /** Reduz a deriva, por exemplo com o cursor sobre uma peça clicável */
    slow = false;

    constructor(private speed: number, private direction: 1 | -1) {}

    push(dx: number, dy: number) { this.x += dx; this.y += dy; this.ix = this.iy = 0; }
    fling(vx: number, vy: number) { this.ix = vx; this.iy = vy; }
    hold(on: boolean) { this.held = on; if (on) this.ix = this.iy = 0; }

    step(dt: number) {
        let tx = 0, ty = 0;
        if (!this.held && !reduceMotion()) {
            const target = finePointer()
                ? { x: axis(pointer.x), y: axis(pointer.y) }
                : { x: Math.cos(this.angle) * 0.18, y: Math.sin(this.angle) * 0.18 };
            const k = this.speed * this.direction * (this.slow ? 0.12 : 1);
            tx = target.x * k; ty = target.y * k;
        }
        const ease = 1 - Math.exp(-dt / 180);
        this.vx += (tx - this.vx) * ease;
        this.vy += (ty - this.vy) * ease;
        const decay = Math.exp(-dt / 320);
        this.ix *= decay; this.iy *= decay;
        this.x += (this.vx + this.ix) * dt;
        this.y += (this.vy + this.iy) * dt;
    }
}
