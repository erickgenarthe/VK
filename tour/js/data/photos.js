// Fotos reais por sala (sem pessoas aparecendo). 'w' = panorama largo, 'p' = foto em pé.
const ph = (room, n, kind = 'p') => ({ src: `img/${room}-${n}.jpg`, kind });
export const PHOTOS = {
  culto: [1, 2, 3, 4].map((n) => ph('culto', n)),
  oficina: [ph('oficina', 1), ph('oficina', 2), ph('oficina', 3, 'w')],
  brincar: [ph('brincar', 1), ph('brincar', 2), ph('brincar', 3), ph('brincar', 4), ph('brincar', 5, 'w')],
  ninho: [1, 2, 3].map((n) => ph('ninho', n)),
  arca: [ph('arca', 1), ph('arca', 2), ph('arca', 3), ph('arca', 4, 'w')],
  banheiro: [ph('banheiro', 1), ph('banheiro', 2), ph('banheiro', 3), ph('banheiro', 4), ph('banheiro', 5), ph('banheiro', 6, 'w')],
  farol: [1, 2, 3, 4].map((n) => ph('farol', n)),
  apoio: [1, 2].map((n) => ph('apoio', n)),
};
