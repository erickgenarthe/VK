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

## O que a equipe faz (admin)

- **Hoje:** quem está na sala agora, por sala, com busca. **Saída** exige o
  código da etiqueta (dá para liberar sem código, com confirmação).
  Reimprime etiqueta.
- **Check-in rápido:** busca por nome da criança/responsável, telefone ou
  código rápido, e faz o check-in + etiqueta no balcão. Também cadastra família.
- **Famílias:** editar, adicionar/remover criança, ajustar sala manualmente,
  excluir.
- **Relatório:** período + download em CSV.
- **Ajustes:** nome da igreja/evento, tamanho da etiqueta, salas por idade.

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

## Impressora de etiquetas

A impressão sai pelo navegador, no tamanho definido em Ajustes (padrão
**62 × 100 mm**, rolo DK-11202 da Brother QL). Para imprimir **sem janela de
confirmação** no tablet/PC do totem, abra o Chrome com `--kiosk-printing` e
deixe a impressora de etiquetas como padrão. Use "Imprimir etiqueta de teste"
nos Ajustes para acertar o tamanho antes do primeiro culto.

## Cuidados com dados de crianças

- Só contas logadas leem o banco; **não deixe as regras abertas**.
- O consentimento é registrado no cadastro (campo `consentimento`).
- Telefone e código rápido identificam a família no totem: deixe o totem em
  local visível para a equipe.
- Limites desta versão: sem QR code, sem notificação ao responsável e sem
  funcionamento offline completo (o Firebase guarda cópia local e sincroniza
  quando a rede volta).
