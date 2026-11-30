# Kids Check-in — cadastro e check-in de famílias

Versão enxuta, só com o essencial: **cadastrar a família uma vez** e **fazer o
check-in das crianças com etiqueta**. Sem build, sem `npm install`: são arquivos
estáticos que você publica no Netlify (como o SERVE) e abre no navegador.

```
kids/
├─ index.html        ← TOTEM / tablet da portaria (tela cheia)
├─ admin/index.html  ← APP DA EQUIPE (celular ou computador)
├─ shared.js         ← dados, regras e etiquetas (usado pelos dois)
├─ config.js         ← cole aqui a configuração do Firebase
├─ firestore.rules   ← regras de segurança do banco
└─ netlify.toml
```

## Identidade visual

Baseada no Instagram @videirakids e no painel de check-in: fundo creme, roxo,
amarelo, azul e coral; títulos grossos em roxo com sombra amarela (Baloo 2),
texto em Nunito; pílula amarela, formas arredondadas nos cantos (assets
`deco-*.svg`), cabeçalho roxo com degradê, curva suave e detalhes em amarelo e azul na tela inicial, faixa amarela
e as cores das salas do painel (Ninho, Arca, Reino, Safári, Connect). Modo
escuro automático. Logo e imagens das salas em `kids/assets/`.

Faixas de idade padrão (anos completos, ajustáveis em Ajustes): Ninho 0–1, Arca 2–3,
Reino 4–5, Safári 6–7, Connect 8–11.

## Como a família usa (totem)

1. **Primeira vez:** nome e telefone do responsável + dados de cada filho
   (nascimento, alergias, observações) + autorização de uso dos dados.
   O totem mostra um **código rápido de 4 dígitos**.
2. **Próximas vezes:** digita o código rápido **ou o telefone** → toca nas
   crianças que vão entrar → confirma.
3. Saem as **etiquetas**: uma por criança (nome, sala, alergia em destaque,
   código) e uma do responsável com o **código de retirada** (4 caracteres, o
   mesmo para todos os filhos da família naquele dia).
4. O totem volta sozinho para o início (após 25 s na tela final, 2 min parado).

Sem login com senha e sem aplicativo para baixar.

## O que a equipe faz (admin) — formato do MyKids

Navegação inferior: **Início · Reuniões · Check-in · Mais**.

- **Início:** atalhos, contagem do dia e por sala, **primeira visita da semana**
  (com botão de boas-vindas no WhatsApp), **aniversariantes da semana**
  (botão Parabenizar) e gráfico de **frequência**.
- **Reuniões:** abas **Abertas / Previstas / Fechadas**, agrupadas por mês, com
  contador `presentes/limite`. O botão **+** cria uma reunião (descrição, sala,
  data, início, término, limite de crianças, repetir semanalmente N vezes).
- **Detalhe da sala:** **Fechar sala / Reabrir**, **Check-in na sala**, Editar
  reunião, **Enviar resumo** (copia ou manda no WhatsApp), Informações, busca
  por nome ou código da etiqueta e a lista de crianças. No ⋮ de cada criança:
  ver detalhes da criança e da presença, **Chamar o responsável (WhatsApp)**,
  reimprimir etiqueta, **transferir criança** (com ou sem reimpressão) e dar saída.
- **Check-in:** busca por **Responsável** ou por **Criança**; pode ser feito
  direto numa sala (faixa amarela "Check-in na sala").
- **Mais:** Famílias, Relatório (CSV) e Ajustes (etiqueta, salas por idade).

### Como o totem escolhe a reunião
A criança entra na reunião aberta da **sala da sua idade** que está acontecendo
agora (ou a mais próxima do horário). Se a sala estiver **fechada** ou
**lotada**, o totem avisa a família para procurar a equipe. Se ainda não existir
reunião da sala no dia, o totem cria uma "avulsa" para não travar a portaria.

As reuniões de domingo 17h–18h30 (uma por sala) são criadas automaticamente
(`modelos` na configuração; em modo demonstração valem todos os dias).

## Testar agora (modo demonstração)

Abra `kids/index.html` e `kids/admin/index.html` **no mesmo navegador**
(por exemplo `python3 -m http.server` dentro de `kids/`). Já existe uma família
de exemplo: telefone `11999990000` ou código `1234`.

## Publicar de verdade

1. Crie um projeto no [Firebase](https://console.firebase.google.com), ative
   **Authentication (e-mail/senha)** e **Firestore**.
2. Crie os usuários: 1 para o **totem** e 1 ou mais para a **equipe**.
3. Cole `firestore.rules` em Firestore → Regras.
4. Preencha `config.js` com os dados do app web do Firebase.
5. Publique a pasta `kids/` no Netlify (Base directory = `kids`).
   Totem: `https://seusite.netlify.app/` · Admin: `https://seusite.netlify.app/admin/`
6. No tablet, abra o totem e entre **uma vez** com a conta do totem; o aparelho
   fica conectado (5 toques no "sair" discreto do canto desconectam).

## Etiquetas (mesmo modelo do check-in de voluntários do VK)

Tamanho **90 × 29 mm em paisagem** (rolo Brother DK-11201), igual ao projeto do
VK: QR à esquerda, marca "VIDEIRA KIDS" e nº do dia (`#001`), nome em Baloo 2,
sala · idade, alergia em laranja e rodapé "Escaneie p/ dar saída".

- **Etiqueta da criança:** o QR abre o admin direto na confirmação de saída
  (`admin/?saida=…`). O código de 4 caracteres também aparece no quadradinho.
- **Etiqueta do responsável:** código de retirada grande + nomes das crianças.
- A impressão sai pelo navegador. Para imprimir **sem janela de confirmação**,
  abra o Chrome com `--kiosk-printing` e deixe a impressora de etiquetas como
  padrão. Marca e tamanho mudam em Ajustes; use "Imprimir etiqueta de teste".
- O QR usa a mesma biblioteca do VK (qrcodejs, via cdnjs). Sem internet a
  etiqueta sai sem QR, mas com o código de retirada.

## Cuidados com dados de crianças

- Só contas logadas leem o banco; **não deixe as regras abertas**.
- O consentimento é registrado no cadastro (campo `consentimento`).
- Telefone e código rápido identificam a família no totem: deixe o totem em
  local visível para a equipe.
- Limites desta versão: sem notificação ao responsável e sem
  funcionamento offline completo (o Firebase guarda cópia local e sincroniza
  quando a rede volta).
