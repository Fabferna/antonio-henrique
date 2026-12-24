import gsap from 'gsap';
import { layers, type LayerId } from './data.ts';
import { $, $$, compactScreen, reduceMotion } from './util.ts';

export type LayerModule = {
    /** Chamado quando a camada começa a aparecer */
    open?: (el: HTMLElement) => void;
    /** Chamado depois que a camada some */
    close?: () => void;
    /** Recebe a roda do mouse quando esta é a camada do topo */
    wheel?: (dx: number, dy: number) => void;
    /** Cobre a tela inteira e esconde o que está embaixo */
    opaque?: boolean;
};

type Entry = LayerModule & { id: LayerId; el: HTMLElement; trigger: HTMLElement; open_: boolean; z: number };

const entries = new Map<LayerId, Entry>();
let z = 0;

const stack = () => [...entries.values()].filter(e => e.open_).sort((a, b) => b.z - a.z);
const isId = (id: string): id is LayerId => id === 'info' || layers.some(l => l.id === id);

export const isOpen = (id: LayerId) => entries.get(id)?.open_ ?? false;

/** Há uma camada opaca por cima desta? */
export const isCovered = (id: LayerId) => {
    const own = entries.get(id);
    return !!own && stack().some(e => e.opaque && e.z > own.z);
};

const syncHash = () => {
    const top = stack()[0];
    history.replaceState(null, '', top ? `#${top.id}` : location.pathname + location.search);
};

const raise = (entry: Entry) => { entry.el.style.zIndex = String(++z); };

export const openLayer = (id: LayerId) => {
    const entry = entries.get(id);
    if (!entry) return;
    if (compactScreen()) stack().forEach(e => { if (e.id !== id) closeLayer(e.id); });
    raise(entry);
    entry.z = z;
    if (!entry.open_) {
        entry.open_ = true;
        entry.trigger.setAttribute('aria-expanded', 'true');
        entry.el.style.display = 'block';
        document.body.classList.add('has-layer', `has-${id}`);
        entry.open?.(entry.el);
        gsap.to(entry.el, { opacity: 1, duration: reduceMotion() ? 0.15 : 0.5, ease: 'power1.inOut', overwrite: true });
    }
    syncHash();
};

export const closeLayer = (id: LayerId) => {
    const entry = entries.get(id);
    if (!entry?.open_) return;
    entry.open_ = false;
    entry.trigger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove(`has-${id}`);
    document.body.classList.toggle('has-layer', stack().length > 0);
    if (entry.el.contains(document.activeElement)) entry.trigger.focus({ preventScroll: true });
    gsap.to(entry.el, {
        opacity: 0, duration: reduceMotion() ? 0.1 : 0.35, ease: 'power1.inOut', overwrite: true,
        onComplete: () => { entry.el.style.display = 'none'; entry.close?.(); }
    });
    syncHash();
};

/** Abre, fecha ou, se a camada estiver escondida por outra, traz para a frente */
export const toggleLayer = (id: LayerId) => {
    if (isOpen(id) && !isCovered(id)) closeLayer(id);
    else openLayer(id);
};

export const registerLayer = (id: LayerId, module: LayerModule = {}) => {
    entries.set(id, { ...module, id, el: $(`#${id}`), trigger: $(`[data-layer="${id}"]`), open_: false, z: 0 });
};

/** Âncoras do site antigo continuam funcionando */
const LEGACY: Record<string, LayerId> = {
    branding: 'marcas', motion: 'showreel', sobre: 'info', contato: 'info',
    'mais-trabalhos': 'projetos', 'social-media': 'projetos', fotografia: 'projetos'
};

const openFromHash = () => {
    const raw = location.hash.slice(1);
    const id = LEGACY[raw] ?? raw;
    if (isId(id) && !isOpen(id)) openLayer(id);
};

export const initLayers = () => {
    const nav = $('[data-nav]');
    const menu = $('[data-menu]');
    const setMenu = (open: boolean) => {
        nav.classList.toggle('is-open', open);
        menu.setAttribute('aria-expanded', String(open));
        menu.textContent = open ? 'Fechar' : 'Menu';
    };
    menu.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));

    $$('[data-layer]').forEach(trigger => {
        const id = trigger.dataset.layer as LayerId;
        trigger.addEventListener('click', e => { e.preventDefault(); toggleLayer(id); setMenu(false); });
        trigger.addEventListener('keydown', e => {
            if (e.key === ' ') { e.preventDefault(); trigger.click(); }
        });
    });
    $$('[data-close-layer]').forEach(b => b.addEventListener('click', () => closeLayer(b.dataset.closeLayer as LayerId)));

    window.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return;
        if (nav.classList.contains('is-open')) { setMenu(false); menu.focus(); return; }
        const top = stack()[0];
        if (top) closeLayer(top.id);
    });

    // Uma roda só para a tela toda: vai para a camada do topo que souber usá-la
    window.addEventListener('wheel', e => {
        if (e.ctrlKey || (e.target as Element).closest('dialog, .projects, .info, .reel, .music')) return;
        const unit = e.deltaMode === 1 ? 24 : 1;
        const target = stack().find(l => l.wheel);
        if (target) target.wheel?.(e.deltaX * unit, e.deltaY * unit);
        else if (!stack().length && Math.abs(e.deltaY) > 4) openLayer('mural');
    }, { passive: true });

    window.addEventListener('hashchange', openFromHash);
    openFromHash();
};
