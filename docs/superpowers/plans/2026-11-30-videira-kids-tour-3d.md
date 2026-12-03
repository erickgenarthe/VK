# Tour 3D do Videira Kids — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um site estático, aberto por link, onde a pessoa anda pelo Videira Kids em 3D (área externa → rampa → entrada → salas), com tour guiado e suporte a fotos 360° opcionais por sala.

**Architecture:** Página única em `tour/` com módulos ES. A lógica pura (planta, navegação, roteiro do tour) fica em módulos sem dependência de DOM/WebGL e é testada com `node --test`. A camada de cena (Three.js) lê os dados da planta e constrói a geometria; controles e interface ficam separados. Sem etapa de build.

**Tech Stack:** HTML + JavaScript ES modules, Three.js 0.160.0 (via import map do jsDelivr no navegador; `three` como devDependency só para testes em Node), `node:test`, Playwright (já instalado no ambiente) para capturas e teste em celular emulado, Netlify (site estático separado, como `treino/`).

**Spec:** `docs/superpowers/specs/2026-11-30-videira-kids-tour-3d-design.md`

## Global Constraints

- Abre só com um link; nada para instalar.
- Mobile-first: precisa funcionar no navegador interno do Instagram (Android e iOS) e no computador.
- Todos os textos para o usuário em português do Brasil.
- Sem rosto de criança reconhecível, nem de voluntário: salas modeladas vazias; fotos 360° futuras só borradas/sem pessoas.
- Sem cadastro, login, agendamento nem check-in.
- Sem etapa de build; arquivos estáticos publicáveis no Netlify.
- Sistema de coordenadas: metros; `x` ao longo do corredor (0 = porta de entrada, cresce para dentro), `z` atravessa (esquerda de quem entra = `z` negativo, direita = `z` positivo), `y` para cima.
- Ordem do percurso do tour guiado: externo (tenda de check-in, cama elástica) → rampa → entrada → corredor → salas do lado esquerdo (Estação Culto, Ninho, banheiro, Farol) → salas do lado direito (Oficina, Brincar, Arca, sala de apoio).
- Cores por sala (das placas): Culto verde, Ninho vermelho, Oficina laranja, Brincar roxo, Arca azul. Portas cinza-chumbo, piso claro.
- Dimensões da planta são **estimativas** a partir do croqui "sem escala"; ficam todas em `tour/js/data/plan.js` para ajuste no local.
- Peso: tour completo carrega em poucos segundos em 4G; JS próprio + assets (sem contar Three.js) ≤ 1,5 MB.

## Review Focus

1. Navegador sem WebGL (alguns navegadores internos de apps): mostrar mensagem amigável com saída (por exemplo, "abra no navegador"), nunca tela em branco.
2. Girar o celular ou redimensionar a janela durante o passeio: câmera e interface se ajustam sem perder a posição.
3. Toque ou clique em parede, fora do prédio ou em lugar inalcançável: ignorado; a pessoa nunca atravessa parede nem fica presa em canto.
4. Salas ainda sem vídeo de referência (Farol, banheiro, sala de apoio): aparecem com modelo genérico e legenda neutra, sem quebrar o tour.
5. Foto 360° configurada mas com arquivo ausente ou que falha ao carregar: volta ao 3D estilizado sem erro visível.

---

## Estrutura de arquivos

```
tour/
  index.html                 página, import map, meta tags de compartilhamento
  netlify.toml               publica tour/ como site próprio
  package.json               "type":"module", script test, devDependency three
  css/style.css              layout mobile-first da interface
  js/data/plan.js            dados da planta (salas, corredor, waypoints, cores)
  js/nav.js                  lógica pura: caminhável, colisão, caminho entre waypoints
  js/tourScript.js           lógica pura: roteiro e legendas do tour guiado
  js/scene/materials.js      paleta e materiais compartilhados
  js/scene/building.js       corredor, paredes com vãos de porta, piso, teto, luzes
  js/scene/rooms.js          decoração de cada sala a partir de plan.js
  js/scene/exterior.js       chão externo, tenda, balcão, cama elástica, rampa, portão
  js/scene/pano.js           esfera 360° opcional por waypoint, com fallback
  js/controls.js             olhar, andar (teclado, joystick), toque para ir
  js/ui.js                   tela de abertura, legendas, botão de tour, mini-mapa
  js/main.js                 monta tudo; detecção de WebGL e erros
  test/*.test.js             testes de node:test
```

---

### Task 1: Esqueleto e dados da planta

**Files:**
- Create: `tour/package.json`, `tour/js/data/plan.js`, `tour/test/plan.test.js`

**Interfaces:**
- Produces (`plan.js`):
  - `type Rect = { x0: number, x1: number, z0: number, z1: number }`
  - `type Room = { id: string, name: string, side: 'left'|'right', bounds: Rect, door: { x: number, width: number }, color: string, age: string|null, caption: string, known: boolean }`
  - `type Waypoint = { id: string, x: number, z: number, kind: 'outdoor'|'ramp'|'corridor'|'room', roomId: string|null, neighbors: string[], pano: string|null }`
  - `export const CORRIDOR: Rect`, `ROOMS: Room[]`, `WAYPOINTS: Waypoint[]`, `PALETTE: Record<string,string>`, `OUTDOOR: { ground: Rect, ramp: Rect, tent: Rect, trampoline: { x:number, z:number, r:number } }`

- [ ] **Step 1: Escrever os testes de `tour/test/plan.test.js`** (nomes e asserções):
  - `rooms ids são os oito do croqui`: ids exatamente `culto, ninho, banheiro, farol, oficina, brincar, arca, apoio`.
  - `salas do lado esquerdo ficam com z < CORRIDOR.z0 e as do direito com z > CORRIDOR.z1`.
  - `nenhuma sala se sobrepõe a outra nem ao corredor` (interseção de retângulos com área > 0 falha).
  - `toda porta cai dentro da extensão x da sua sala e dentro do corredor`.
  - `todo waypoint referencia vizinhos que existem e a relação é simétrica`.
  - `toda sala tem um waypoint com roomId igual ao seu id`.
  - `salas com known=false são exatamente banheiro, farol e apoio`.
- [ ] **Step 2: Rodar `cd tour && npm test` e ver os testes falharem** (módulo não existe).
- [ ] **Step 3: Criar `package.json`** (`"type":"module"`, `"scripts":{"test":"node --test test/"}`, devDependency `three@0.160.0`) e rodar `npm install`.
- [ ] **Step 4: Implementar `plan.js`.** Valores iniciais (estimativas do croqui, 20 m de comprimento): corredor `x 0→20`, `z -1→1`; salas esquerdas com `z -5→-1` e direitas `z 1→5`; larguras em x: Culto 0→8,4; Ninho 8,4→14; banheiro 14→17,2; Farol 17,2→20 (esquerda); Oficina 0→5,7; Brincar 5,7→11,4; Arca 11,4→17,2; apoio 17,2→20 (direita). Portas de 1 m centradas nos pontos de passagem do croqui. Cores: as de "Global Constraints"; banheiro/farol/apoio com cor neutra. Legendas curtas em português (uma frase por sala: para que serve e quem fica ali; Ninho "0 a 1 ano", Arca "2 a 3 anos"; legendas de salas `known=false` neutras). Waypoints: um por sala (no centro, `kind:'room'`), um no corredor em frente a cada porta, mais `entrada`, e os externos `tenda`, `cama-elastica`, `rampa-base`, `rampa-topo` (valores em `OUTDOOR`).
- [ ] **Step 5: Rodar `npm test` e ver tudo passar.**
- [ ] **Step 6: Commit** `feat(tour): dados da planta do Videira Kids`.

---

### Task 2: Navegação pura (caminhável, colisão, caminhos)

**Files:**
- Create: `tour/js/nav.js`, `tour/test/nav.test.js`

**Interfaces:**
- Consumes: `CORRIDOR`, `ROOMS`, `WAYPOINTS`, `OUTDOOR` de `plan.js`.
- Produces:
  - `type Vec2 = { x: number, z: number }`
  - `export function isWalkable(p: Vec2): boolean` — dentro do corredor, de uma sala, do vão de porta que liga as duas, do chão externo ou da rampa.
  - `export function moveWithCollision(from: Vec2, delta: Vec2): Vec2` — tenta mover; se bloqueado, desliza por um eixo; nunca retorna ponto não caminhável.
  - `export function groundHeight(p: Vec2): number` — 0 no plano; sobe linearmente na rampa até a altura do portão.
  - `export function findPath(fromId: string, toId: string): string[]` — menor caminho entre waypoints (ids, inclusive extremidades); `[]` se inexistente.
  - `export function nearestWaypoint(p: Vec2): string`

- [ ] **Step 1: Escrever testes em `nav.test.js`:**
  - `ponto no meio do corredor é caminhável; ponto dentro da parede entre sala e corredor (fora do vão) não`.
  - `passa pelo vão da porta de cada sala` (para todas as salas).
  - `moveWithCollision não atravessa parede: andar contra ela mantém x ou z e termina caminhável`.
  - `moveWithCollision num canto não prende: um passo seguinte para longe do canto move`.
  - `groundHeight é 0 fora da rampa e cresce monotonicamente de rampa-base a rampa-topo`.
  - `findPath('tenda','arca')` passa por `rampa-base`, `rampa-topo`, `entrada` e termina em `arca`; `findPath` de um id inexistente retorna `[]`.
  - `nearestWaypoint` de um ponto dentro da Arca devolve o waypoint da Arca.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `nav.js`** com os exatos nomes acima (retângulos com raio do jogador de 0,25 m para colisão; BFS no grafo de `WAYPOINTS`).
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(tour): navegação com colisão e caminhos`.

---

### Task 3: Roteiro do tour guiado

**Files:**
- Create: `tour/js/tourScript.js`, `tour/test/tourScript.test.js`

**Interfaces:**
- Consumes: `ROOMS`, `WAYPOINTS` de `plan.js`; `findPath` de `nav.js`.
- Produces:
  - `type TourStop = { waypointId: string, title: string, text: string, yaw: number }` (`yaw` em radianos, direção do olhar ao chegar)
  - `export const TOUR_STOPS: TourStop[]`
  - `export function tourPath(): string[]` — sequência completa de waypoints a percorrer, unindo os caminhos entre paradas consecutivas sem repetir o waypoint de junção.

- [ ] **Step 1: Escrever testes:**
  - `paradas na ordem exata`: `tenda, cama-elastica, rampa-base, entrada, culto, ninho, banheiro, farol, oficina, brincar, arca, apoio` (títulos de sala = `name` da sala).
  - `todo waypointId das paradas existe e toda parada tem title e text não vazios`.
  - `tourPath começa em tenda, termina em apoio e todo par consecutivo são vizinhos`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `tourScript.js`.** Textos curtos e acolhedores em português para cada parada (usar `caption` das salas; para tenda: check-in dos pais; cama elástica; rampa: acessível).
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(tour): roteiro do tour guiado`.

---

### Task 4: Cena — prédio (corredor e salas vazias)

**Files:**
- Create: `tour/js/scene/materials.js`, `tour/js/scene/building.js`, `tour/test/building.test.js`

**Interfaces:**
- Consumes: `CORRIDOR`, `ROOMS`, `PALETTE` de `plan.js`.
- Produces:
  - `export function makeMaterials(): { floor, wall, door, ceiling, mural(color: string): THREE.Material }` (materiais simples, sem texturas pesadas)
  - `export function buildBuilding(): THREE.Group` — piso, teto (altura 2,8 m), paredes do corredor e das salas **com vãos de porta** conforme `room.door`, portas cinza-chumbo, placa colorida por sala na cor `room.color`, manchas de mural coloridas no corredor (formas orgânicas, uma por trecho de parede), iluminação de teto.

- [ ] **Step 1: Escrever testes em `building.test.js`** (roda em Node, sem WebGL):
  - `buildBuilding devolve Group com um filho nomeado por sala (name === room.id)`.
  - `caixa limite do prédio cobre de x=0 a 20 e z=-5 a 5 (tolerância 0,1)`.
  - `existe vão de porta em cada sala`: nenhum mesh de parede cobre o ponto `(door.x, 1.0, parede)` de cada sala (usar raycaster entre corredor e sala e esperar nenhum hit em altura de 1 m).
  - `o número total de meshes é menor que 400` (orçamento de desempenho).
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** `materials.js` e `building.js` com as assinaturas acima. Paredes como caixas (`BoxGeometry`) segmentadas ao redor do vão; reutilizar geometrias/materiais.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(tour): cena do prédio com portas e murais`.

---

### Task 5: Cena — área externa e rampa

**Files:**
- Create: `tour/js/scene/exterior.js`, `tour/test/exterior.test.js`

**Interfaces:**
- Consumes: `OUTDOOR`, `PALETTE` de `plan.js`; `groundHeight` de `nav.js`.
- Produces: `export function buildExterior(): THREE.Group` — chão de terra/concreto, tenda cinza com banner "Videira Kids", balcão de check-in com tampo vermelho e correntes pretas e amarelas, cama elástica com rede, árvore, rampa com corrimão preto inclinada de acordo com `groundHeight`, portão de grade branco e vasos de planta na entrada, céu noturno.

- [ ] **Step 1: Escrever testes:** `grupo contém filhos nomeados tenda, balcao-checkin, cama-elastica, rampa, portao`; `o topo da rampa (rampa-topo) tem altura igual a groundHeight no mesmo ponto (tolerância 0,02)`; `total de meshes < 150`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `buildExterior()`.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(tour): área externa, tenda, cama elástica e rampa`.

---

### Task 6: Decoração por sala

**Files:**
- Create: `tour/js/scene/rooms.js`, `tour/test/rooms.test.js`

**Interfaces:**
- Consumes: `ROOMS` de `plan.js`; `makeMaterials` de `materials.js`.
- Produces: `export function decorateRooms(building: THREE.Group): void` — adiciona móveis a cada grupo de sala conforme `room.id`:
  - `culto`: palco baixo com luz azul, parede escura, TV, carpete cinza, bancada preta com pia
  - `ninho`: berços brancos, poltrona azul, cercadinho colorido, piscina de bolinhas, mural de floresta
  - `oficina`: mesas brancas, cadeiras vermelhas/verdes/azuis, nicho branco, TV, frase "toda criança é um artista"
  - `brincar`: sala branca ampla, TV, nichos
  - `arca`: tatame verde e rosa, mesas e cadeirinhas, armário branco, TV, mural "arca"
  - `banheiro`, `farol`, `apoio` (`known=false`): modelo genérico vazio com a placa da sala

- [ ] **Step 1: Escrever testes:** `toda sala recebe pelo menos um objeto decorativo (grupo da sala ganha filhos novos)`; `nenhum objeto decorativo sai dos limites da sala (caixa limite dentro de room.bounds com tolerância 0,05)`; `salas known=false recebem apenas o modelo genérico (sem erro e com menos de 10 filhos)`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `decorateRooms` com funções internas por sala** (tabela id → função), usando só caixas, cilindros e planos coloridos; sem pessoas.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(tour): decoração das salas`.

---

### Task 7: Controles (olhar, andar, tocar para ir)

**Files:**
- Create: `tour/js/controls.js`, `tour/test/controls.test.js`

**Interfaces:**
- Consumes: `moveWithCollision`, `groundHeight`, `findPath`, `nearestWaypoint`, `isWalkable` de `nav.js`; `WAYPOINTS` de `plan.js`.
- Produces:
  - `export class Walker { position: Vec2; yaw: number; pitch: number; eyeHeight: number; step(moveForward: number, moveRight: number, dt: number): void; look(dYaw: number, dPitch: number): void; goTo(waypointId: string): void; update(dt: number): void; isAnimating(): boolean; onArrive: ((waypointId: string) => void) | null }` — lógica sem DOM; `pitch` limitado a ±1,2 rad; `goTo` anima ao longo de `findPath`; `update` avança a animação.
  - `export function attachInput(el: HTMLElement, walker: Walker, opts: { onTapHotspot(id: string): void }): () => void` — mouse/toque para olhar, teclado WASD/setas, joystick virtual no celular; devolve função de limpeza.
  - `export function pickWaypointAt(ndc: {x:number,y:number}, camera: THREE.Camera, waypoints: Waypoint[]): string | null` — raio contra marcadores de chão; `null` se nenhum.

- [ ] **Step 1: Escrever testes de `Walker`:** `step contra parede não atravessa (posição final caminhável)`; `look limita pitch a ±1.2`; `goTo('arca') chama onArrive('arca') depois de updates suficientes e passa por entrada`; `goTo durante outra animação cancela a anterior e vai ao novo destino`; `goTo de id inexistente é ignorado sem exceção`; `pickWaypointAt retorna null para clique no céu e o id para clique sobre o marcador`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `Walker`, `pickWaypointAt` e `attachInput`** (`attachInput` não tem teste automatizado em Node; é verificada na Task 10 com Playwright).
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat(tour): controles de navegação`.

---

### Task 8: Interface, tour guiado e fotos 360°

**Files:**
- Create: `tour/index.html`, `tour/css/style.css`, `tour/js/ui.js`, `tour/js/scene/pano.js`, `tour/js/main.js`, `tour/test/pano.test.js`, `tour/test/ui.test.js`

**Interfaces:**
- Consumes: `Walker` e `attachInput`; `TOUR_STOPS`, `tourPath`; `buildBuilding`, `decorateRooms`, `buildExterior`; `WAYPOINTS`.
- Produces:
  - `pano.js`: `export function createPanoLayer(scene: THREE.Scene): { show(waypointId: string): Promise<boolean>; hide(): void }` — se o waypoint tem `pano`, carrega a textura e mostra uma esfera invertida; se não tem ou falha o carregamento, devolve `false` e não altera a cena.
  - `ui.js`: `export function createUI(root: HTMLElement, handlers: { onStartTour(): void; onStopTour(): void; onGoTo(id: string): void }): { showIntro(): void; hideIntro(): void; setCaption(title: string, text: string): void; clearCaption(): void; setTourActive(active: boolean): void; showFatal(message: string): void }`
  - `main.js`: monta renderer (pixel ratio máximo 2), cena, luzes, `Walker`, loop de animação; botão "Começar tour guiado", mini-mapa/lista de salas para pular, legenda do lugar atual; tela de abertura com a mensagem de boas-vindas; detecção de WebGL (se faltar, `showFatal` com texto amigável); ajuste no `resize`/`orientationchange`.

- [ ] **Step 1: Escrever testes:**
  - `pano.test.js`: `show devolve false para waypoint sem pano`; `show devolve false e não lança quando a textura falha (loader simulado com erro)`; `show devolve true quando a textura carrega e hide remove a esfera`.
  - `ui.test.js` (com `jsdom`-like mínimo ou DOM falso simples): `showFatal exibe a mensagem e esconde o canvas`; `setCaption/clearCaption alteram o texto`; `onStartTour é chamado ao clicar no botão de tour`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** `pano.js`, `ui.js`, `index.html` (import map para `three@0.160.0` do jsDelivr, meta viewport, meta Open Graph com título e descrição para pré-visualização de links, tela de abertura), `css/style.css` (mobile-first, botões ≥ 44 px, fonte legível, cores do Videira) e `main.js`.
- [ ] **Step 4: Rodar `npm test` e ver tudo passar.**
- [ ] **Step 5: Commit** `feat(tour): interface, tour guiado e camada 360`.

---

### Task 9: Verificação no navegador (desktop e celular emulado)

**Files:**
- Create: `tour/test/e2e.mjs` (script Playwright, fora do `node --test`), `tour/test/README.md` (como rodar)

**Interfaces:**
- Consumes: site servido por servidor estático local.
- Produces: script que serve `tour/`, abre a página em Chromium e em emulação de celular (Pixel 7), captura imagens e falha com mensagem clara se algum check falhar.

- [ ] **Step 1: Escrever `e2e.mjs`** com estes checks: página carrega sem erros no console; tela de abertura aparece e o botão de começar a fecha; após começar, o canvas desenha (pixel central diferente do fundo); `window.__tour.walker.position` muda ao pressionar `ArrowUp` por 1 s; o botão de tour guiado leva até `apoio` (legenda final visível) em menos de 90 s; com WebGL desativado (`--disable-gpu --disable-webgl`) aparece a mensagem de falha; em celular emulado, girar para paisagem não gera erro e o canvas continua preenchendo a janela; FPS médio ≥ 20 em 3 s (medido por `requestAnimationFrame`). `main.js` expõe `window.__tour = { walker }` para testes.
- [ ] **Step 2: Rodar `node test/e2e.mjs` e corrigir o que falhar** (ajustando o código, não os checks).
- [ ] **Step 3: Salvar capturas de cada sala em `/tmp` do scratchpad e conferir visualmente** que cada sala tem as cores e móveis descritos em `rooms.js`.
- [ ] **Step 4: Medir o peso** (`du` dos arquivos de `tour/`, sem `node_modules`) e confirmar ≤ 1,5 MB.
- [ ] **Step 5: Commit** `test(tour): verificação em navegador`.

---

### Task 10: Publicação e documentação

**Files:**
- Create: `tour/netlify.toml`, `tour/README.md`
- Modify: nenhuma

**Interfaces:**
- Produces: site publicável (pasta `tour/` como raiz de um site Netlify) e instruções.

- [ ] **Step 1: Escrever `tour/netlify.toml`** (publish = ".", sem build, cabeçalhos de cache curtos para HTML e longos para `js/` e `css/`).
- [ ] **Step 2: Escrever `tour/README.md`** em português: como rodar localmente (`npx serve tour`), como publicar no Netlify (apontando para a pasta `tour`), como ajustar as medidas em `plan.js`, como trocar legendas, e como adicionar uma foto 360° a uma sala (colocar arquivo em `tour/pano/` e preencher `pano` do waypoint).
- [ ] **Step 3: Rodar `npm test` e `node test/e2e.mjs` uma última vez.**
- [ ] **Step 4: Commit** `docs(tour): publicação e uso`.

---

## Auto-revisão

- **Cobertura da spec:** percurso na ordem (Task 3), Street View com toque (Task 7), tour guiado (Tasks 3 e 8), cores/murais (Task 4 e 6), celular/Instagram (Tasks 8 e 9), híbrido com 360° (Task 8), privacidade (restrição global e Task 6, sem pessoas), publicação no Netlify (Task 10).
- **Consistência de tipos:** `Vec2`, `Room`, `Waypoint`, `Walker`, `TourStop` definidos uma vez e usados com os mesmos nomes nas tarefas seguintes.
- **Em aberto:** as dimensões reais; os modelos de banheiro, Farol e sala de apoio dependem de vídeos que ainda não chegaram (Task 6 já os trata como genéricos e a Task 1 marca `known=false`).
