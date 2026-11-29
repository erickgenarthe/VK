/* KIDS CHECK-IN — camada compartilhada entre o totem (index.html) e o admin.
   Sem build, sem dependências: carrega o Firebase só se o config.js estiver
   preenchido; caso contrário usa localStorage (modo demonstração). */
(function (global) {
  'use strict';
  const BASE_ADMIN = new URL('admin/index.html', document.currentScript.src).href;

  const CFG = global.KIDS_FIREBASE || {};
  const FIREBASE_OK = !!CFG.apiKey && !/^COLE_AQUI/.test(CFG.apiKey);
  const DEMO = !FIREBASE_OK;

  const CONFIG_PADRAO = {
    nomeIgreja: 'Videira',
    nomeEvento: 'VIDEIRA KIDS', // marca impressa na etiqueta
    etiqueta: { larguraMm: 90, alturaMm: 29 }, // mesmo modelo do check-in de voluntários (paisagem)
    // Salas do painel. Faixas de idade em anos completos; ajustáveis em Ajustes.
    // Reunioes criadas sozinhas toda semana (diaSemana 0 = domingo). Em modo demonstracao valem todo dia.
    modelos: [
      { id: 'm-ninho-17', nome: 'Ninho 17h', sala: 'Ninho', diaSemana: 0, inicio: '17:00', fim: '18:30', max: 15 },
      { id: 'm-arca-17', nome: 'Arca 17h', sala: 'Arca', diaSemana: 0, inicio: '17:00', fim: '18:30', max: 20 },
      { id: 'm-reino-17', nome: 'Reino 17h', sala: 'Reino', diaSemana: 0, inicio: '17:00', fim: '18:30', max: 25 },
      { id: 'm-safari-17', nome: 'Safári 17h', sala: 'Safári', diaSemana: 0, inicio: '17:00', fim: '18:30', max: 25 },
      { id: 'm-connect-17', nome: 'Connect 17h', sala: 'Connect', diaSemana: 0, inicio: '17:00', fim: '18:30', max: 30 },
    ],
    salas: [
      { nome: 'Ninho', de: 0, ate: 1 },
      { nome: 'Arca', de: 2, ate: 3 },
      { nome: 'Reino', de: 4, ate: 5 },
      { nome: 'Safári', de: 6, ate: 7 },
      { nome: 'Connect', de: 8, ate: 11 },
    ],
  };

  /* ---------- utilidades ---------- */
  const uid = () => (global.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  const pad = (n) => String(n).padStart(2, '0');
  const hoje = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const soDigitos = (s) => String(s || '').replace(/\D/g, '');
  const normalizaTelefone = (s) => {
    let d = soDigitos(s);
    if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
    return d;
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const primeiroNome = (s) => String(s || '').trim().split(/\s+/)[0] || '';
  const hora = (iso) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

  function formataTelefone(t) {
    const d = soDigitos(t);
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return t || '';
  }

  function idadeAnos(nasc, ref = new Date()) {
    if (!nasc) return null;
    const n = new Date(nasc + 'T00:00:00');
    if (isNaN(n)) return null;
    let a = ref.getFullYear() - n.getFullYear();
    const m = ref.getMonth() - n.getMonth();
    if (m < 0 || (m === 0 && ref.getDate() < n.getDate())) a--;
    return Math.max(a, 0);
  }
  function idadeTexto(nasc, ref = new Date()) {
    const a = idadeAnos(nasc, ref);
    if (a == null) return '';
    if (a >= 1) return a === 1 ? '1 ano' : `${a} anos`;
    const n = new Date(nasc + 'T00:00:00');
    const meses = Math.max((ref.getFullYear() - n.getFullYear()) * 12 + ref.getMonth() - n.getMonth() - (ref.getDate() < n.getDate() ? 1 : 0), 0);
    return meses === 1 ? '1 mês' : `${meses} meses`;
  }

  // cores das salas = as do painel de check-in
  const SALAS_COR = {
    ninho: ['#f3816e', '#fff', 'ninho'], arca: ['#6aabe4', '#fff', 'arca'], reino: ['#f9cf00', '#241a00', 'reino'],
    safari: ['#00ac69', '#fff', 'safari'], connect: ['#8b1a9c', '#fff', 'connect'],
  };
  function infoSala(nome) {
    return SALAS_COR[semAcento(nome).trim()] || ['#898781', '#fff', ''];
  }
  function chipSala(nome) {
    const [bg, fg] = infoSala(nome);
    return `<span class="sala" style="background:${bg};color:${fg}">${esc(nome)}</span>`;
  }

  function salaPara(crianca, config) {
    if (crianca.sala) return crianca.sala; // ajuste manual da equipe
    const a = idadeAnos(crianca.nascimento);
    const salas = (config && config.salas) || CONFIG_PADRAO.salas;
    if (a == null) return 'Geral';
    const s = salas.find((x) => a >= Number(x.de) && a <= Number(x.ate));
    return s ? s.nome : 'Geral';
  }

  // sem 0/O, 1/I/L — evita confusão na hora de ler a etiqueta
  const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function codigoRetirada() {
    let s = '';
    const buf = new Uint32Array(4);
    (global.crypto || {}).getRandomValues ? crypto.getRandomValues(buf) : buf.forEach((_, i) => { buf[i] = Math.random() * 4e9; });
    for (let i = 0; i < 4; i++) s += ALFABETO[buf[i] % ALFABETO.length];
    return s;
  }

  /* ---------- armazenamento: DEMO (localStorage) ---------- */
  const LS = 'kids:';
  const lsGet = (k, def) => { try { const v = JSON.parse(localStorage.getItem(LS + k)); return v == null ? def : v; } catch (e) { return def; } };
  const ouvintes = {};
  const emit = (k) => (ouvintes[k] || []).forEach((f) => f());
  const lsSet = (k, v) => { localStorage.setItem(LS + k, JSON.stringify(v)); emit(k); };
  const ouvir = (k, f) => { (ouvintes[k] = ouvintes[k] || []).push(f); return () => { ouvintes[k] = ouvintes[k].filter((x) => x !== f); }; };
  global.addEventListener('storage', (e) => { if (e.key && e.key.startsWith(LS)) emit(e.key.slice(LS.length)); });

  function achaFamiliaEm(lista, q) {
    const d = soDigitos(q);
    if (d.length === 4) return lista.find((f) => f.codigo === d) || null;
    const t = normalizaTelefone(d);
    return t.length >= 10 ? lista.find((f) => f.telefone === t) || null : null;
  }

  const demoDB = {
    async init() {
      if (!localStorage.getItem(LS + 'semeado2')) {
        const ano = new Date().getFullYear();
        const kid = (nome, idade, alergias, obs, mes) => ({
          id: uid(), nome, nascimento: `${ano - idade}-${mes || '06'}-15`, alergias: alergias || '', obs: obs || '' });
        // famílias FICTÍCIAS para testar (telefone 119000000NN; Maria Silva: 11999990000 / código 1234)
        const base = [
          ['Maria Silva', '11999990000', '1234', [kid('Pedro Silva', 6, 'Amendoim'), kid('Ana Silva', 3, '', 'Usa chupeta')]],
          ['João Pereira', '11900000002', '2002', [kid('Lucas Pereira', 1, 'Leite', 'Mamadeira às 10h', '09')]],
          ['Carla Mendes', '11900000003', '2003', [kid('Sofia Mendes', 4), kid('Davi Mendes', 8, '', 'Tem medo do escuro')]],
          ['Rafael Costa', '11900000004', '2004', [kid('Helena Costa', 10, 'Lactose'), kid('Miguel Costa', 7), kid('Alice Costa', 2)]],
          ['Fernanda Lima', '11900000005', '2005', [kid('Theo Lima', 0, '', 'Bebê de 8 meses', '03')]],
          ['Paulo Santos', '11900000006', '2006', [kid('Laura Santos', 5, 'Ovo')]],
          ['Beatriz Rocha', '11900000007', '2007', [kid('Gabriel Rocha', 11), kid('Valentina Rocha', 9, 'Asma', 'Bombinha na mochila')]],
          ['Thiago Almeida', '11900000008', '2008', [kid('Enzo Almeida', 3), kid('Maya Almeida', 6)]],
        ];
        const fams = base.map(([responsavel, telefone, codigo, criancas]) => ({
          id: uid(), codigo, responsavel, telefone, criancas, consentimento: true, criado: new Date().toISOString() }));
        if (lsGet('familias', []).length <= 1) lsSet('familias', fams);
        localStorage.setItem(LS + 'semeado2', '1');
      }
    },
    onAuth(cb) { cb({ demo: true }); return () => {}; },
    async signIn() {}, async signOut() {},
    async listFamilias() { return lsGet('familias', []); },
    watchFamilias(cb) { const f = () => cb(lsGet('familias', [])); f(); return ouvir('familias', f); },
    async findFamilia(q) { return achaFamiliaEm(lsGet('familias', []), q); },
    async saveFamilia(fam) {
      const l = lsGet('familias', []); const i = l.findIndex((x) => x.id === fam.id);
      if (i >= 0) l[i] = fam; else l.push(fam); lsSet('familias', l);
    },
    async deleteFamilia(id) { lsSet('familias', lsGet('familias', []).filter((f) => f.id !== id)); },
    async getCheckinsDia(dia) { return lsGet('checkins', []).filter((c) => c.dia === dia); },
    watchCheckinsDia(dia, cb) { const f = () => cb(lsGet('checkins', []).filter((c) => c.dia === dia)); f(); return ouvir('checkins', f); },
    async addCheckins(arr) { lsSet('checkins', lsGet('checkins', []).concat(arr)); },
    async updateCheckin(id, patch) { lsSet('checkins', lsGet('checkins', []).map((c) => (c.id === id ? Object.assign({}, c, patch) : c))); },
    async getCheckinsPeriodo(a, b) { return lsGet('checkins', []).filter((c) => c.dia >= a && c.dia <= b); },
    async getReunioesDia(dia) { return lsGet('reunioes', []).filter((r) => r.dia === dia); },
    watchReunioes(desde, cb) { const f = () => cb(lsGet('reunioes', []).filter((r) => r.dia >= desde)); f(); return ouvir('reunioes', f); },
    async saveReuniao(r) {
      const l = lsGet('reunioes', []); const i = l.findIndex((x) => x.id === r.id);
      if (i >= 0) l[i] = r; else l.push(r); lsSet('reunioes', l);
    },
    async deleteReuniao(id) { lsSet('reunioes', lsGet('reunioes', []).filter((r) => r.id !== id)); },
    async getConfig() { return Object.assign({}, CONFIG_PADRAO, lsGet('config', {})); },
    async saveConfig(c) { lsSet('config', c); },
    async limparTudo() { ['familias', 'checkins', 'reunioes', 'config', 'semeado', 'semeado2'].forEach((k) => localStorage.removeItem(LS + k)); emit('familias'); emit('checkins'); emit('reunioes'); },
  };

  /* ---------- armazenamento: FIREBASE ---------- */
  function carregaScript(src) {
    return new Promise((ok, erro) => {
      const s = document.createElement('script'); s.src = src; s.onload = ok;
      s.onerror = () => erro(new Error('Não foi possível carregar ' + src));
      document.head.appendChild(s);
    });
  }

  function criaFirebaseDB() {
    const V = '10.13.0';
    let fs, au;
    const snapList = (snap) => snap.docs.map((d) => d.data());
    return {
      async init() {
        await carregaScript(`https://www.gstatic.com/firebasejs/${V}/firebase-app-compat.js`);
        await Promise.all([
          carregaScript(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore-compat.js`),
          carregaScript(`https://www.gstatic.com/firebasejs/${V}/firebase-auth-compat.js`),
        ]);
        firebase.initializeApp(CFG);
        fs = firebase.firestore(); au = firebase.auth();
        // tablet com wifi instável: guarda uma cópia local e sincroniza depois
        fs.enablePersistence({ synchronizeTabs: true }).catch(() => {});
      },
      onAuth(cb) { return au.onAuthStateChanged((u) => cb(u)); },
      signIn(email, senha) { return au.signInWithEmailAndPassword(email, senha); },
      signOut() { return au.signOut(); },
      async listFamilias() { return snapList(await fs.collection('familias').get()); },
      watchFamilias(cb) { return fs.collection('familias').onSnapshot((s) => cb(snapList(s))); },
      async findFamilia(q) {
        const d = soDigitos(q);
        const campo = d.length === 4 ? ['codigo', d] : ['telefone', normalizaTelefone(d)];
        if (campo[0] === 'telefone' && campo[1].length < 10) return null;
        const s = await fs.collection('familias').where(campo[0], '==', campo[1]).limit(1).get();
        return s.empty ? null : s.docs[0].data();
      },
      saveFamilia(fam) { return fs.collection('familias').doc(fam.id).set(fam); },
      deleteFamilia(id) { return fs.collection('familias').doc(id).delete(); },
      async getCheckinsDia(dia) { return snapList(await fs.collection('checkins').where('dia', '==', dia).get()); },
      watchCheckinsDia(dia, cb) { return fs.collection('checkins').where('dia', '==', dia).onSnapshot((s) => cb(snapList(s))); },
      async addCheckins(arr) {
        const b = fs.batch(); arr.forEach((c) => b.set(fs.collection('checkins').doc(c.id), c)); return b.commit();
      },
      updateCheckin(id, patch) { return fs.collection('checkins').doc(id).update(patch); },
      async getCheckinsPeriodo(a, b) {
        return snapList(await fs.collection('checkins').where('dia', '>=', a).where('dia', '<=', b).get());
      },
      async getReunioesDia(dia) { return snapList(await fs.collection('reunioes').where('dia', '==', dia).get()); },
      watchReunioes(desde, cb) { return fs.collection('reunioes').where('dia', '>=', desde).onSnapshot((s) => cb(snapList(s))); },
      saveReuniao(r) { return fs.collection('reunioes').doc(r.id).set(r); },
      deleteReuniao(id) { return fs.collection('reunioes').doc(id).delete(); },
      async getConfig() {
        const d = await fs.collection('config').doc('geral').get();
        return Object.assign({}, CONFIG_PADRAO, d.exists ? d.data() : {});
      },
      saveConfig(c) { return fs.collection('config').doc('geral').set(c); },
      async limparTudo() { /* não oferecido no modo real, de propósito */ },
    };
  }

  const db = DEMO ? demoDB : criaFirebaseDB();
  const pronto = db.init();

  /* ---------- regras de negócio ---------- */
  function validaFamilia(f) {
    if (!String(f.responsavel || '').trim()) throw new Error('Informe o nome do responsável.');
    if (normalizaTelefone(f.telefone).length < 10) throw new Error('Informe o telefone com DDD.');
    const cs = (f.criancas || []).filter((c) => String(c.nome || '').trim());
    if (!cs.length) throw new Error('Cadastre pelo menos uma criança.');
    if (cs.some((c) => !c.nascimento)) throw new Error('Informe a data de nascimento de cada criança.');
  }

  async function codigoRapidoLivre() {
    for (let i = 0; i < 60; i++) {
      const c = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
      if (!(await db.findFamilia(c))) return c;
    }
    throw new Error('Não foi possível gerar um código rápido. Tente novamente.');
  }

  async function registrarFamilia(dados) {
    validaFamilia(dados);
    const telefone = normalizaTelefone(dados.telefone);
    const dup = await db.findFamilia(telefone);
    if (dup) { const e = new Error('Esse telefone já tem cadastro.'); e.codigo = 'DUPLICADO'; throw e; }
    const fam = {
      id: uid(), codigo: await codigoRapidoLivre(),
      responsavel: dados.responsavel.trim(), telefone,
      consentimento: !!dados.consentimento, criado: new Date().toISOString(),
      criancas: dados.criancas.filter((c) => String(c.nome || '').trim()).map((c) => ({
        id: c.id || uid(), nome: c.nome.trim(), nascimento: c.nascimento,
        alergias: (c.alergias || '').trim(), obs: (c.obs || '').trim(), sala: c.sala || '',
      })),
    };
    await db.saveFamilia(fam);
    return fam;
  }

  /* ---------- reunioes (por culto e por sala) ---------- */
  const minutos = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };

  // cria, de forma idempotente (id fixo), as reunioes automaticas do dia
  async function garantirReunioes(dia, config) {
    const lista = await db.getReunioesDia(dia);
    const dow = new Date(dia + 'T00:00:00').getDay();
    for (const m of (config.modelos || [])) {
      if (!(DEMO || m.diaSemana === '*' || Number(m.diaSemana) === dow)) continue;
      const id = `${m.id}_${dia}`;
      if (lista.some((r) => r.id === id)) continue;
      const r = { id, modeloId: m.id, dia, nome: m.nome, sala: m.sala, inicio: m.inicio, fim: m.fim, max: m.max || 0, status: 'aberta', automatica: true };
      await db.saveReuniao(r); lista.push(r);
    }
    return lista;
  }

  // entre varias reunioes abertas da mesma sala, a que esta acontecendo (ou a mais proxima)
  function escolheReuniao(abertas, agora) {
    const t = agora != null ? agora : (() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); })();
    const dist = (r) => { const a = minutos(r.inicio), b = r.fim ? minutos(r.fim) : a + 90; return t < a ? a - t : t > b ? t - b : 0; };
    return abertas.slice().sort((x, y) => dist(x) - dist(y) || minutos(x.inicio) - minutos(y.inicio))[0];
  }

  const presentesDe = (checkins, reuniaoId) => checkins.filter((c) => c.reuniaoId === reuniaoId && !c.saida).length;

  async function fazerCheckin(familia, criancaIds, origem, opts) {
    opts = opts || {};
    const dia = hoje();
    const config = await db.getConfig();
    const reunioes = await garantirReunioes(dia, config);
    const existentes = await db.getCheckinsDia(dia);
    const ativos = existentes.filter((c) => !c.saida);
    const daFamilia = ativos.filter((c) => c.familiaId === familia.id);
    const jaDentro = new Set(daFamilia.map((c) => c.criancaId));
    let seq = existentes.reduce((m, c) => Math.max(m, c.seq || 0), 0);
    const novos = [], bloqueadas = [];

    for (const c of familia.criancas) {
      if (!criancaIds.includes(c.id) || jaDentro.has(c.id)) continue;
      const sala = salaPara(c, config);
      let r;
      if (opts.reuniaoId) {
        r = reunioes.find((x) => x.id === opts.reuniaoId);
      } else {
        const daSala = reunioes.filter((x) => x.sala === sala);
        const abertas = daSala.filter((x) => x.status !== 'fechada');
        if (!daSala.length) {
          const d = new Date();
          r = { id: uid(), dia, nome: `${sala} (avulsa)`, sala, inicio: `${pad(d.getHours())}:${pad(d.getMinutes())}`, fim: '', max: 0, status: 'aberta', avulsa: true };
          await db.saveReuniao(r); reunioes.push(r);
        } else if (!abertas.length) { bloqueadas.push({ crianca: c, sala, motivo: 'fechada' }); continue; }
        else r = escolheReuniao(abertas);
      }
      if (!r || r.status === 'fechada') { bloqueadas.push({ crianca: c, sala: r ? r.sala : sala, motivo: 'fechada' }); continue; }
      if (r.max > 0 && presentesDe(existentes.concat(novos), r.id) >= r.max) { bloqueadas.push({ crianca: c, sala: r.sala, motivo: 'lotada' }); continue; }
      novos.push({
        id: uid(), dia, seq: ++seq, familiaId: familia.id, criancaId: c.id,
        nomeCrianca: c.nome, nascimento: c.nascimento, alergias: c.alergias || '', obs: c.obs || '',
        sala: r.sala, reuniaoId: r.id, reuniaoNome: r.nome,
        responsavel: familia.responsavel, telefone: familia.telefone,
        entrada: new Date().toISOString(), saida: null, origem: origem || 'totem',
      });
    }

    let codigo = daFamilia[0] && daFamilia[0].codigo;
    if (!codigo && novos.length) {
      const usados = new Set(ativos.map((c) => c.codigo));
      do { codigo = codigoRetirada(); } while (usados.has(codigo));
    }
    novos.forEach((n) => { n.codigo = codigo; });
    if (novos.length) await db.addCheckins(novos);
    return { codigo, checkins: novos, bloqueadas, config };
  }

  async function transferirCheckin(checkin, reuniao) {
    const patch = { reuniaoId: reuniao.id, reuniaoNome: reuniao.nome, sala: reuniao.sala };
    await db.updateCheckin(checkin.id, patch);
    return Object.assign({}, checkin, patch);
  }

  async function fazerCheckout(checkin, codigoDigitado, forcar) {
    if (!forcar && String(codigoDigitado || '').trim().toUpperCase() !== checkin.codigo) {
      throw new Error('Código de retirada incorreto.');
    }
    await db.updateCheckin(checkin.id, { saida: new Date().toISOString() });
  }

  /* ---------- etiquetas ----------
     Mesmo modelo da etiqueta do check-in de voluntários (VK): 90 x 29 mm em
     paisagem, QR à esquerda, marca + nº do dia, nome em Baloo 2, sala/idade,
     rodapé "Escaneie p/ dar saída". O QR abre o admin direto na saída. */
  let qrLib = null;
  function carregaQR() {
    if (global.QRCode) return Promise.resolve();
    if (!qrLib) qrLib = carregaScript('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js');
    return qrLib;
  }
  async function qrDataUrl(texto) {
    try {
      await carregaQR();
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(box);
      new global.QRCode(box, { text: texto, width: 200, height: 200, correctLevel: global.QRCode.CorrectLevel.M });
      const cv = box.querySelector('canvas');
      const url = cv ? cv.toDataURL('image/png') : ((box.querySelector('img') || {}).src || '');
      box.remove();
      return url;
    } catch (e) { return ''; } // offline: a etiqueta sai sem QR, com o código de retirada
  }
  const urlSaida = (id) => `${BASE_ADMIN}?saida=${encodeURIComponent(id)}`;

  function htmlEtiquetas(checkins, config, qrs) {
    qrs = qrs || {};
    const e = (config && config.etiqueta) || CONFIG_PADRAO.etiqueta;
    const W = Number(e.larguraMm) || 90, H = Number(e.alturaMm) || 29;
    const Q = Math.max(H - 4, 10);
    const marca = esc((config && (config.nomeEvento || config.nomeIgreja)) || '');
    const q = new Date();
    const dataTxt = `${pad(q.getDate())}/${pad(q.getMonth() + 1)} ${pad(q.getHours())}:${pad(q.getMinutes())}`;
    const num = (c) => (c.seq ? '#' + String(c.seq).padStart(3, '0') : '');

    const criancas = checkins.map((c) => `
      <section class="et">
        <div class="qr">${qrs[c.id] ? `<img src="${qrs[c.id]}" alt="">` : ''}</div>
        <div class="main">
          <div class="top"><span class="brand">${marca}</span><span class="num">${esc(num(c))}</span></div>
          <div class="name" style="font-size:${c.nomeCrianca.length > 24 ? 11 : c.nomeCrianca.length > 18 ? 13 : 16}px">${esc(c.nomeCrianca)}</div>
          <div class="ar"><span class="area">${esc(c.sala)} · ${esc(idadeTexto(c.nascimento))}</span><span class="cod">${esc(c.codigo)}</span></div>
          ${c.alergias ? `<div class="tag">⚠ ALERGIA: ${esc(c.alergias)}</div>` : ''}
          <div class="foot"><span>${dataTxt}</span><span>Escaneie p/ dar saída</span></div>
        </div>
      </section>`);

    const porFamilia = {};
    checkins.forEach((c) => { (porFamilia[c.familiaId] = porFamilia[c.familiaId] || []).push(c); });
    const responsaveis = Object.values(porFamilia).map((lista) => `
      <section class="et">
        <div class="qr"><div class="retira">${esc(lista[0].codigo)}</div></div>
        <div class="main">
          <div class="top"><span class="brand">${marca}</span><span class="num">RETIRADA</span></div>
          <div class="name">${esc(lista.map((c) => c.nomeCrianca.split(/\s+/)[0]).join(', '))}</div>
          <div class="ar"><span class="area">${esc(lista[0].responsavel)}</span></div>
          <div class="foot"><span>${dataTxt}</span><span>Apresente p/ retirar</span></div>
        </div>
      </section>`);

    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiquetas</title>
    <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700&family=Nunito:wght@600;800&display=swap" rel="stylesheet"><style>
      @page { size: ${W}mm ${H}mm; margin: 0 }
      * { box-sizing: border-box }
      body { margin: 0; font-family: 'Nunito', Arial, sans-serif; color: #111 }
      .et { width: ${W}mm; height: ${H}mm; padding: 1mm 2.5mm; display: flex; align-items: center; gap: 3.5mm; overflow: hidden; page-break-after: always; text-transform: uppercase }
      .et:last-child { page-break-after: auto }
      .qr { flex: none; width: ${Q}mm; height: ${Q}mm }
      .qr img { width: ${Q}mm; height: ${Q}mm; display: block }
      .retira { width: 100%; height: 100%; border: 0.6mm solid #000; border-radius: 2mm; display: flex; align-items: center; justify-content: center; font-family: "Courier New", monospace; font-weight: 800; line-height: 1; font-size: ${(Q * 0.34).toFixed(1)}mm; letter-spacing: .3mm }
      .main { flex: 1; min-width: 0 }
      .top { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px }
      .brand { font-size: 8px; font-weight: 800; letter-spacing: .04em; color: #7c2d91 }
      .num { font-size: 10px; font-weight: 800; color: #4f9bd6 }
      .name { font-family: 'Baloo 2', 'Nunito', sans-serif; font-weight: 700; font-size: 16px; line-height: 1.05; color: #2c2233 }
      .ar { display: flex; justify-content: space-between; align-items: baseline; font-size: 10.5px; font-weight: 600; margin-top: 2px; color: #333 }
      .area { font-weight: 800; color: #7c2d91 }
      .cod { font: 800 13px "Courier New", monospace; letter-spacing: .5px; color: #000; border: 0.4mm solid #000; border-radius: 1mm; padding: 0 1.2mm }
      .tag { font-size: 9px; font-weight: 800; color: #fff; background: #000; padding: 0.4mm 1.4mm; border-radius: 0.8mm; margin-top: 1mm; display: inline-block; max-width: 100% }
      .foot { display: flex; justify-content: space-between; font-size: 7px; color: #777; margin-top: 4px }
    </style></head><body>${criancas.concat(responsaveis).join('')}</body></html>`;
  }

  function previewEtiquetas(html) {
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(43,18,51,.72);display:flex;align-items:center;justify-content:center;padding:14px';
    const box = document.createElement('div');
    box.style.cssText = 'background:#fffdf8;border-radius:18px;max-width:100%;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.4)';
    box.innerHTML = '<div style="padding:12px 16px;font:800 15px Nunito,Arial,sans-serif;color:#8b1a9c;display:flex;justify-content:space-between;gap:14px;align-items:center"><span>🖨️ Simulação — etiquetas que sairiam na impressora</span><button style="font:700 14px Arial;border:0;border-radius:10px;background:#8b1a9c;color:#fff;padding:8px 14px;cursor:pointer">Fechar</button></div>';
    const f = document.createElement('iframe');
    f.srcdoc = html.replace('<style>', '<style>body{background:#e8e2d4;padding:12px}.et{background:#fff;margin:0 auto 12px;outline:1px dashed #8b1a9c;page-break-after:auto!important}');
    f.style.cssText = 'border:0;display:block;width:min(430px,86vw);height:min(62vh,520px)';
    box.appendChild(f); o.appendChild(box);
    box.querySelector('button').onclick = () => o.remove();
    o.onclick = (e) => { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
  }

  async function imprimirEtiquetas(checkins, config) {
    if (!checkins || !checkins.length) return;
    const qrs = {};
    await Promise.all(checkins.map(async (c) => { qrs[c.id] = await qrDataUrl(urlSaida(c.id)); }));
    if (localStorage.getItem(LS + 'simulador') === '1') { previewEtiquetas(htmlEtiquetas(checkins, config, qrs)); return; }
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.srcdoc = htmlEtiquetas(checkins, config, qrs);
    f.onload = async () => {
      try { await Promise.race([f.contentWindow.document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* segue sem as fontes */ }
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* impressão bloqueada */ }
      setTimeout(() => f.remove(), 120000);
    };
    document.body.appendChild(f);
  }

  /* ---------- diálogo próprio (confirm/alert nativos não funcionam em quiosque nem em página embutida) ---------- */
  function dialogo(msg, comCancelar) {
    return new Promise((resolve) => {
      const o = document.createElement('div');
      o.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(43,18,51,.6);display:flex;align-items:center;justify-content:center;padding:16px';
      const b = document.createElement('div');
      b.style.cssText = 'background:#fffdf8;color:#2b1233;border-radius:20px;padding:20px;max-width:420px;width:100%;font:600 16px Nunito,system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.4)';
      const p = document.createElement('p'); p.style.cssText = 'margin:0 0 16px;line-height:1.4'; p.textContent = msg;
      const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:10px;justify-content:flex-end';
      const mk = (txt, ok, prim) => {
        const x = document.createElement('button'); x.type = 'button'; x.textContent = txt;
        x.style.cssText = 'font:800 15px "Baloo 2",Nunito,sans-serif;border-radius:12px;padding:10px 18px;cursor:pointer;border:2px solid #8b1a9c;' + (prim ? 'background:#8b1a9c;color:#fff' : 'background:#fffdf8;color:#8b1a9c');
        x.onclick = () => { o.remove(); resolve(ok); }; return x;
      };
      if (comCancelar) r.appendChild(mk('Cancelar', false, false));
      r.appendChild(mk('OK', true, true));
      b.append(p, r); o.appendChild(b);
      // dentro do <dialog> aberto (camada superior), senao o aviso ficaria escondido atras dele
      const abertos = document.querySelectorAll('dialog[open]');
      (abertos.length ? abertos[abertos.length - 1] : document.body).appendChild(o);
    });
  }
  const confirma = (msg) => dialogo(msg, true);
  const avisa = (msg) => dialogo(msg, false);

  global.Kids = {
    DEMO, db, pronto, CONFIG_PADRAO, confirma, avisa,
    uid, hoje, hora, soDigitos, normalizaTelefone, formataTelefone, esc, semAcento, primeiroNome,
    idadeAnos, idadeTexto, salaPara, infoSala, chipSala, codigoRetirada,
    validaFamilia, registrarFamilia, fazerCheckin, fazerCheckout, garantirReunioes, escolheReuniao, transferirCheckin, presentesDe, minutos,
    htmlEtiquetas, imprimirEtiquetas, qrDataUrl, urlSaida, codigoRapidoLivre,
  };
})(window);
