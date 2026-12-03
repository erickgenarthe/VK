# Tour 3D do Videira Kids — design

Data: 2026-11-30 · Status: aguardando aprovação

## Intenção e por quê

Um link, para colocar no Instagram e no site da igreja, que deixa pais e
responsáveis "entrar" no espaço do Videira Kids e andar por ele. O objetivo
não é técnico: é dar **senso de pertencimento**. A família vê que existe um
lugar pensado para o filho dela, conhece as salas antes de ir e chega com
menos receio.

## Objetivos

- Abrir só com um link, sem instalar nada.
- Funcionar bem no **celular** e no navegador interno do Instagram (a maioria
  dos acessos), e também no computador.
- Mostrar o percurso real, na ordem do vídeo do Erick: área externa (tenda do
  check-in e cama elástica) → rampa → entrada → corredor e salas → banheiro →
  sala de apoio.
- Ter a cara do Videira Kids: murais coloridos, logo, frase "deixem vir a mim
  as crianças".
- Cada sala ter um nome e uma frase curta dizendo para que serve e quem fica ali.

## Não objetivos

- Não é uma planta técnica nem medida exata de obra.
- Sem cadastro, login, agendamento ou check-in (isso é do app SERVE).
- Sem versão VR nem multiplayer.

## O que seria um fracasso

- Demorar a carregar ou travar em celular simples.
- Ficar frio ou parecer "jogo", em vez de acolhedor.
- Mostrar crianças reconhecíveis ou dados de pessoas (privacidade).

## Abordagens consideradas

1. **3D estilizado a partir do croqui.** Leve e bonito; parece desenho.
2. **Tour 360° com fotos esféricas.** Mais realista; exige câmera/fotos 360°
   que ainda não existem.
3. **Híbrido (escolhido pelo Erick).** Começa com o 3D estilizado, andável e
   leve, e salas específicas ganham fotos 360° quando houver material.

Decisão: híbrido. Por quê: funciona já com o croqui e os vídeos que existem,
e deixa o caminho aberto para o realismo depois.

## Como funciona (decidido com o Erick)

- Percurso na ordem dada por ele: externo (tenda de check-in, cama elástica)
  → rampa → entrada → salas → banheiro → sala de apoio.
- Navegação estilo Street View: tocar em pontos para "pular" de lugar, e olhar
  em volta arrastando.

## Minhas escolhas (para o Erick corrigir)

- **Tecnologia:** página única em HTML + Three.js, sem etapa de build, publicada
  como site estático no Netlify, como os outros projetos do repositório.
  Pasta própria `tour/`, para não misturar com o SERVE.
- **Controles:** no celular, arrastar para olhar e tocar nos pontos do chão
  para andar; joystick opcional. No computador, setas/WASD e mouse.
- **Modo "tour guiado":** botão que percorre todas as salas na ordem, com
  legendas.
- **Visual:** cores e formas dos murais aplicadas em paredes e portas
  (cinza-chumbo nas portas, piso claro), iluminação suave.
- **Peso:** meta de abrir em poucos segundos em 4G; texturas pequenas e
  modelos simples.
- **Fotos reais:** painéis opcionais por sala, com rosto de crianças sempre
  borrado ou ausente.
- Idioma: português.

## Ainda não sei (depende do que o Erick enviar)

- O croqui da planta (medidas, posição das portas e salas).
- Os vídeos de cada sala e a ordem exata; nomes e função de cada sala.
- Se existe câmera 360° ou fotos panorâmicas para a parte híbrida.
- Link final (domínio) onde será publicado.

## Fica a cargo de quem constrói

Estrutura do código, modelagem das salas, texturas, ajuste de performance e o
detalhe de interface (botões, legendas), desde que respeite acima.
