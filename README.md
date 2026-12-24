# Antônio Henrique — Portfólio

> Diretor de arte, designer e videomaker em São Paulo. Cartazes, branding, motion, fotografia e música (Pizzadelic).

🔗 **[Ver online](https://fabferna.github.io/antonio-henrique/)**

---

## v4.0: uma tela, várias camadas

O site não rola para baixo. Tudo acontece em uma tela: o nome no centro e, em volta, etiquetas que abrem camadas umas sobre as outras. A mecânica foi inspirada em [burbia.studio](https://burbia.studio/); código, tipografia, cores e imagens são próprios.

| Etiqueta | O que abre |
|---|---|
| **Início** | Nome e cartazes em retícula de meio-tom, vistos por uma lente que segue o cursor (WebGL) |
| **Showreel** | Janela de prévia no canto, que cresce até a tela inteira e carrega os filmes do Vimeo |
| **Mural** | Colagem infinita com todos os trabalhos. Desliza conforme a posição do cursor, com profundidade |
| **Cartazes** | Fita em loop com inércia. É transparente e flutua sobre a camada de baixo |
| **Marcas** | Parede infinita de fotos, que anda no sentido contrário ao do mural |
| **Projetos** | Cartões que folheiam as imagens quando o mouse passa de um lado ao outro |
| **Música** | Janela arrastável com o player do Spotify |
| **Informações** | Coluna com biografia, contato, serviços e ferramentas |

- No desktop as camadas se empilham. Até 1024px só uma fica aberta por vez.
- `Esc` fecha a camada do topo. Cada camada tem endereço próprio (`#cartazes`, `#marcas`…) e as âncoras antigas continuam valendo.
- Com `prefers-reduced-motion`, nada se move sozinho e os vídeos não tocam.
- Sem JavaScript, o conteúdo aparece empilhado em uma página comum.

---

## Rodando localmente

```bash
npm install
npm run watch     # recompila a cada mudança
npm run serve     # em outro terminal: http://localhost:4173
```

```bash
npm run build     # verifica os tipos e gera index.html + assets/
npx playwright install chromium   # primeira vez
npm test          # desktop + mobile, com axe-core
```

> **Edite em `app/`, nunca no `index.html` da raiz nem em `assets/`.** Esses arquivos são gerados pelo build e ficam no repositório porque o GitHub Pages publica a partir da raiz. Rode `npm run build` antes de cada commit.

## Incluir ou trocar um trabalho

Coloque a imagem em `src/img/opt/`, edite `app/src/data.ts` e rode `npm run build`.

## Estrutura

```
app/
  index.html        página base
  fonts/            Archivo variável (OFL)
  src/
    data.ts         todo o conteúdo: cartazes, marcas, projetos, filmes
    render.ts       gera o HTML durante o build
    layers.ts       abrir, fechar, empilhar, Esc, endereço e roda do mouse
    pan.ts          deriva das camadas infinitas
    ident.ts  reel.ts  mural.ts  strip.ts  wall.ts
    projects.ts  music.ts  info.ts  lightbox.ts
    styles.css
index.html, assets/ gerados pelo build
src/img/            imagens e vídeos
tests/              testes e servidor local
```

## Funções globais (mantidas)

```js
openMediaModal(src, title, type)   // type: 'image' | 'video'
openGallery(type, startIndex)      // 'social' | 'foto' | 'productDesign'
changeGalleryImage(dir) · closeModal()
openClientModal(key) · closeClientModal()   // 'yamaha' | 'egtc' | 'gilbarco' | 'ciee'
```

---

**Desenvolvimento:** Fabio Javarrotti · **Direção criativa e conteúdo:** Antônio Henrique
