/* KIDS CHECK-IN — camada compartilhada entre o totem (index.html) e o admin.
   Sem build, sem dependências: carrega o Firebase só se o config.js estiver
   preenchido; caso contrário usa localStorage (modo demonstração). */
(function (global) {
  'use strict';

  const CFG = global.KIDS_FIREBASE || {};
  const FIREBASE_OK = !!CFG.apiKey && !/^COLE_AQUI/.test(CFG.apiKey);
  const DEMO = !FIREBASE_OK;

  const CONFIG_PADRAO = {
    nomeIgreja: 'Minha Igreja',
    nomeEvento: 'Culto Kids',
    etiqueta: { larguraMm: 62, alturaMm: 100 },
    salas: [
      { nome: 'Berçário', de: 0, ate: 2 },
      { nome: 'Maternal', de: 3, ate: 4 },
      { nome: 'Kids', de: 5, ate: 8 },
      { nome: 'Pré-adolescentes', de: 9, ate: 12 },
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
      if (!localStorage.getItem(LS + 'semeado')) {
        lsSet('familias', [{
          id: uid(), codigo: '1234', responsavel: 'Maria Silva', telefone: '11999990000',
          consentimento: true, criado: new Date().toISOString(),
          criancas: [
            { id: uid(), nome: 'Pedro Silva', nascimento: `${new Date().getFullYear() - 6}-03-10`, alergias: 'Amendoim', obs: '' },
            { id: uid(), nome: 'Ana Silva', nascimento: `${new Date().getFullYear() - 3}-08-22`, alergias: '', obs: 'Usa chupeta' },
          ],
        }]);
        localStorage.setItem(LS + 'semeado', '1');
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
    async getConfig() { return Object.assign({}, CONFIG_PADRAO, lsGet('config', {})); },
    async saveConfig(c) { lsSet('config', c); },
    async limparTudo() { ['familias', 'checkins', 'config', 'semeado'].forEach((k) => localStorage.removeItem(LS + k)); emit('familias'); emit('checkins'); },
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

  async function fazerCheckin(familia, criancaIds, origem) {
    const dia = hoje();
    const [config, existentes] = await Promise.all([db.getConfig(), db.getCheckinsDia(dia)]);
    const ativos = existentes.filter((c) => !c.saida);
    const daFamilia = ativos.filter((c) => c.familiaId === familia.id);
    let codigo = daFamilia[0] && daFamilia[0].codigo;
    if (!codigo) {
      const usados = new Set(ativos.map((c) => c.codigo));
      do { codigo = codigoRetirada(); } while (usados.has(codigo));
    }
    const jaDentro = new Set(daFamilia.map((c) => c.criancaId));
    const novos = familia.criancas
      .filter((c) => criancaIds.includes(c.id) && !jaDentro.has(c.id))
      .map((c) => ({
        id: uid(), dia, familiaId: familia.id, criancaId: c.id,
        nomeCrianca: c.nome, nascimento: c.nascimento,
        alergias: c.alergias || '', obs: c.obs || '', sala: salaPara(c, config),
        responsavel: familia.responsavel, telefone: familia.telefone,
        codigo, entrada: new Date().toISOString(), saida: null, origem: origem || 'totem',
      }));
    if (novos.length) await db.addCheckins(novos);
    return { codigo, checkins: novos, config };
  }

  async function fazerCheckout(checkin, codigoDigitado, forcar) {
    if (!forcar && String(codigoDigitado || '').trim().toUpperCase() !== checkin.codigo) {
      throw new Error('Código de retirada incorreto.');
    }
    await db.updateCheckin(checkin.id, { saida: new Date().toISOString() });
  }

  /* ---------- etiquetas ---------- */
  function htmlEtiquetas(checkins, config) {
    const e = (config && config.etiqueta) || CONFIG_PADRAO.etiqueta;
    const W = Number(e.larguraMm) || 62, H = Number(e.alturaMm) || 100;
    const evento = esc((config && (config.nomeEvento || config.nomeIgreja)) || '');
    const quando = new Date();
    const dataTxt = `${pad(quando.getDate())}/${pad(quando.getMonth() + 1)} ${pad(quando.getHours())}:${pad(quando.getMinutes())}`;

    const criancas = checkins.map((c) => `
      <section class="et">
        <div class="topo">${evento}<span>${dataTxt}</span></div>
        <div class="nome">${esc(c.nomeCrianca)}</div>
        <div class="sala">${esc(c.sala)} · ${esc(idadeTexto(c.nascimento))}</div>
        ${c.alergias ? `<div class="alerta">⚠ ALERGIA: ${esc(c.alergias)}</div>` : ''}
        ${c.obs ? `<div class="obs">${esc(c.obs)}</div>` : ''}
        <div class="rodape">
          <div class="resp">Resp.: ${esc(c.responsavel)}<br>${esc(formataTelefone(c.telefone))}</div>
          <div class="cod">${esc(c.codigo)}</div>
        </div>
      </section>`);

    const porFamilia = {};
    checkins.forEach((c) => { (porFamilia[c.familiaId] = porFamilia[c.familiaId] || []).push(c); });
    const responsaveis = Object.values(porFamilia).map((lista) => `
      <section class="et">
        <div class="topo">${evento}<span>${dataTxt}</span></div>
        <div class="tit">RETIRADA</div>
        <div class="cod grande">${esc(lista[0].codigo)}</div>
        <ul>${lista.map((c) => `<li><b>${esc(c.nomeCrianca)}</b> — ${esc(c.sala)}</li>`).join('')}</ul>
        <div class="obs">Apresente esta etiqueta para retirar a criança. Não perca!</div>
      </section>`);

    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiquetas</title><style>
      @page { size: ${W}mm ${H}mm; margin: 0 }
      * { box-sizing: border-box }
      body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #000 }
      .et { width: ${W}mm; height: ${H}mm; padding: 4mm; overflow: hidden; page-break-after: always; display: flex; flex-direction: column; gap: 2mm }
      .et:last-child { page-break-after: auto }
      .topo { display: flex; justify-content: space-between; font-size: 8pt; border-bottom: 0.4mm solid #000; padding-bottom: 1.5mm }
      .nome { font-size: 22pt; font-weight: 800; line-height: 1.05; word-break: break-word }
      .sala { font-size: 12pt; font-weight: 700 }
      .alerta { font-size: 11pt; font-weight: 800; border: 0.7mm solid #000; padding: 1.5mm; background: #000; color: #fff }
      .obs { font-size: 8.5pt }
      .rodape { margin-top: auto; display: flex; align-items: flex-end; justify-content: space-between; gap: 2mm }
      .resp { font-size: 8pt }
      .cod { font-size: 26pt; font-weight: 900; letter-spacing: 1mm; font-family: "Courier New", monospace }
      .cod.grande { font-size: 42pt; text-align: center; margin: 2mm 0 }
      .tit { font-size: 14pt; font-weight: 800; text-align: center; letter-spacing: 1mm }
      ul { margin: 0; padding-left: 5mm; font-size: 10pt }
    </style></head><body>${criancas.concat(responsaveis).join('')}</body></html>`;
  }

  function imprimirEtiquetas(checkins, config) {
    if (!checkins || !checkins.length) return;
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.srcdoc = htmlEtiquetas(checkins, config);
    f.onload = () => {
      setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* impressão bloqueada */ } }, 150);
      setTimeout(() => f.remove(), 120000);
    };
    document.body.appendChild(f);
  }

  global.Kids = {
    DEMO, db, pronto, CONFIG_PADRAO,
    uid, hoje, hora, soDigitos, normalizaTelefone, formataTelefone, esc, semAcento, primeiroNome,
    idadeAnos, idadeTexto, salaPara, codigoRetirada,
    validaFamilia, registrarFamilia, fazerCheckin, fazerCheckout,
    htmlEtiquetas, imprimirEtiquetas, codigoRapidoLivre,
  };
})(window);
