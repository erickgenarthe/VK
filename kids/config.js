// Configuração do Firebase do KIDS CHECK-IN.
//
// Enquanto "apiKey" começar com COLE_AQUI, o sistema roda em MODO DEMONSTRAÇÃO:
// tudo é salvo no próprio navegador (localStorage) e o totem e o admin
// conversam entre si desde que abertos no MESMO navegador/aparelho.
//
// Para usar de verdade (totem + celular da equipe em aparelhos diferentes):
//   1. Crie um projeto em https://console.firebase.google.com
//   2. Ative "Authentication" > Email/senha e "Firestore Database"
//   3. Crie 2 usuários: um para o TOTEM (ex.: totem@suaigreja.com) e um ou mais
//      para a EQUIPE (admin)
//   4. Cole as regras do arquivo firestore.rules em Firestore > Regras
//   5. Em Configurações do projeto > Seus apps > Web, copie os valores abaixo
window.KIDS_FIREBASE = {
  apiKey: "COLE_AQUI",
  authDomain: "COLE_AQUI.firebaseapp.com",
  projectId: "COLE_AQUI",
  appId: "COLE_AQUI",
};
