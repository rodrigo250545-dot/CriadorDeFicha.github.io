'use strict';
/* RM · Reflexos de Milhares — Criador de Fichas (lógica) */
const KEY = 'rm_fichas';
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sg = (n) => (n > 0 ? '+' + n : '' + n);
const N_REQ = 8, FICHA = 8;
const getNivel = (s) => nivelInfo(s.nivel);
const getRaca = (s) => RACAS.find(r => r.id === s.raca);
const getVar = (s) => { const r = getRaca(s); return r && r.variantes ? r.variantes.find(v => v.id === s.android) : null; };
const semTruque = (s) => !!(getVar(s) && getVar(s).semTruque);

/* ---------- estado ---------- */
function defaultState() {
  return {
    id: 'rm_' + Date.now() + '_' + Math.floor(Math.random() * 1000), step: 0, v2: true,
    nome: '', jogador: '', idade: '', aparencia: '', personalidade: '', historia: '', reflexo: '', notas: '',
    nivel: 1, raca: '', android: '',
    antecedente: { nome: '', apt: '', apt2: '', desc: '' },
    attrs: { FOR: 0, AGI: 0, DUR: 0, VON: 0 },
    apt: {},
    truque: { nome: '', tipos: [], custo: 4, cond: '', fraqs: [''], marca: '', desc: '', inv: '', trocs: [] },
    armas: [], protecao: '', itens: [],
    cur: { vida: null, foco: null, ps: null, karma: 1 },
  };
}
function migrate(raw) {
  const d = defaultState(), r = JSON.parse(JSON.stringify(raw || {})), s = Object.assign(d, r), D = defaultState();
  s.antecedente = Object.assign(D.antecedente, r.antecedente || {});
  s.truque = Object.assign(D.truque, r.truque || {});
  s.cur = Object.assign(D.cur, r.cur || {});
  if (!r.v2) { /* ficha do sistema antigo: atributos e aptidões têm de ser refeitos */
    s.attrs = D.attrs; s.apt = {};
    s.antecedente = { nome: (r.antecedente || {}).nome || '', apt: '', apt2: '', desc: (r.antecedente || {}).desc || '' };
    s.nivel = { aprendiz: 1, veterano: 4, especialista: 7, mestre: 10 }[r.nivel] || 1;
    s.truque.custo = 4;
  } else { s.attrs = Object.assign(D.attrs, r.attrs || {}); }
  s.v2 = true; s.nivel = Math.max(1, Math.min(12, +s.nivel || 1));
  ['armas', 'itens'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
  s.armas.forEach(a => { if (a.uso === 'DES') a.uso = 'AGI'; });
  if (!Array.isArray(s.truque.fraqs) || !s.truque.fraqs.length) s.truque.fraqs = [''];
  if (!Array.isArray(s.truque.tipos)) s.truque.tipos = [];
  if (!Array.isArray(s.truque.trocs)) s.truque.trocs = [];
  if (typeof s.apt !== 'object' || !s.apt) s.apt = {};
  return s;
}
let S = defaultState();

/* ---------- cálculos ---------- */
const attrStep = (s, k) => Math.min(4, Math.max(0, +s.attrs[k] || 0));
function pesoArma(a) { const t = (a.kind === 'ranged' ? RANGED : MELEE).find(x => x.tam === a.tam); return t ? t.peso : 0; }
function precoArma(a) { const t = (a.kind === 'ranged' ? RANGED : MELEE).find(x => x.tam === a.tam); return t ? t.preco : 0; }
function usoArma(a) { if (a.kind === 'ranged') return 'AGI'; const c = classeMelee(a.tam); return c === 'tecnica' ? 'AGI' : c === 'brutal' ? 'FOR' : (a.uso || 'FOR'); }
function compute(s) {
  const nv = nivelInfo(s.nivel), f = {}, d = {};
  ATRIBUTOS.forEach(a => { const st = attrStep(s, a.key); f[a.key] = DVAL[st]; d[a.key] = DADOS[st]; });
  const prot = PROTECOES.find(p => p.id === s.protecao), up = nv.n - 1;
  const gasto = ATRIBUTOS.reduce((t, a) => t + attrStep(s, a.key), 0);
  const vida = 4 + 3 * f.DUR + up * (3 + f.DUR), foco = 2 + 2 * f.VON + up * (1 + f.VON);
  const ps = 10 + 2 * f.VON + 2 * nv.n, carga = 3 + 2 * f.FOR;
  const peso = s.armas.reduce((t, a) => t + pesoArma(a), 0) + (prot ? prot.peso : 0) + s.itens.reduce((t, i) => t + (+i.peso || 0), 0);
  const gastoC = s.armas.reduce((t, a) => t + precoArma(a), 0) + (prot ? prot.preco : 0) + s.itens.reduce((t, i) => t + (+i.c || 0), 0);
  const aptPts = 7 + Math.floor(nv.n / 2), aptGasto = Object.values(s.apt).reduce((t, v) => t + (+v || 0), 0);
  const nfraq = s.truque.fraqs.filter(x => x.trim()).length;
  return { nv, f, d, prot, gasto, resta: nv.pontos - gasto, vida, foco, ps, carga, peso, sobre: Math.max(0, peso - carga), gastoC,
    defesa: 2 + f.AGI + (prot ? prot.def : 0), desloc: 9 - (prot && prot.lento ? 2 : 0),
    aptPts, aptGasto, aptResta: aptPts - aptGasto, nfraq, dadoT: DADOS[truqueStep(nfraq)] };
}

/* ---------- validação ---------- */
function stepDone(i, s = S) {
  const c = compute(s);
  switch (STEPS[i][0]) {
    case 'raca': return !!getRaca(s) && (s.raca !== 'android' || !!s.android);
    case 'ante': return !!s.antecedente.nome.trim() && !!s.antecedente.apt;
    case 'attr': return c.resta === 0;
    case 'apt': return c.aptResta === 0 && Object.keys(s.apt).length > 0;
    case 'truque': return semTruque(s) || (!!s.truque.nome.trim() && s.truque.tipos.length >= 1 && !!s.truque.cond.trim() && !!s.truque.fraqs[0].trim() && !!s.truque.marca.trim());
    case 'equip': return s.armas.length > 0;
    case 'calc': return true;
    case 'nome': return s.nome.trim().length >= 2;
    default: return true;
  }
}
function progresso() { let d = 0; const f = []; for (let i = 0; i < N_REQ; i++) { if (stepDone(i)) d++; else f.push(STEPS[i][1]); } return { d, f, pct: Math.round(d / N_REQ * 100) }; }
function normalize() {
  S.nivel = Math.max(1, Math.min(12, +S.nivel || 1));
  const nv = nivelInfo(S.nivel);
  ATRIBUTOS.forEach(a => { S.attrs[a.key] = Math.max(0, Math.min(nv.maxStep, +S.attrs[a.key] || 0)); });
  while (compute(S).resta < 0) { const k = ATRIBUTOS.map(a => a.key).filter(k => S.attrs[k] > 0).pop(); if (!k) break; S.attrs[k]--; }
  if (S.raca !== 'android') S.android = '';
  const ids = APTIDOES.map(a => a.id);
  Object.keys(S.apt).forEach(k => { if (!ids.includes(k) || !(S.apt[k] >= 1)) delete S.apt[k]; else S.apt[k] = Math.min(5, S.apt[k]); });
  let g = 0; while (compute(S).aptResta < 0 && g++ < 60) { const k = ids.slice().reverse().find(i => S.apt[i]); if (!k) break; S.apt[k]--; if (!S.apt[k]) delete S.apt[k]; }
  const t = S.truque; if (t.tipos.length > 2) t.tipos = t.tipos.slice(0, 2);
  if (!t.fraqs.length) t.fraqs = [''];
}

/* ---------- armazenamento ---------- */
let saveT = null, lastSaved = '', saveStatus = '';
const loadAll = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
const saveAll = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) { return false; } };
function autosave() {
  const snap = JSON.stringify(S);
  if (snap === lastSaved) return;
  if (!S.nome.trim() && !S.raca && !S.antecedente.nome) return;
  const l = loadAll(), i = l.findIndex(f => f.id === S.id), rec = { id: S.id, raw: JSON.parse(snap) };
  if (i >= 0) l[i] = rec; else l.push(rec);
  saveStatus = saveAll(l) ? 'ok' : 'erro'; if (saveStatus === 'ok') lastSaved = snap;
  renderSave();
}
function autosaveSoon() { saveStatus = 'a guardar…'; renderSave(); clearTimeout(saveT); saveT = setTimeout(autosave, 350); }
function renderSave() { const e = $('save-status'); if (e) e.textContent = saveStatus === 'ok' ? '✓ Guardado neste dispositivo' : saveStatus === 'erro' ? 'Não foi possível guardar' : saveStatus; }

/* ---------- vistas ---------- */
let lastStep = -1;
function showView(v) {
  lastStep = -1;
  $('view-list').hidden = v !== 'list'; $('view-editor').hidden = v !== 'editor';
  document.body.classList.toggle('editing', v === 'editor'); window.scrollTo(0, 0);
  if (v === 'list') renderList();
}
function openFicha(id) {
  const rec = loadAll().find(f => f.id === id); if (!rec) return;
  S = migrate(rec.raw); S.id = id; normalize(); lastSaved = JSON.stringify(S);
  const f = [...Array(N_REQ).keys()].find(i => !stepDone(i));
  S.step = f == null ? FICHA : f; showView('editor'); mount();
}
function novaFicha() { S = defaultState(); lastSaved = ''; normalize(); showView('editor'); mount(); }
function sair() { clearTimeout(saveT); autosave(); showView('list'); }

function renderList() {
  const l = loadAll();
  $('list-body').innerHTML = l.length ? l.map((f, i) => {
    const s = migrate(f.raw), r = getRaca(s), c = compute(s);
    return `<article class="fcard" style="--i:${i}"><div class="fc-av"><span>${esc((s.nome.trim()[0] || '?').toUpperCase())}</span></div>
      <div class="fc-txt"><h3>${esc(s.nome || 'Sem nome')}</h3><p>${esc([r && r.nome, s.antecedente.nome, 'Nível ' + c.nv.n + ' ' + c.nv.titulo].filter(Boolean).join(' · ') || 'Por terminar')}</p></div>
      <div class="fc-btns"><button class="btn sm" data-act="abrir" data-id="${esc(f.id)}"><span>Abrir</span></button>
      <button class="btn sm ghost" data-act="export" data-id="${esc(f.id)}"><span>JSON</span></button>
      <button class="btn sm danger" data-act="apagar" data-id="${esc(f.id)}"><span>Apagar</span></button></div></article>`;
  }).join('') : '<p class="empty">O baralho está vazio. Cria a primeira ficha.</p>';
}

/* ---------- chrome ---------- */
function mount(keepBody) {
  normalize(); renderHead(); renderMenu(); renderProgress(); renderNav();
  if (!keepBody) {
    const b = $('ed-body'); b.innerHTML = renderStep();
    const ch = lastStep !== S.step; lastStep = S.step; b.classList.remove('enter'); if (ch) { void b.offsetWidth; b.classList.add('enter'); }
  }
  renderSave(); autosaveSoon();
}
function refreshChrome() { normalize(); renderHead(); renderMenu(); renderProgress(); renderNav(); renderSave(); autosaveSoon(); }
function renderHead() {
  const r = getRaca(S), v = getVar(S), c = compute(S);
  const linha = [r && (r.nome + (v ? ' · ' + v.nome : '')), S.antecedente.nome, 'Nível ' + c.nv.n + ' ' + c.nv.titulo].filter(Boolean).join(' · ');
  $('ed-head').innerHTML = `<h1 class="ed-title">${S.nome.trim() ? esc(S.nome.trim()) : 'Novo Trapaceiro'}</h1><p class="ed-sub">${esc(linha)}</p>`;
}
function renderMenu() {
  $('ed-tabs').innerHTML = STEPS.map(([k, l, rom], i) => {
    const done = i < N_REQ && stepDone(i);
    return `<button class="tab ${i === S.step ? 'active' : ''} ${done ? 'done' : ''}" data-act="goto" data-i="${i}"><span class="tn">${rom}</span><span class="tl">${l}</span>${done ? '<span class="gem" aria-label="completo">◆</span>' : ''}</button>`;
  }).join('');
}
function renderProgress() {
  const p = progresso(); $('progress-fill').style.width = p.pct + '%';
  $('progress-text').textContent = p.d >= N_REQ ? 'Ficha completa' : `${p.d}/${N_REQ} etapas · falta: ${p.f.slice(0, 3).join(', ')}${p.f.length > 3 ? '…' : ''}`;
}
function renderNav() {
  const i = S.step;
  $('ed-nav').innerHTML = `<button class="btn ghost" data-act="sair"><span>← Fichas</span></button><span class="spacer"></span><span id="save-status" class="save-status"></span>
    ${i > 0 ? '<button class="btn ghost" data-act="prev"><span>‹ Anterior</span></button>' : ''}${i < FICHA ? '<button class="btn primary" data-act="next"><span>Seguinte ›</span></button>' : ''}`;
}
const ORN = '<div class="orn" aria-hidden="true"><i></i><b>◆</b><i></i></div>';
function head(t, rom) {
  const [rt, rx] = REGRAS[STEPS[S.step][0]];
  return `<div class="step-head"><span class="bigrom" aria-hidden="true">${rom}</span><h2 class="step-title">${t}</h2>${ORN}
  <details class="rule"><summary>${rt}</summary><p>${rx}</p></details></div>`;
}
function renderStep() {
  const k = STEPS[S.step][0], rom = STEPS[S.step][2], t = STEPS[S.step][1];
  const h = head(t, rom);
  switch (k) {
    case 'raca': return h + stepRaca(); case 'ante': return h + stepAnte(); case 'attr': return h + stepAttr(); case 'apt': return h + stepApt();
    case 'truque': return h + stepTruque(); case 'equip': return h + stepEquip(); case 'calc': return h + stepCalc(); case 'nome': return h + stepNome();
    default: return stepFicha();
  }
}
const sel = (opts, cur, attrs, ph = 'Escolhe') => `<select ${attrs}>${ph !== null ? `<option value="">${ph}</option>` : ''}${opts.map(o => `<option value="${esc(o.v)}" ${String(cur) === String(o.v) ? 'selected' : ''}>${esc(o.t)}</option>`).join('')}</select>`;
const passivaHTML = (p) => `<div class="pas"><div class="pas-h"><b>${esc(p.nome)}</b><span class="tag">${esc(p.tag)}</span></div><p>${esc(p.texto)}</p></div>`;

/* ---- I · Raça ---- */
function stepRaca() {
  const r = getRaca(S);
  return `<div class="cards3">${RACAS.map(x => `<button class="tarot ${S.raca === x.id ? 'on' : ''}" data-act="raca" data-v="${x.id}"><span class="t-rom">${x.rom}</span><span class="t-sym">${x.id === 'humano' ? '♠' : x.id === 'nosferatus' ? '♥' : '♣'}</span><b class="t-name">${x.nome}</b><span class="t-txt">${esc(x.texto)}</span>
    ${x.passivas ? x.passivas.map(passivaHTML).join('') : '<div class="pas"><div class="pas-h"><b>Duas origens</b><span class="tag">Escolhe a seguir</span></div></div>'}<span class="t-rom b">${x.rom}</span></button>`).join('')}</div>
  ${r && r.variantes ? `<h3 class="sec">Origem do Android</h3><div class="cards2">${r.variantes.map(v => `<button class="tarot slim ${S.android === v.id ? 'on' : ''}" data-act="android" data-v="${v.id}"><b class="t-name">${v.nome}</b>${v.passivas.map(passivaHTML).join('')}${v.semTruque ? '<p class="warn sm">Não pode ter Truque nem Reflexo.</p>' : '<p class="muted sm">Tem Truques e acede ao Paralelo normalmente.</p>'}</button>`).join('')}</div>` : ''}`;
}

/* ---- II · Antecedente ---- */
function stepAnte() {
  const a = S.antecedente, ao = APTIDOES.map(x => ({ v: x.id, t: x.nome + ' (' + x.attr + ')' }));
  return `<p class="lead">O que eras antes de tudo isto? Escolhe um exemplo ou inventa o teu: dá uma <b>aptidão principal em d8</b> e uma <b>ligada ao passado em d4</b>.</p>
  <div class="chips">${ANTECEDENTES.map(x => `<button class="chip ${a.nome === x.nome ? 'on' : ''}" data-act="ante" data-v="${esc(x.nome)}"><b>${x.nome}</b><small>${aptNome(x.apt)}</small></button>`).join('')}</div>
  <div class="card slash-card"><div class="grid g2">
    <label class="field span2"><span>Antecedente / Hobby *</span><input type="text" data-p="antecedente.nome" value="${esc(a.nome)}" placeholder="Ex: Relojoeiro das docas" autocomplete="off"></label>
    <label class="field"><span>Aptidão principal (d8) *</span>${sel(ao, a.apt, 'data-p="antecedente.apt" data-re')}</label>
    <label class="field"><span>Ligada ao passado (d4)</span>${sel(ao, a.apt2, 'data-p="antecedente.apt2" data-re')}</label>
    <label class="field span2"><span>Descrição · opcional</span><textarea rows="3" data-p="antecedente.desc" placeholder="Como é que isto te encaixa no mundo?">${esc(a.desc)}</textarea></label>
  </div></div><p class="muted sm">Ao escolher um exemplo, as aptidões sugeridas são aplicadas na etapa seguinte (se ainda estiver vazia). O Mestre pode mudar ambas, e usa o antecedente para criar encontros, NPCs e complicações só teus.</p>`;
}

/* ---- III · Atributos ---- */
function stepAttr() {
  const c = compute(S), nivOpts = Array.from({ length: 12 }, (_, i) => { const n = nivelInfo(i + 1); return { v: n.n, t: `Nível ${n.n} · ${n.titulo} · ${n.pontos} pontos · máx. ${DADOS[n.maxStep]}` }; });
  return `<div class="grid g2"><label class="field"><span>Nível de início (decidido pelo Mestre)</span>${sel(nivOpts, S.nivel, 'data-p="nivel" data-re', null)}</label>
    <div class="field"><span>Pontos por distribuir</span><div class="pool ${c.resta === 0 ? 'ok' : c.resta < 0 ? 'bad' : ''}"><b>${c.resta}</b><small>de ${c.nv.pontos}</small></div></div></div>
  <div class="attrs">${ATRIBUTOS.map(a => {
    const base = attrStep(S, a.key);
    return `<div class="attr"><div class="attr-h"><b>${a.nome}</b><span class="abv">${a.abv}</span></div><p class="muted sm">${a.texto}</p>
      <div class="stepper"><button class="step-btn" data-act="attr-dec" data-v="${a.key}" ${base <= 0 ? 'disabled' : ''} aria-label="Baixar ${a.nome}">−</button>
        <div class="step-val"><b>${c.d[a.key]}</b><small>valor ${c.f[a.key]} · máx. ${DADOS[c.nv.maxStep]}</small></div>
        <button class="step-btn" data-act="attr-inc" data-v="${a.key}" ${base >= c.nv.maxStep || c.resta <= 0 ? 'disabled' : ''} aria-label="Subir ${a.nome}">+</button></div>
      <div class="pipsrow">${Array.from({ length: c.nv.maxStep }, (_, i) => `<i class="pp ${i < base ? 'on' : ''}"></i>`).join('')}</div></div>`;
  }).join('')}</div>
  <p class="muted sm">Vida ${c.vida} · Foco ${c.foco} · Defesa ${c.defesa} · Carga ${c.carga}. Nas fórmulas fixas usa-se o valor médio do dado (d4 = 2, d6 = 3, d8 = 4, d10 = 5, d12 = 6).</p>`;
}

/* ---- IV · Aptidões ---- */
function stepApt() {
  const c = compute(S), a0 = S.antecedente;
  const grp = ATRIBUTOS.map(at => `<div class="aptgrp"><h4>${at.nome} <small>${at.abv} ${c.d[at.key]}</small></h4>${APTIDOES.filter(a => a.attr === at.key).map(a => {
    const v = S.apt[a.id] || 0;
    return `<div class="apt ${v ? 'has' : ''}"><div class="apt-l"><b>${a.nome}</b><small>${a.desc}</small></div>
      <div class="seg4">${[0, 1, 2, 3, 4, 5].map(p => `<button class="sg ${v === p ? 'on' : ''}" data-act="apt" data-id="${a.id}" data-v="${p}" title="${p ? DADOS[p - 1] + ' · ' + naipes(p) + ' naipe' + (naipes(p) > 1 ? 's' : '') + ' no Paralelo' : 'Sem dado'}">${p ? DADOS[p - 1] : '—'}</button>`).join('')}</div>
      <span class="apt-t">${v ? DADOS[v - 1] : '—'}</span></div>`;
  }).join('')}</div>`).join('');
  return `<div class="counters"><span class="count ${c.aptResta === 0 ? 'ok' : ''}">Pontos de aptidão <b>${c.aptGasto}/${c.aptPts}</b></span></div>
  <p class="muted sm">Cada degrau custa 1 ponto (d4 = 1 … d12 = 5). Criação: <b>1 aptidão em d8${a0.apt ? ' (' + aptNome(a0.apt) + ')' : ''}</b> e <b>4 em d4</b>${a0.apt2 ? ' (uma delas ' + aptNome(a0.apt2) + ')' : ''} = 7 pontos; ganhas +1 ponto nos níveis 2, 4, 6, 8, 10 e 12. Sem dado, o teste não tem filtro mas a DT sobe 3.</p>
  <div class="aptgrid">${grp}</div>`;
}

/* ---- V · Truque ---- */
function stepTruque() {
  if (semTruque(S)) return `<div class="card slash-card"><h3 class="sec first">Sem Truque</h3><p>O Android Puro (Sintético) é <b>incapaz de ter Truques</b> e não possui um Reflexo no Paralelo. Em compensação é imune a Tormentos psicológicos e à Insanidade. Podes saltar esta etapa.</p></div>`;
  const t = S.truque, c = compute(S), dois = t.tipos.length === 2, custo = (+t.custo || 0) + (dois ? 1 : 0);
  return `<details class="exemplos"><summary>Truques de exemplo do livro <small>(carrega para usar como base)</small></summary><div class="exgrid">${TRUQUES_EX.map((x, i) => `<button class="ex" data-act="truque-ex" data-i="${i}"><b>${x.nome}</b><i>${x.tipos.join(' / ')}</i><span>${esc(x.desc)}</span></button>`).join('')}</div></details>
  <div class="card slash-card"><div class="grid g2">
    <label class="field"><span>Nome do Truque *</span><input type="text" data-p="truque.nome" value="${esc(t.nome)}" placeholder="Ex: Hide and Seek" autocomplete="off"></label>
    <label class="field"><span>Custo base (Foco)</span><input type="number" min="0" step="1" data-p="truque.custo" data-num value="${esc(t.custo)}"></label>
  </div>
  <p class="lbl">Tipo <small>1 ou 2 · o 2.º custa +1 Foco em cada uso</small></p>
  <div class="chips">${TIPOS_TRUQUE.map(x => `<button class="chip ${t.tipos.includes(x.id) ? 'on' : ''}" data-act="tipo" data-v="${x.id}" title="${esc(x.texto)}"><b>${x.id}</b></button>`).join('')}</div>
  ${t.tipos.length ? `<p class="muted sm">${t.tipos.map(id => `<b>${id}:</b> ${esc(TIPOS_TRUQUE.find(x => x.id === id).texto)}`).join('<br>')}</p>` : ''}
  <p class="muted sm">Custo por uso: <b>${custo} Foco</b>${dois ? ' (inclui +1 pelos dois tipos)' : ''}.</p></div>
  <div class="card slash-card"><p class="lbl">Gatilho / Condição de Ativação *</p>
    <input type="text" data-p="truque.cond" value="${esc(t.cond)}" placeholder="O gatilho que ativa o poder" autocomplete="off" list="dl-cond"><datalist id="dl-cond">${CONDICOES_EX.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <p class="muted sm">Deve criar tensão ou uma decisão interessante no jogo. Sugestões ao escrever.</p>
    <p class="lbl">Marca no corpo *</p>
    <input type="text" data-p="truque.marca" value="${esc(t.marca)}" placeholder="Cicatriz, padrão na pele, olhos, textura estranha… e onde" autocomplete="off">
    <p class="lbl">Efeito</p><textarea rows="3" data-p="truque.desc" placeholder="O que faz o teu Truque?">${esc(t.desc)}</textarea></div>
  <div class="card slash-card"><p class="lbl">Fraquezas <small>pelo menos uma · mais fraquezas = dado maior</small></p>
    ${t.fraqs.map((f, i) => `<div class="frow"><span class="fnum">${i === 0 ? 'Base' : i + 1}</span><input type="text" data-p="truque.fraqs.${i}" value="${esc(f)}" placeholder="${i === 0 ? 'Fraqueza base (obrigatória)' : 'Fraqueza adicional'}" autocomplete="off" list="dl-fraq">${i > 0 ? `<button class="btn sm danger" data-act="fraq-rm" data-i="${i}" aria-label="Remover fraqueza"><span>×</span></button>` : ''}</div>`).join('')}
    <datalist id="dl-fraq">${FRAQUEZAS_EX.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    <button class="btn sm" data-act="fraq-add"><span>+ Fraqueza adicional</span></button>
    <div class="fbonus">${[['1', 'd6'], ['2', 'd8'], ['3', 'd10'], ['4+', 'd12']].map(([n, b], i) => `<span class="${truqueStep(c.nfraq) === i + 1 ? 'on' : ''}"><small>${n} fraq.</small><b>${b}</b></span>`).join('')}</div>
    <p class="muted sm">Dado do Truque: <b>${c.dadoT}</b>. Funciona como filtro (4+); o resultado vem da Vontade. Ganhas uma fraqueza nova nos níveis 2, 4, 6, 8, 10 e 12, com aprovação do Mestre (a partir da quarta não sobem o dado). O Mestre pode vetar fraquezas irrelevantes.</p></div>
  <div class="card slash-card"><p class="lbl">Versão invertida (Reflexo) <small>inverte o Efeito e a Fraqueza · definida com o Mestre</small></p>
    <textarea rows="3" data-p="truque.inv" placeholder="Como é o teu Truque do outro lado do espelho?">${esc(t.inv)}</textarea>
    <p class="muted sm"><b>Evento Horizonte:</b> passas duas vezes seguidas o filtro de Determinação (4+) e tiras 8 ou mais com a Vontade. Usas então a versão invertida, em escala máxima, durante 1d4 turnos; depois ganhas +1 Karma e perdes 2d6 de Foco.</p></div>
  <div class="card"><p class="lbl">Trocadilhos <small>opcional · variantes do Truque, desbloqueadas narrativamente</small></p>
    ${t.trocs.map((x, i) => `<div class="frow"><span class="fnum">♦</span><input type="text" data-p="truque.trocs.${i}" value="${esc(x)}" placeholder="Variante ou aplicação alternativa" autocomplete="off"><button class="btn sm danger" data-act="troc-rm" data-i="${i}" aria-label="Remover"><span>×</span></button></div>`).join('')}
    <button class="btn sm" data-act="troc-add"><span>+ Trocadilho</span></button></div>`;
}

/* ---- VI · Equipamento ---- */
function armaFormulaTxt(a) {
  const base = (a.kind === 'ranged' ? RANGED : MELEE).find(x => x.tam === a.tam); if (!base) return '';
  return `${base.dado} + ${usoArma(a)}`;
}
function stepEquip() {
  const c = compute(S);
  const addBtns = `<div class="addrow"><label class="field"><span>Corpo a corpo</span>${sel(MELEE.map(m => ({ v: m.tam, t: `${m.tam} · ${m.dado} · peso ${m.peso} · ${fmtC(m.preco)}` })), '', 'data-act-change="arma-add-melee"', 'Adicionar arma…')}</label>
    <label class="field"><span>Precisão / Fogo</span>${sel(RANGED.map(m => ({ v: m.tam, t: `${m.tam} · ${m.dado} · peso ${m.peso} · ${fmtC(m.preco)}` })), '', 'data-act-change="arma-add-ranged"', 'Adicionar arma…')}</label></div>`;
  const armas = S.armas.length ? S.armas.map((a, i) => {
    const m = (a.kind === 'ranged' ? RANGED : MELEE).find(x => x.tam === a.tam), cl = a.kind === 'ranged' ? '' : classeMelee(a.tam);
    const nomes = a.kind === 'ranged' ? [] : cl === 'tecnica' ? TECNICAS : cl === 'brutal' ? BRUTAIS : TECNICAS.concat(BRUTAIS);
    return `<div class="card wcard"><div class="w-h"><b>${a.kind === 'ranged' ? 'Arma de ' + (a.fogo ? 'Fogo' : 'Precisão') : 'Corpo a corpo'} · ${a.tam}</b><span class="tag">peso ${m.peso} · ${fmtC(m.preco)}</span><span class="spacer"></span><button class="btn sm danger" data-act="arma-rm" data-i="${i}"><span>Remover</span></button></div>
      <div class="grid g3"><label class="field"><span>Nome</span><input type="text" data-p="armas.${i}.nome" value="${esc(a.nome)}" placeholder="${a.kind === 'ranged' ? 'Ex: Revólver' : 'Ex: Katana'}" list="dl-w${i}" autocomplete="off"><datalist id="dl-w${i}">${nomes.map(n => `<option value="${n}">`).join('')}</datalist></label>
      ${a.kind === 'ranged' ? `<label class="field"><span>Tipo</span>${sel([{ v: '', t: 'Precisão (recarregar: ação de movimento)' }, { v: '1', t: 'Fogo (recarregar: ação padrão)' }], a.fogo ? '1' : '', `data-p="armas.${i}.fogoSel" data-re`, null)}</label>`
        : cl === 'hibrida' ? `<label class="field"><span>Usa</span>${sel([{ v: 'FOR', t: 'Força' }, { v: 'AGI', t: 'Agilidade' }], a.uso || 'FOR', `data-p="armas.${i}.uso" data-re`, null)}</label>`
        : `<div class="field"><span>Usa</span><div class="static">${cl === 'tecnica' ? 'Agilidade (técnica)' : 'Força (brutal)'}</div></div>`}
      <div class="field"><span>Dano</span><div class="static dmg">${armaFormulaTxt(a)}</div></div></div>
      <p class="muted sm">Dano: dado da arma + valor médio de ${usoArma(a)}. Visceral: dano ×1,5 (arredondado para baixo).${a.kind === 'ranged' ? ' Disparar sem mirar: o dado de atributo desce um degrau.' : ''}</p></div>`;
  }).join('') : '<p class="muted">Ainda sem armas.</p>';
  return `<h3 class="sec">Armas</h3><p class="muted sm">Dinheiro inicial: cerca de 50C · gasto: <b>${fmtC(c.gastoC)}</b></p>${addBtns}${armas}
  <h3 class="sec">Proteção</h3>
  <div class="cards4">${PROTECOES.map(p => `<button class="tarot slim mini ${S.protecao === p.id ? 'on' : ''}" data-act="prot" data-v="${p.id}"><b class="t-name">${p.nome}</b><div class="kv"><span>Redução</span><b>${p.red}</b></div><div class="kv"><span>Defesa</span><b>+${p.def}</b></div><div class="kv"><span>Peso</span><b>${p.peso}</b></div>${p.lento ? '<em class="sm warn">−2 m de deslocamento</em>' : ''}</button>`).join('')}</div>
  <h3 class="sec">Itens <small>tudo tem peso</small></h3>
  ${S.itens.map((it, i) => `<div class="frow"><input type="text" data-p="itens.${i}.nome" value="${esc(it.nome)}" placeholder="Item (kit médico, lanterna…)" autocomplete="off"><input class="peso" type="number" min="0" step="1" data-p="itens.${i}.peso" data-num value="${esc(it.peso)}" placeholder="peso" aria-label="Peso"><button class="btn sm danger" data-act="item-rm" data-i="${i}" aria-label="Remover item"><span>×</span></button></div>`).join('')}
  <div class="addrow"><button class="btn sm" data-act="item-add"><span>+ Item livre</span></button><label class="field"><span>Da lista de preços</span>${sel(ITENS_CAT.map((x, k) => ({ v: k, t: x.nome + ' · ' + fmtC(x.c) })), '', 'data-act-change="item-cat"', 'Adicionar item…')}</label></div>
  <div class="carga ${c.sobre ? 'over' : ''}"><span>Carga</span><div class="bar"><i style="width:${Math.min(100, c.carga ? c.peso / c.carga * 100 : 100)}%"></i></div><b>${c.peso}/${c.carga}</b></div>
  ${c.sobre ? `<p class="warn sm">Sobrecarregado: por cada ponto acima da Carga, os dados de Força e Agilidade descem um degrau (máx. 2) e perdes 1 m de deslocamento (${c.sobre} ponto${c.sobre > 1 ? 's' : ''}).</p>` : ''}`;
}

/* ---- VII · Cálculos ---- */
function stepCalc() {
  const c = compute(S), f = c.f, nv = c.nv, up = nv.n - 1;
  const row = (nome, formula, val, sub = '') => `<div class="crow"><div><b>${nome}</b><small>${formula}</small></div><div class="cval">${val}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  return `<div class="calcgrid">
    ${row('Vida', `4 + 3×DUR(${f.DUR})${up ? ` + ${up}×(3 + ${f.DUR})` : ''}`, c.vida)}
    ${row('Foco', `2 + 2×VON(${f.VON})${up ? ` + ${up}×(1 + ${f.VON})` : ''}`, c.foco)}
    ${row('Defesa', `2 + AGI(${f.AGI})${c.prot ? ` + proteção ${c.prot.nome}(${c.prot.def})` : ''} · é a DT do ataque contra ti`, c.defesa)}
    ${row('Carga', `3 + 2×FOR(${f.FOR})`, c.carga, `peso levado ${c.peso}`)}
    ${row('Sanidade (PS)', `no Paralelo, 10 + 2×VON(${f.VON}) + 2×nível(${nv.n})`, c.ps)}
    ${row('Mão de cartas', 'no Paralelo, definida pela Vontade (d4 = 2 … d12 = 6)', f.VON)}
    ${row('Karma', 'todos começam com 1 (vai até 6)', 1)}
    ${row('Deslocamento', `9 m por ação de movimento${c.prot && c.prot.lento ? ' − 2 m (proteção pesada)' : ''}`, c.desloc + ' m')}
    ${row('Dano extra', 'níveis 4–6: +1d4 · 7–9: +1d6 · 10–12: +1d8', nv.extra ? '+' + nv.extra : '—')}
    ${row('RAGE', 'ativo com 25% de Vida ou menos: bónus de dano corpo a corpo; o dado de atributo desce um degrau em tudo o que não seja ataque corpo a corpo', '+' + nv.rage)}
    ${semTruque(S) ? '' : row('Dado do Truque', `${c.nfraq || 1} fraqueza${c.nfraq > 1 ? 's' : ''} · filtro 4+`, c.dadoT)}
  </div>
  <div class="card slash-card"><p class="lbl">O teste</p>
  <p class="muted sm"><b>1.</b> Rola o dado de atributo: é o teu resultado de ação. <b>2.</b> Rola o dado de aptidão: com 4 ou mais passas o filtro; com menos, o teste falha, mesmo que o atributo tenha dado muito. <b>3.</b> Compara o resultado do atributo com a DT.</p>
  <div class="fbonus">${DTS.map(([n, v]) => `<span><small>${n}</small><b>${v}</b></span>`).join('')}</div>
  <p class="muted sm">Sem treino (aptidão sem dado): não há filtro, rolas só o atributo, mas a DT sobe 3. <b>Teste oposto:</b> vence o maior; em empate ganha quem iniciou a ação. <b>Visceral:</b> máximo no dado de atributo e filtro passado; o dano é ×1,5 (arredondado para baixo); sem treino nunca há Visceral. <b>Desastre:</b> 1 no atributo e filtro falhado (+1 Karma).</p></div>
  <div class="card"><p class="lbl">Dado Amputado</p><p class="muted sm">Os dados de aptidão e do Truque perdem faces físicas. Uma face apagada que saia conta como falha do filtro. <b>Trauma</b> (Sanidade, Paralelo, Tormentos, Karma alto) apaga faces permanentemente; <b>exaustão</b> (Foco a 0, falta de descanso) apaga faces que recuperam no Interlúdio. As lesões físicas ficam só na Vida.</p></div>
  ${semTruque(S) ? '' : `<div class="card"><p class="lbl">O teu Truque</p><p>${S.truque.nome ? `<b>${esc(S.truque.nome)}</b> · ${esc(S.truque.tipos.join(' / ') || '—')} · ${(+S.truque.custo || 0) + (S.truque.tipos.length === 2 ? 1 : 0)} Foco por uso · dado ${c.dadoT}` : '<span class="muted">Ainda sem Truque.</span>'}</p></div>`}`;
}

/* ---- VIII · Nome ---- */
function stepNome() {
  return `<div class="grid g2">
    <label class="field span2"><span>Nome *</span><input type="text" id="in-nome" data-p="nome" value="${esc(S.nome)}" placeholder="Ex: Ambrose Whitlock" autocomplete="off"></label>
    <label class="field"><span>Idade · opcional</span><input type="text" data-p="idade" value="${esc(S.idade)}"></label>
    <label class="field"><span>Jogador · opcional</span><input type="text" data-p="jogador" value="${esc(S.jogador)}"></label>
    <label class="field"><span>Aparência</span><textarea rows="5" data-p="aparencia">${esc(S.aparencia)}</textarea></label>
    <label class="field"><span>Personalidade <small>(defeitos tanto quanto qualidades)</small></span><textarea rows="5" data-p="personalidade">${esc(S.personalidade)}</textarea></label>
    <label class="field span2"><span>História <small>(o que te trouxe até aqui?)</small></span><textarea rows="6" data-p="historia">${esc(S.historia)}</textarea></label>
    ${semTruque(S) ? '' : `<label class="field span2"><span>O teu Reflexo <small>(o oposto de ti, que vive no Paralelo)</small></span><textarea rows="3" data-p="reflexo" placeholder="Se és calmo, o teu Reflexo é violento. Se és generoso, é ganancioso…">${esc(S.reflexo)}</textarea></label>`}
  </div>`;
}

/* ---- A Ficha ---- */
function meter(tipo, nome, max, cur, extra = '') {
  const v = cur == null ? max : Math.min(cur, max), pct = max ? Math.max(0, Math.min(100, v / max * 100)) : 0;
  return `<div class="meter ${tipo}"><div class="m-h"><b>${nome}</b><span><i>${v}</i> / ${max}</span></div><div class="m-bar"><i style="width:${pct}%"></i></div>
    <div class="m-b"><button data-act="cur" data-t="${tipo}" data-d="-5" aria-label="menos 5">−5</button><button data-act="cur" data-t="${tipo}" data-d="-1" aria-label="menos 1">−1</button><button data-act="cur" data-t="${tipo}" data-d="1" aria-label="mais 1">+1</button><button data-act="cur" data-t="${tipo}" data-d="5" aria-label="mais 5">+5</button><button data-act="cur" data-t="${tipo}" data-d="max" class="mx">Máx</button></div>${extra}</div>`;
}
function stepFicha() {
  const c = compute(S), r = getRaca(S), v = getVar(S), f = c.f, para = document.body.classList.contains('para'), t = S.truque;
  const pass = [].concat(r && r.passivas || [], v && v.passivas || []);
  const cur = (k, max) => S.cur[k] == null ? max : Math.min(S.cur[k], max);
  const karma = Math.max(1, Math.min(6, S.cur.karma || 1));
  const apts = APTIDOES.filter(a => (S.apt[a.id] || 0) > 0);
  return `<div class="dossier" id="sheet">
   <div class="d-head"><div class="d-av"><span>${esc((S.nome.trim()[0] || '?').toUpperCase())}</span></div>
     <div class="d-main"><h2>${esc(S.nome || 'Sem nome')}</h2><div class="d-grid">
       <div><small>Raça</small><b>${esc(r ? r.nome + (v ? ' · ' + v.nome : '') : '—')}</b></div><div><small>Nível</small><b>${c.nv.n} · ${c.nv.titulo}</b></div>
       <div><small>Antecedente</small><b>${esc(S.antecedente.nome || '—')}</b></div><div><small>Idade</small><b>${esc(S.idade || '—')}</b></div><div><small>Jogador</small><b>${esc(S.jogador || '—')}</b></div></div></div>
     <div class="d-actions"><button class="btn sm ghost" data-act="mirror"><span>${para ? 'Voltar ao mundo' : 'Atravessar o espelho'}</span></button></div></div>
   <div class="d-cols"><div class="d-col">
     <div class="blk"><h4>${para ? 'Paralelo' : 'Mundo'} <span class="tag">${para ? 'Vida convertida em Sanidade' : 'Vida'}</span></h4>
       ${para ? meter('ps', 'Sanidade (PS)', c.ps, cur('ps', c.ps)) : meter('vida', 'Vida', c.vida, cur('vida', c.vida))}
       ${meter('foco', 'Foco', c.foco, cur('foco', c.foco))}${para ? `<p class="muted sm">Mão de cartas: <b>${f.VON}</b>. A carta substitui o dado de atributo (Ás 1 … Rei 13) e o filtro usa naipes. Falhar com carta vermelha agrava a consequência. Sanidade a 0: todas as aptidões descem um degrau.</p>` : ''}</div>
     <div class="core"><div class="cb"><small>Defesa</small><b>${c.defesa}</b></div><div class="cb"><small>Carga</small><b>${c.peso}<em>/${c.carga}</em></b></div><div class="cb"><small>Deslocamento</small><b>${c.desloc}<em> m</em></b></div><div class="cb"><small>Dano extra</small><b>${c.nv.extra ? '+' + c.nv.extra : '—'}</b></div></div>
     <div class="blk"><h4>Karma</h4><div class="karma">${[1, 2, 3, 4, 5, 6].map(n => `<button class="kb ${n <= karma ? 'on' : ''} ${n === karma ? 'cur' : ''}" data-act="karma" data-v="${n}">${n}</button>`).join('')}</div>
       <p class="muted sm"><b>Karma ${karma}:</b> ${KARMA[karma - 1][1]}</p></div>
     <div class="blk"><h4>Atributos</h4><div class="attrs5" style="grid-template-columns:repeat(4,1fr)">${ATRIBUTOS.map(a => `<div class="at"><small>${a.abv}</small><b>${c.d[a.key]}</b></div>`).join('')}</div></div>
     <div class="blk"><h4>Aptidões</h4>${apts.length ? `<div class="aptlist">${apts.map(a => `<div class="al"><span>${a.nome}<small>${a.attr}</small></span><b>${DADOS[S.apt[a.id] - 1]}${para ? ' · ' + naipes(S.apt[a.id]) + '♠' : ''}</b></div>`).join('')}</div>` : '<p class="muted sm">—</p>'}
       <p class="muted sm">Teste: dado de atributo contra a DT; o dado de aptidão tem de dar 4+ (filtro). Sem treino: sem filtro, DT +3.</p></div>
   </div><div class="d-col">
     ${semTruque(S) ? '<div class="blk"><h4>Truque</h4><p class="muted sm">Android Puro: sem Truque e sem Reflexo.</p></div>' : `<div class="playcard"><span class="pc-i tl">♠<b>${esc((t.tipos[0] || '?')[0])}</b></span><span class="pc-i br">♠<b>${esc((t.tipos[0] || '?')[0])}</b></span>
       <h3>${esc(t.nome || 'Truque sem nome')}</h3><p class="pc-t">${esc(t.tipos.join(' / ') || '—')} · ${(+t.custo || 0) + (t.tipos.length === 2 ? 1 : 0)} Foco · dado ${c.dadoT}</p>
       ${t.desc ? `<p>${esc(t.desc)}</p>` : ''}<dl><dt>Condição</dt><dd>${esc(t.cond || '—')}</dd><dt>Marca</dt><dd>${esc(t.marca || '—')}</dd>
       <dt>Fraquezas</dt><dd><ul>${t.fraqs.filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul></dd>
       ${t.trocs.filter(x => x.trim()).length ? `<dt>Trocadilhos</dt><dd><ul>${t.trocs.filter(x => x.trim()).map(x => `<li>${esc(x)}</li>`).join('')}</ul></dd>` : ''}${t.inv.trim() ? `<dt>Versão invertida (Reflexo)</dt><dd>${esc(t.inv)}</dd>` : ''}</dl></div>`}
     <div class="blk"><h4>Passivas</h4>${pass.length ? pass.map(passivaHTML).join('') : '<p class="muted sm">—</p>'}</div>
     <div class="blk"><h4>Armas</h4>${S.armas.length ? `<table class="wtab"><thead><tr><th>Arma</th><th>Dano</th><th>Visceral</th></tr></thead><tbody>${S.armas.map(a => { const m = (a.kind === 'ranged' ? RANGED : MELEE).find(x => x.tam === a.tam); const u = usoArma(a); const ex = c.nv.extra ? ' +' + c.nv.extra : ''; return `<tr><td><b>${esc(a.nome || a.tam)}</b><small>${a.kind === 'ranged' ? 'Distância' : 'Corpo a corpo'} · ${a.tam} · ${u}</small></td><td class="dmg">${m.dado}${sg(f[u])}${ex}</td><td class="dmg">×1,5</td></tr>`; }).join('')}</tbody></table>` : '<p class="muted sm">—</p>'}
       <p class="muted sm">Proteção: <b>${c.prot ? c.prot.nome + ' · redução ' + c.prot.red + ' · Defesa +' + c.prot.def : '—'}</b>. A tua Defesa é a DT do ataque contra ti.</p></div>
     <div class="blk"><h4>Itens</h4>${S.itens.length ? `<ul class="explist">${S.itens.map(i => `<li><span>${esc(i.nome || '—')}</span><b>${esc(i.peso || 0)}</b></li>`).join('')}</ul>` : '<p class="muted sm">—</p>'}</div>
   </div></div>
   <div class="d-cols"><div class="blk"><h4>História</h4><p class="pre">${esc(S.historia) || '—'}</p></div><div class="blk"><h4>Aparência e Personalidade</h4><p class="pre">${esc([S.aparencia, S.personalidade].filter(Boolean).join('\n\n')) || '—'}</p>${!semTruque(S) && S.reflexo ? `<h5>Reflexo</h5><p class="pre">${esc(S.reflexo)}</p>` : ''}</div></div>
   <div class="fx-act"><button class="btn" data-act="export" data-id="${esc(S.id)}"><span>Exportar JSON</span></button><button class="btn ghost" data-act="print"><span>Imprimir</span></button></div></div>`;
}

/* ---------- eventos ---------- */
function setPath(o, path, v) { const k = path.split('.'); let t = o; for (let i = 0; i < k.length - 1; i++) { if (t[k[i]] == null) t[k[i]] = {}; t = t[k[i]]; } t[k[k.length - 1]] = v; }
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act, v = b.dataset.v, i = b.dataset.i != null ? +b.dataset.i : null;
  switch (act) {
    case 'nova': return novaFicha();
    case 'abrir': return openFicha(b.dataset.id);
    case 'apagar': if (confirm('Apagar esta ficha?')) { saveAll(loadAll().filter(f => f.id !== b.dataset.id)); renderList(); } return;
    case 'export': { const id = b.dataset.id, rec = loadAll().find(f => f.id === id); download((rec ? migrate(rec.raw).nome || 'ficha' : S.nome || 'ficha').replace(/\W+/g, '_') + '.rm.json', JSON.stringify(rec ? rec.raw : S, null, 1)); return; }
    case 'importar': return $('file-import').click();
    case 'sair': return sair();
    case 'goto': S.step = i; mount(); window.scrollTo(0, 0); return;
    case 'next': S.step = Math.min(FICHA, S.step + 1); mount(); window.scrollTo(0, 0); return;
    case 'prev': S.step = Math.max(0, S.step - 1); mount(); window.scrollTo(0, 0); return;
    case 'mirror': document.body.classList.toggle('para'); $('mirror-top').classList.toggle('on', document.body.classList.contains('para')); mount(); return;
    case 'print': return window.print();
    case 'raca': S.raca = v; if (v !== 'android') S.android = ''; break;
    case 'android': S.android = v; break;
    case 'ante': { const x = ANTECEDENTES.find(a => a.nome === v); if (x) { S.antecedente = { nome: x.nome, apt: x.apt, apt2: x.apt2, desc: x.desc }; if (!Object.keys(S.apt).length) { S.apt[x.apt] = 3; if (x.apt2 !== x.apt) S.apt[x.apt2] = 1; } } break; }
    case 'attr-inc': S.attrs[v] = (+S.attrs[v] || 0) + 1; break;
    case 'attr-dec': S.attrs[v] = Math.max(0, (+S.attrs[v] || 0) - 1); break;
    case 'apt': { const id = b.dataset.id, val = +v, c = compute(S), now = S.apt[id] || 0; if (c.aptGasto - now + val > c.aptPts) { flash('Sem pontos de aptidão suficientes.'); return; } if (val === 0) delete S.apt[id]; else S.apt[id] = val; break; }
    case 'truque-ex': { const x = TRUQUES_EX[i]; S.truque.nome = x.nome; S.truque.tipos = x.tipos.slice(0, 2); S.truque.desc = x.desc; S.truque.cond = x.cond; S.truque.custo = x.custo; S.truque.fraqs[0] = x.fraq; break; }
    case 'tipo': { const t = S.truque.tipos, k = t.indexOf(v); if (k >= 0) t.splice(k, 1); else if (t.length < 2) t.push(v); else { t.shift(); t.push(v); } break; }
    case 'fraq-add': S.truque.fraqs.push(''); break;
    case 'fraq-rm': S.truque.fraqs.splice(i, 1); break;
    case 'troc-add': S.truque.trocs.push(''); break;
    case 'troc-rm': S.truque.trocs.splice(i, 1); break;
    case 'arma-rm': S.armas.splice(i, 1); break;
    case 'prot': S.protecao = S.protecao === v ? '' : v; break;
    case 'item-add': S.itens.push({ nome: '', peso: 1 }); break;
    case 'item-rm': S.itens.splice(i, 1); break;
    case 'karma': S.cur.karma = +v; break;
    case 'cur': { const c = compute(S), t = b.dataset.t, d = b.dataset.d, max = { vida: c.vida, foco: c.foco, ps: c.ps }[t], now = S.cur[t] == null ? max : S.cur[t]; S.cur[t] = d === 'max' ? max : Math.max(0, Math.min(max, now + (+d))); break; }
    default: return;
  }
  mount();
});
let flashT = null;
function flash(msg) { const f = $('flash'); f.textContent = msg; f.classList.add('on'); clearTimeout(flashT); flashT = setTimeout(() => f.classList.remove('on'), 2200); }
function onField(e, final) {
  const el = e.target.closest('[data-p]'); if (!el) return;
  let val = el.value; if (el.hasAttribute('data-num')) val = val === '' ? 0 : Number(val);
  if (el.dataset.p === 'nivel') { setPath(S, 'nivel', +val); }
  else if (/^armas\.\d+\.fogoSel$/.test(el.dataset.p)) { S.armas[+el.dataset.p.split('.')[1]].fogo = val === '1'; }
  else setPath(S, el.dataset.p, val);
  if (el.hasAttribute('data-re') && final) { mount(); return; }
  refreshChrome();
}
document.addEventListener('input', (e) => { if (!e.target.matches('select')) onField(e, false); });
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('select[data-act-change="arma-add-melee"]') && t.value) { S.armas.push({ kind: 'melee', tam: t.value, nome: '', uso: 'FOR' }); mount(); return; }
  if (t.matches('select[data-act-change="arma-add-ranged"]') && t.value) { S.armas.push({ kind: 'ranged', tam: t.value, nome: '', fogo: false }); mount(); return; }
  if (t.matches('select[data-act-change="item-cat"]') && t.value !== '') { const x = ITENS_CAT[+t.value]; S.itens.push({ nome: x.nome, peso: 1, c: x.c }); mount(); return; }
  if (t.matches('#file-import')) {
    const f = t.files[0]; if (!f) return;
    f.text().then(x => { try { const s = migrate(JSON.parse(x)); s.id = 'rm_' + Date.now(); const l = loadAll(); l.push({ id: s.id, raw: s }); saveAll(l); renderList(); } catch (er) { alert('Ficheiro inválido.'); } });
    t.value = ''; return;
  }
  if (t.matches('select[data-p]')) onField(e, true);
});
window.addEventListener('DOMContentLoaded', () => { showView('list'); });
window.addEventListener('beforeunload', () => { clearTimeout(saveT); if (!$('view-editor').hidden) autosave(); });
