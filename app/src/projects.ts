import gsap from 'gsap';
import { series } from './data.ts';
import { registerLayer } from './layers.ts';
import { openLightbox } from './lightbox.ts';
import { $$, clamp, reduceMotion } from './util.ts';

/** Passar o mouse (ou o dedo) de um lado ao outro da foto folheia as imagens da série. */
export const initProjects = () => {
    const cards = $$('[data-series]');
    cards.forEach(card => {
        const images = $$('.project__image img', card);
        const ticks = $$('.project__ticks i', card);
        const area = card.querySelector<HTMLElement>('.project__image');
        let index = 0;
        const show = (n: number) => {
            if (n === index) return;
            [images, ticks].forEach(list => { list[index]?.classList.remove('is-on'); list[n]?.classList.add('is-on'); });
            index = n;
        };
        if (area && images.length > 1) {
            area.addEventListener('pointermove', e => {
                const box = area.getBoundingClientRect();
                show(clamp(Math.floor(((e.clientX - box.left) / box.width) * images.length), 0, images.length - 1));
            });
        }
        card.addEventListener('click', () => openLightbox(series[Number(card.dataset.series)].images, index, card));
    });

    registerLayer('projetos', {
        open: el => {
            el.scrollTop = 0;
            if (reduceMotion()) return;
            gsap.fromTo(cards, { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.045, overwrite: true, clearProps: 'transform,opacity' });
        }
    });
};
