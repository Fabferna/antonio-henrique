/** Todo o conteúdo do site. Para incluir um trabalho novo, edite só este arquivo e rode `npm run build`. */

export type Media = {
    title: string;
    meta: string;
    alt: string;
    kind: 'image' | 'video';
    /** Arquivo aberto no visualizador */
    full: string;
    /** Imagem leve usada nas camadas (nos vídeos, o quadro de pôster) */
    thumb: string;
    /** largura / altura da miniatura */
    ratio: number;
};

export type Brand = { name: string; field: string; alt: string; cover: string; images: Media[] };
export type Series = { id: string; title: string; meta: string; text: string; images: Media[] };
export type Film = { id: string; title: string; meta: string };

const OPT = 'src/img/opt/';
const A4 = 480 / 679;

const poster = (file: string, title: string, alt: string, ratio = A4, size = 1600): Media => ({
    title, alt, ratio, meta: 'Cartaz', kind: 'image', full: `${OPT}${file}-${size}.webp`, thumb: `${OPT}${file}-480.webp`
});
const motion = (file: string, title: string, ratio = 0.8): Media => ({
    title, ratio, meta: 'Motion', alt: `Motion poster ${title}`, kind: 'video', full: `src/img/${file}.mp4`, thumb: `${OPT}${file}-poster.webp`
});
const wide = (full: string, thumb: string, title: string, meta: string, alt: string, ratio = 16 / 9): Media => ({
    title, meta, alt, ratio, kind: 'image', full: `${OPT}${full}.webp`, thumb: `${OPT}${thumb}.webp`
});

export const posters: Media[] = [
    motion('augustinho-dance-3', 'Augustinho Dance'),
    poster('artorias-poster-4', 'Dark Souls — Artorias', 'Cartaz Dark Souls com o cavaleiro Artorias em preto e branco'),
    poster('auto-da-compadecida-poster-2', 'O Auto da Compadecida', 'Cartaz O Auto da Compadecida com cenas do filme e títulos em japonês'),
    motion('chainsawman-poster-1', 'Chainsaw Man'),
    poster('coraline', 'Coraline', 'Cartaz Coraline com a casa rosa e a personagem em fundo claro'),
    motion('dandadan-motion-poster-1', 'Dandadan'),
    poster('dark-souls-motion-poster-4', 'Dark Souls', 'Cartaz Dark Souls com grade de cenas do jogo em preto'),
    poster('drink-poster', 'Drink', 'Cartaz tipográfico Drink com copo de whisky em preto e branco'),
    poster('elden-ring-samurai-poster-1', 'Elden Ring — Samurai I', 'Cartaz Elden Ring com silhueta de samurai diante de um sol laranja'),
    poster('elden-ring-samurai-poster-2', 'Elden Ring — Samurai II', 'Cartaz Elden Ring com ilustração do samurai em traço branco sobre preto'),
    poster('elden-ring-samurai-poster-3', 'Elden Ring — Samurai III', 'Cartaz Elden Ring com paisagens em alto contraste e lua crescente'),
    poster('fez-poster-1', 'Fez', 'Cartaz Fez com torre em pixel art flutuando sobre nuvens'),
    poster('fifa-98', 'World Cup 98', 'Cartaz World Cup 98 com colagem de fotos da Copa e textos em japonês', 0.8, 960),
    motion('jujutsu-kaisen-motion-poster-3', 'Jujutsu Kaisen'),
    motion('motion-poster', 'Abstract Motion', 480 / 446),
    motion('os-normais-motion-poster', 'Os Normais'),
    poster('ozzy', 'Ozzy', 'Cartaz Ozzy com retrato em preto e branco e chifres', 480 / 853, 960),
    poster('poster-ramen-3', 'Ramen', 'Cartaz tipográfico Ramen com tigela de lámen em preto e branco'),
    motion('project-datena-chair-2', 'Datena Chair'),
    poster('projetc-teoe-poster-3', 'The End of Evangelion', 'Cartaz The End of Evangelion com faixas de cenas do anime'),
    poster('skate-poster-3', 'Skate', 'Cartaz tipográfico Skate com skate em perspectiva', 0.8, 960),
    poster('artorias-poster-3', 'Dark Souls — Artorias II', 'Cartaz Dark Souls com Artorias e tipografia japonesa')
];

const brand = (n: number, name: string, field: string, alt: string): Brand => ({
    name, field, alt, cover: `${OPT}thumbnail--tumbnail-${n}-800.webp`,
    images: [wide(`branding--branding-${n}-full`, `branding--branding-${n}-720`, name, field, alt)]
});

const clientImages = (key: string, name: string, services: string, count: number): Media[] =>
    Array.from({ length: count }, (_, i) =>
        wide(`client-${key}-${i + 1}`, `client-${key}-${i + 1}-720`, name, services, `${name}: trabalho ${i + 1}`));

const client = (key: string, name: string, services: string, count: number): Brand => ({
    name, field: 'Cliente', alt: `Marca ${name}`, cover: `${OPT}trabalhei--destaque-${key}-800.webp`,
    images: clientImages(key, name, services, count)
});

export const clients = {
    yamaha: client('yamaha', 'Yamaha', 'Identidade visual, social media, gestão de conteúdo e campanha digital', 1),
    egtc: client('egtc', 'EGTC Engetec Infra', 'Branding, design gráfico e material institucional', 1),
    gilbarco: client('gilbarco', 'Gilbarco Veeder-Root', 'Design gráfico, social media e campanha visual', 2),
    ciee: client('ciee', 'CIEE RS', 'Identidade visual, motion graphics e redes sociais', 2)
};

export const brands: Brand[] = [
    brand(6, 'Guarda', 'Design de produto', 'Marca Guarda: montanha sobre sol listrado em degradê'),
    clients.yamaha,
    brand(2, 'DSK Arquitetura', 'Arquitetura', 'Símbolo DSK Arquitetura: arcos concêntricos em linhas finas'),
    brand(3, 'Erica Loredo', 'Nutrição', 'Monograma Erica Loredo aplicado em tela de notebook'),
    clients.gilbarco,
    brand(4, 'Lara França', 'Endocrinologia', 'Símbolo Lara França em linha contínua sobre cartão'),
    clients.egtc,
    brand(5, 'Maria de Lourdes', 'Advocacia', 'Monograma ML de Maria de Lourdes em fachada com folhagem'),
    brand(1, 'Altus Executive', 'Automóveis', 'Símbolo Altus Executive em branco sobre carro escuro'),
    clients.ciee
];

const numbered = (prefix: string, suffix: string, ids: number[], title: string, meta: string): Media[] =>
    ids.map((n, i) => wide(`${prefix}${n}${suffix}`, `${prefix}${n}-720`, title, meta, `${title}, imagem ${i + 1} de ${ids.length}`));

const ebook = (n: number, title: string, author: string): Media[] =>
    [wide(`thumbnail--ebook-${n}-full`, `thumbnail--ebook-${n}-800`, title, author, `Capa do e-book ${title}`, 4 / 3)];

export const series: Series[] = [
    { id: 'social', title: 'Social media', meta: '5 peças', text: 'Gestão de conteúdo e direção visual de feeds.', images: numbered('social-midia--', '-full', [7, 8, 9, 10, 11], 'Social media', 'Conteúdo') },
    { id: 'foto', title: 'Olhar urbano', meta: '3 fotos', text: 'Retrato e rua em preto e branco.', images: numbered('fotografia--', '-full', [12, 13, 14], 'Olhar urbano', 'Fotografia') },
    { id: 'productDesign', title: 'Product Design', meta: '3 telas', text: 'Design de produto e interfaces.', images: numbered('pd-', '', [20, 21, 22], 'Product Design', 'Produto') },
    { id: 'gilbarco', title: 'Gilbarco Veeder-Root', meta: 'Cliente', text: 'Design gráfico, social media e campanha visual.', images: clients.gilbarco.images },
    { id: 'ciee', title: 'CIEE RS', meta: 'Cliente', text: 'Identidade visual, motion graphics e redes sociais.', images: clients.ciee.images },
    { id: 'yamaha', title: 'Yamaha', meta: 'Cliente', text: 'Identidade visual, social media, gestão de conteúdo e campanha digital.', images: clients.yamaha.images },
    { id: 'egtc', title: 'EGTC Engetec Infra', meta: 'Cliente', text: 'Branding, design gráfico e material institucional.', images: clients.egtc.images },
    { id: 'ebook1', title: 'Regime de bens sem juridiquês', meta: 'E-book', text: 'Editorial para Maria de Lourdes Moraes.', images: ebook(1, 'Regime de bens sem juridiquês', 'Maria de Lourdes Moraes') },
    { id: 'ebook2', title: 'A nova era da conservação alimentar', meta: 'E-book', text: 'Editorial para a Luxor Food.', images: ebook(2, 'A nova era da conservação alimentar no Brasil', 'Luxor Food') }
];

export const films: Film[] = [
    { id: '1187397152', title: 'Showreel', meta: '2025' },
    { id: '1197567323', title: 'Nintendo 64 Logo on Blender', meta: '3D · Blender' },
    { id: '1146185264', title: 'Video portfolio', meta: 'Edição · 2024' },
    { id: '452013643', title: 'Sumahaze', meta: 'Videoclipe · 2017' },
    { id: '1084351301', title: 'Orchestral soundtrack', meta: 'Trilha · motion' },
    { id: '452016836', title: 'Evento VM INK', meta: 'Aftermovie · 2018' }
];

export const layers = [
    { id: 'showreel', label: 'Showreel' },
    { id: 'mural', label: 'Mural' },
    { id: 'cartazes', label: 'Cartazes' },
    { id: 'marcas', label: 'Marcas' },
    { id: 'projetos', label: 'Projetos' },
    { id: 'musica', label: 'Música' }
] as const;

export type LayerId = (typeof layers)[number]['id'] | 'info';
