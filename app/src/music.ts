import gsap from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { registerLayer } from './layers.ts';
import { $, reduceMotion } from './util.ts';

/** Janela flutuante, que dá para arrastar pela barra. O Spotify só carrega quando ela abre. */
export const initMusic = () => {
    gsap.registerPlugin(Draggable);
    const root = $('#musica');
    const slot = $('[data-spotify]', root);
    Draggable.create(root, { type: 'x,y', trigger: $('[data-music-handle]', root), bounds: document.body, zIndexBoost: false, dragClickables: false });

    registerLayer('musica', {
        open: () => {
            if (!slot.firstElementChild) {
                const frame = document.createElement('iframe');
                frame.src = slot.dataset.spotify ?? '';
                frame.title = 'Pizzadelic no Spotify';
                frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
                slot.append(frame);
            }
            if (!reduceMotion()) gsap.fromTo(root, { scale: 0.94 }, { scale: 1, duration: 0.5, ease: 'expo.out' });
        }
    });
};
