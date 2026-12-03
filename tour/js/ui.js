// Interface: abertura, legendas, botão de tour guiado e lista de salas.
import { ROOMS } from './data/plan.js';

export function createUI(root, handlers, canvas) {
  const doc = root.ownerDocument || document;
  const h = (tag, cls, text) => {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  const intro = h('div', 'intro');
  const card = h('div', 'intro-card');
  card.appendChild(h('div', 'intro-brand', 'Videira Kids'));
  card.appendChild(h('h1', '', 'Venha conhecer o espaço do seu filho'));
  card.appendChild(h('p', '', 'Passeie por dentro do Videira Kids, entre nas salas e veja onde as crianças são recebidas com carinho.'));
  card.appendChild(h('p', 'intro-hint', 'Arraste para olhar em volta. Toque nos círculos do chão para andar até lá.'));
  const enter = h('button', 'btn primary', 'Entrar e explorar');
  const guided = h('button', 'btn', 'Começar tour guiado');
  card.appendChild(enter);
  card.appendChild(guided);
  intro.appendChild(card);

  const top = h('div', 'topbar');
  const tourButton = h('button', 'btn small', 'Tour guiado');
  const roomsToggle = h('button', 'btn small', 'Salas');
  top.appendChild(tourButton);
  top.appendChild(roomsToggle);

  const menu = h('div', 'rooms-menu');
  menu.hidden = true;
  const roomButtons = [];
  const entries = [{ id: 'tenda', name: 'Check-in' }, { id: 'rampa-base', name: 'Rampa' }, { id: 'entrada', name: 'Entrada' }, ...ROOMS.map((r) => ({ id: r.id, name: r.name })), { id: 'fim', name: 'Fim do corredor' }];
  for (const e of entries) {
    const b = h('button', 'btn room', e.name);
    b.setAttribute('data-id', e.id);
    b.addEventListener('click', () => { menu.hidden = true; handlers.onGoTo(e.id); });
    menu.appendChild(b);
    roomButtons.push(b);
  }
  roomsToggle.addEventListener('click', () => { menu.hidden = !menu.hidden; });

  const caption = h('div', 'caption');
  caption.hidden = true;
  const captionTitle = h('div', 'caption-title');
  const captionText = h('div', 'caption-text');
  caption.appendChild(captionTitle);
  caption.appendChild(captionText);
  const photosBtn = h('button', 'btn small photos-btn', 'Ver fotos reais');
  photosBtn.hidden = true;
  caption.appendChild(photosBtn);
  let currentPhotos = null;

  const gallery = h('div', 'gallery');
  gallery.hidden = true;
  const galClose = h('button', 'btn small gal-close', 'Fechar');
  const galStrip = h('div', 'gal-strip');
  gallery.appendChild(galClose);
  gallery.appendChild(galStrip);
  const closeGallery = () => { gallery.hidden = true; galStrip.textContent = ''; };
  galClose.addEventListener('click', closeGallery);
  photosBtn.addEventListener('click', () => {
    if (!currentPhotos) return;
    galStrip.textContent = '';
    for (const p of currentPhotos) {
      const fig = h('figure', 'gal-item ' + (p.kind === 'w' ? 'wide' : 'tall'));
      const img = doc.createElement('img');
      img.src = p.src; img.alt = 'Foto real da sala'; img.loading = 'lazy'; img.decoding = 'async';
      fig.appendChild(img);
      galStrip.appendChild(fig);
    }
    gallery.hidden = false;
    galStrip.scrollLeft = 0;
  });

  const fatal = h('div', 'fatal');
  fatal.hidden = true;

  let tourActive = false;
  tourButton.addEventListener('click', () => { if (tourActive) handlers.onStopTour(); else handlers.onStartTour(); });
  enter.addEventListener('click', () => api.hideIntro());
  guided.addEventListener('click', () => { api.hideIntro(); handlers.onStartTour(); });

  [top, menu, caption, gallery, intro, fatal].forEach((el) => root.appendChild(el));

  const api = {
    elements: { photosBtn, gallery, intro, caption, captionTitle, captionText, tourButton, roomButtons, fatal },
    showIntro() { intro.hidden = false; },
    hideIntro() { intro.hidden = true; },
    setCaption(title, text) { captionTitle.textContent = title; captionText.textContent = text; caption.hidden = false; },
    clearCaption() { caption.hidden = true; photosBtn.hidden = true; currentPhotos = null; },
    setPhotos(list) { currentPhotos = list && list.length ? list : null; photosBtn.hidden = !currentPhotos; },
    setTourActive(active) { tourActive = active; tourButton.textContent = active ? 'Parar tour' : 'Tour guiado'; },
    showFatal(message) {
      fatal.textContent = message;
      fatal.hidden = false;
      if (canvas) canvas.hidden = true;
      intro.hidden = true;
    },
  };
  return api;
}
