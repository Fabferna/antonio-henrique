import { films } from './data.ts';
import { closeLayer, registerLayer } from './layers.ts';
import { $, $$, playVideo } from './util.ts';

/** Janela de vídeo no canto que cresce até a tela inteira. Só ao crescer o player do Vimeo é carregado. */
export const initReel = () => {
    const root = $('#showreel');
    const preview = $<HTMLVideoElement>('.reel__preview', root);
    const player = $('[data-player]', root);
    const expand = $('[data-expand]', root);
    const close = $('[data-reel-close]', root);
    const buttons = $$('[data-film]', root);
    const outside = () => $$('.topbar, .clock, .ident, .layer').filter(el => el !== root);

    const load = (id: string) => {
        const film = films.find(f => f.id === id) ?? films[0];
        const frame = document.createElement('iframe');
        frame.src = `https://player.vimeo.com/video/${film.id}?autoplay=1&title=0&byline=0&portrait=0&color=F4E600&dnt=1`;
        frame.title = `${film.title}, ${film.meta}`;
        frame.allow = 'autoplay; fullscreen; picture-in-picture';
        player.replaceChildren(frame);
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.film === film.id)));
    };

    const setFull = (full: boolean) => {
        document.body.classList.toggle('is-reel-full', full);
        expand.hidden = full;
        close.hidden = !full;
        outside().forEach(el => { el.inert = full; });
        if (full) { load(films[0].id); preview.pause(); close.focus(); }
        else { player.replaceChildren(); playVideo(preview); }
    };

    expand.addEventListener('click', () => setFull(true));
    close.addEventListener('click', () => { setFull(false); expand.focus(); });
    buttons.forEach(b => b.addEventListener('click', () => load(b.dataset.film ?? '')));
    root.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        if (expand.hidden) { setFull(false); expand.focus(); } else closeLayer('showreel');
    });

    registerLayer('showreel', {
        open: () => playVideo(preview),
        close: () => preview.pause()
    });
};
