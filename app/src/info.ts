import gsap from 'gsap';
import { registerLayer } from './layers.ts';
import { $$, reduceMotion } from './util.ts';

export const initInfo = () => registerLayer('info', {
    open: el => {
        el.scrollTop = 0;
        if (reduceMotion()) return;
        gsap.fromTo($$('.info__card', el), { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.05, overwrite: true, clearProps: 'transform,opacity' });
    }
});
