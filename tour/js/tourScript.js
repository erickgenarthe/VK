// Roteiro do tour guiado: ordem das paradas e legendas.
import { ROOMS } from './data/plan.js';
import { findPath } from './nav.js';

const room = (id) => ROOMS.find((r) => r.id === id);
const roomStop = (id, yaw) => ({ waypointId: id, title: room(id).name, text: room(id).caption, yaw });

// yaw: 0 olha para +x (para dentro do prédio); +π/2 olha para +z (direita); −π/2 para −z (esquerda).
export const TOUR_STOPS = [
  { waypointId: 'tenda', title: 'Check-in', text: 'Tudo começa aqui, na tenda de check-in: a equipe recebe você e seu filho com carinho e cuida da identificação das crianças.', yaw: -1.1 },
  { waypointId: 'cama-elastica', title: 'Cama elástica', text: 'Do lado de fora, a cama elástica com rede de proteção faz a alegria da criançada.', yaw: 0 },
  { waypointId: 'rampa-base', title: 'Rampa de acesso', text: 'A rampa sobe rente à parede até a porta do Kids, com corrimão do lado aberto e acesso fácil para carrinhos e cadeiras de rodas.', yaw: Math.PI / 2 },
  { waypointId: 'entrada', title: 'Entrada', text: 'Pela porta de vidro você entra no corredor do Videira Kids, cheio de cor e com a frase "viver, amar, servir e se divertir".', yaw: 0 },
  roomStop('culto', Math.PI), // de frente para o palco e o telão
  roomStop('ninho', -Math.PI / 2),
  roomStop('banheiro', -Math.PI / 2),
  roomStop('farol', -Math.PI / 2),
  roomStop('oficina', Math.PI / 2),
  roomStop('brincar', Math.PI / 2),
  roomStop('arca', Math.PI / 2),
  roomStop('apoio', Math.PI / 2),
  { waypointId: 'fim', title: 'Fim do corredor', text: 'O corredor segue até o bebedouro e a sala de materiais, e daí para o restante da igreja.', yaw: 0 },
];

export function tourPath() {
  const out = [];
  for (let i = 0; i < TOUR_STOPS.length - 1; i++) {
    const seg = findPath(TOUR_STOPS[i].waypointId, TOUR_STOPS[i + 1].waypointId);
    out.push(...(i === 0 ? seg : seg.slice(1)));
  }
  return out;
}
