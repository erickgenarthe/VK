// Dados da planta do Videira Kids. Medidas em metros, ESTIMADAS a partir do
// croqui "sem escala" — ajuste aqui depois de conferir no local.
// x: ao longo do corredor (0 = porta de entrada). z: esquerda de quem entra = negativo.

export const PALETTE = {
  culto: '#2e9e4f',
  ninho: '#d9363e',
  oficina: '#f28c28',
  brincar: '#8e3aa8',
  arca: '#2f5fd0',
  neutro: '#9aa0a6',
  porta: '#5b6168',
  piso: '#ecebe6',
  parede: '#eeede8',
  azul: '#1fa2d8',
  verde: '#2fb36a',
  roxo: '#9b3fa6',
  laranja: '#f0813a',
  amarelo: '#f5b82e',
  rosa: '#e24a8d',
};

export const WALL_HEIGHT = 2.8;
export const BUILDING_FLOOR_Y = 0.6; // piso do prédio fica no topo da rampa

export const CORRIDOR = { x0: 0, x1: 26, z0: -1, z1: 1 };

const room = (id, name, side, x0, x1, color, age, caption, known = true, doorX = (x0 + x1) / 2) => ({
  id,
  name,
  side,
  bounds: side === 'left' ? { x0, x1, z0: -5, z1: -1 } : { x0, x1, z0: 1, z1: 5 },
  door: { x: doorX, width: 1 },
  color,
  age,
  caption,
  known,
});

export const ROOMS = [
  room('culto', 'Estação Culto', 'left', 0, 8.4, PALETTE.culto, null,
    'Aqui as crianças louvam, adoram e ouvem a Palavra de Deus. Também aprendem sobre generosidade, num momento pensado para a idade delas.',
    true, 7.6), // porta no final da sala, na ponta oposta ao palco
  room('ninho', 'Ninho', 'left', 8.4, 14, PALETTE.ninho, '0 a 1 ano',
    'É a sala dos bebês. Fazemos dinâmicas de interação com foco sensorial, e a equipe fala, ora e apresenta a Palavra de Jesus para eles desde bem novinhos.',
    true, 9.1), // porta no canto, ao lado da porta do Culto
  room('banheiro', 'Banheiro', 'left', 14, 17.2, '#1f5fbf', null,
    'Um corredorzinho leva às cabines, todas pensadas para crianças, com vaso sanitário e papel higiênico, e a uma bancada com pias e espelho.'),
  room('farol', 'Farol', 'left', 17.2, 20, '#d9482b', null,
    'Sala de acolhimento para crianças com necessidades especiais, quando precisarem. Elas participam de todas as salas e, se for preciso, são levadas com carinho ao Farol.'),
  room('oficina', 'Estação Oficina', 'right', 0, 5.7, PALETTE.oficina, null,
    'É a sala criativa: as crianças fazem atividades baseadas na Palavra que foi pregada, ou que será pregada, na Estação Culto.'),
  room('brincar', 'Estação Brincar', 'right', 5.7, 11.4, PALETTE.brincar, null,
    'Antes da brincadeira, a turma faz uma conversa em rodinha e uma dinâmica sobre a Palavra. Depois, é hora de brincar e fazer amigos.'),
  room('arca', 'Arca', 'right', 11.4, 17.2, PALETTE.arca, '2 a 3 anos',
    'Um mini culto para crianças de 2 a 3 anos, com louvor, história e a Palavra no ritmo dos pequenos.'),
  room('apoio', 'Sala de apoio', 'right', 17.2, 20, PALETTE.neutro, null,
    'Sala dos voluntários: é onde ficam todo o material do Videira Kids e as coisas da equipe que cuida das crianças.'),
];

export const OUTDOOR = {
  ground: { x0: -34, x1: -0.3, z0: -16, z1: 14 },
  // A rampa corre rente à fachada (parede em x=0, à direita de quem sobe) e sobe em direção a +z,
  // até o patamar diante da porta de entrada. Só tem corrimão do lado aberto (x = ramp.x0).
  ramp: { x0: -2.0, x1: -0.1, z0: -9, z1: -1.2 },
  landing: { x0: -2.0, x1: 0, z0: -1.2, z1: 2.0 },
  tent: { x0: -17.5, x1: -6.5, z0: -13.5, z1: -5.5 },
  desk: { x: -16, z: -12.2 },
  trampoline: { x: -10, z: -9, r: 1.6 },
};

const wp = (id, x, z, kind, roomId = null, neighbors = [], pano = null) =>
  ({ id, x, z, kind, roomId, neighbors, pano });

// Pontos de parada em frente a cada porta, em ordem de x.
const doorStops = ROOMS.map((r) => ({ r, x: r.door.x })).sort((a, b) => a.x - b.x || a.r.id.localeCompare(b.r.id));

const chainIds = ['tenda', 'cama-elastica', 'desvio', 'rampa-base', 'rampa-topo', 'patamar', 'entrada',
  ...doorStops.map((d) => 'c-' + d.r.id), 'fim'];

const points = [
  wp('tenda', -19.5, -6.5, 'outdoor'),
  wp('cama-elastica', -13.4, -9, 'outdoor'),
  wp('desvio', -10, -11.3, 'outdoor'), // contorna a cama elástica
  wp('rampa-base', -1.1, -9.6, 'ramp'),
  wp('rampa-topo', -1.1, -1.6, 'ramp'),
  wp('patamar', -1.1, 0, 'ramp'),
  wp('entrada', 1, 0, 'corridor'),
  ...doorStops.map((d) => wp('c-' + d.r.id, d.x, 0, 'corridor')),
  wp('fim', 24, 0, 'corridor'),
];
// Ponto de parada dentro da sala: logo depois da porta, de frente para o fundo da sala.
// No Ninho o cercadinho atravessa a sala a 1,2 m da porta: a parada fica antes dele.
const ROOM_DEPTH = { ninho: 1.75 };
const roomPoints = ROOMS.map((r) => {
  const d = ROOM_DEPTH[r.id] ?? 2.5;
  return wp(r.id, r.door.x, r.side === 'left' ? -d : d, 'room', r.id, ['c-' + r.id]);
});

export const WAYPOINTS = [...points, ...roomPoints];
const byId = new Map(WAYPOINTS.map((w) => [w.id, w]));
const link = (a, b) => {
  if (!byId.get(a).neighbors.includes(b)) byId.get(a).neighbors.push(b);
  if (!byId.get(b).neighbors.includes(a)) byId.get(b).neighbors.push(a);
};
for (let i = 0; i < chainIds.length - 1; i++) link(chainIds[i], chainIds[i + 1]);
for (const r of ROOMS) link(r.id, 'c-' + r.id);
