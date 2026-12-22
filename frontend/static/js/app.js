/* ─── AutomataLab — app.js ──────────────────────────────────────────────── */

// URL base da API: usa o mesmo origin do navegador (funciona em qualquer porta/host)
const API = `${window.location.origin}/api`;

// ─── Navegação por abas principais ──────────────────────────────────────────
const MAIN_TABS = ['tab-conversoes', 'tab-simulate', 'tab-pipeline'];

function showMainTab(tabId) {
  MAIN_TABS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = (id === tabId) ? 'block' : 'none';
  });
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', `tab-${b.dataset.tab}` === tabId);
  });
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => showMainTab(`tab-${btn.dataset.tab}`));
});

showMainTab('tab-conversoes');

// ─── Seletor de conversões (AFN/AFD/GR) ─────────────────────────────────────
document.querySelectorAll('.conv-btn[data-conv]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.conv-btn[data-conv]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.conv-panel').forEach(p => {
      p.classList.remove('active');
      p.classList.add('hidden');
    });
    btn.classList.add('active');
    const panel = document.getElementById(`panel-${btn.dataset.conv}`);
    if (panel) { panel.classList.remove('hidden'); panel.classList.add('active'); }
  });
});

// ─── Toast ───────────────────────────────────────────────────────────────────
function toast(msg, type = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  setTimeout(() => el.classList.remove('show'), 3500);
}

// ─── Validação de campos ─────────────────────────────────────────────────────
function validateField(id, condition, errMsg) {
  const el = document.getElementById(id);
  if (!el) return true;
  if (condition) {
    el.classList.remove('field-error'); el.classList.add('field-ok');
    return true;
  } else {
    el.classList.add('field-error'); el.classList.remove('field-ok');
    if (errMsg) toast(errMsg, 'error');
    return false;
  }
}

function clearFieldStates(...ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('field-error', 'field-ok'); }
  });
}

function validateNFAFields(prefix) {
  const states   = document.getElementById(`${prefix}-states`).value.trim();
  const alphabet = document.getElementById(`${prefix}-alphabet`).value.trim();
  const initial  = document.getElementById(`${prefix}-initial`).value.trim();
  const trans    = document.getElementById(`${prefix}-transitions`).value.trim();

  let ok = true;
  ok = validateField(`${prefix}-states`,   !!states,   'Informe os estados do autômato.') && ok;
  ok = validateField(`${prefix}-alphabet`, !!alphabet, 'Informe o alfabeto.') && ok;
  ok = validateField(`${prefix}-initial`,  !!initial,  'Informe o estado inicial.') && ok;
  ok = validateField(`${prefix}-transitions`, !!trans, 'Informe pelo menos uma transição.') && ok;

  if (ok && initial) {
    const stateList = states.split(',').map(s => s.trim()).filter(Boolean);
    if (!stateList.includes(initial.trim())) {
      validateField(`${prefix}-initial`, false, `Estado inicial '${initial}' não está na lista de estados.`);
      ok = false;
    }
  }
  return ok;
}

function validateDFAFields(prefix) {
  return validateNFAFields(prefix); // mesma lógica
}

function validateGRFields(prefix) {
  const vars  = document.getElementById(`${prefix}-vars`).value.trim();
  const terms = document.getElementById(`${prefix}-terminals`).value.trim();
  const start = document.getElementById(`${prefix}-start`).value.trim();
  const prods = document.getElementById(`${prefix}-productions`).value.trim();

  let ok = true;
  ok = validateField(`${prefix}-vars`,        !!vars,  'Informe as variáveis da gramática.') && ok;
  ok = validateField(`${prefix}-terminals`,   !!terms, 'Informe os terminais da gramática.') && ok;
  ok = validateField(`${prefix}-start`,       !!start, 'Informe o símbolo inicial.') && ok;
  ok = validateField(`${prefix}-productions`, !!prods, 'Informe as produções da gramática.') && ok;

  if (ok && start) {
    const varList = vars.split(',').map(v => v.trim()).filter(Boolean);
    if (!varList.includes(start.trim())) {
      validateField(`${prefix}-start`, false, `Símbolo inicial '${start}' não está nas variáveis.`);
      ok = false;
    }
  }
  return ok;
}

// ─── Helpers de parse ────────────────────────────────────────────────────────
function parseList(str) {
  return str.split(',').map(s => s.trim()).filter(Boolean);
}

function parseTransitionsNFA(str) {
  const transitions = {};
  str.split('\n').forEach(line => {
    line = line.trim();
    if (!line) return;
    const [lhs, rhs] = line.split('=');
    if (!lhs || rhs === undefined) return;
    const parts  = lhs.split(',');
    const state  = parts[0].trim();
    const symbol = parts.slice(1).join(',').trim();
    const dests  = rhs.split(',').map(s => s.trim()).filter(Boolean);
    transitions[`${state},${symbol}`] = dests;
  });
  return transitions;
}

function parseTransitionsDFA(str) {
  const transitions = {};
  str.split('\n').forEach(line => {
    line = line.trim();
    if (!line) return;
    const [lhs, rhs] = line.split('=');
    if (!lhs || rhs === undefined) return;
    const parts  = lhs.split(',');
    const state  = parts[0].trim();
    const symbol = parts.slice(1).join(',').trim();
    transitions[`${state},${symbol}`] = rhs.trim();
  });
  return transitions;
}

function buildNFAPayload(prefix) {
  return {
    states:        parseList(document.getElementById(`${prefix}-states`).value),
    alphabet:      parseList(document.getElementById(`${prefix}-alphabet`).value),
    initial_state: document.getElementById(`${prefix}-initial`).value.trim(),
    accept_states: parseList(document.getElementById(`${prefix}-accept`).value),
    transitions:   parseTransitionsNFA(document.getElementById(`${prefix}-transitions`).value)
  };
}

function buildDFAPayload(prefix) {
  return {
    states:        parseList(document.getElementById(`${prefix}-states`).value),
    alphabet:      parseList(document.getElementById(`${prefix}-alphabet`).value),
    initial_state: document.getElementById(`${prefix}-initial`).value.trim(),
    accept_states: parseList(document.getElementById(`${prefix}-accept`).value),
    transitions:   parseTransitionsDFA(document.getElementById(`${prefix}-transitions`).value)
  };
}

function buildGRPayload(prefix) {
  const prodLines = document.getElementById(`${prefix}-productions`).value.split('\n');
  const productions = {};
  prodLines.forEach(line => {
    line = line.trim();
    if (!line) return;
    const [lhs, rhs] = line.split('=');
    if (!lhs || !rhs) return;
    const v = lhs.trim();
    if (!productions[v]) productions[v] = [];
    productions[v].push(rhs.trim());
  });
  return {
    variables:    parseList(document.getElementById(`${prefix}-vars`).value),
    terminals:    parseList(document.getElementById(`${prefix}-terminals`).value),
    start_symbol: document.getElementById(`${prefix}-start`).value.trim(),
    productions
  };
}

// ─── Renderização de AFD (texto + tabela) ────────────────────────────────────
function renderDFA(dfa, boxId, tableWrapId) {
  const box = document.getElementById(boxId);
  let text = `Estados: ${[...dfa.states].sort().join(', ')}\n`;
  text += `Alfabeto: ${[...dfa.alphabet].sort().join(', ')}\n`;
  text += `Inicial: ${dfa.initial_state}\n`;
  text += `Aceitação: ${[...dfa.accept_states].sort().join(', ') || '(nenhum)'}\n`;
  text += `\nTransições:\n`;
  Object.entries(dfa.transitions).sort().forEach(([key, val]) => {
    text += `  ${key} → ${val}\n`;
  });
  box.textContent = text;
  if (tableWrapId) renderTransitionTable(dfa, tableWrapId);
}

function renderTransitionTable(dfa, wrapId) {
  const wrap = document.getElementById(wrapId);
  if (!wrap) return;
  const syms   = [...dfa.alphabet].sort();
  const states = [...dfa.states].sort();
  let html = '<div class="trans-table-wrap"><table><thead><tr><th>Estado</th>';
  syms.forEach(s => html += `<th>${s || 'ε'}</th>`);
  html += '</tr></thead><tbody>';
  states.forEach(state => {
    const isInit   = state === dfa.initial_state;
    const isAccept = [...(dfa.accept_states || [])].includes(state);
    const label    = `${isInit ? '→ ' : ''}${isAccept ? '* ' : ''}${state}`;
    html += `<tr><td class="${isAccept ? 'accept-state' : ''} ${isInit ? 'init-state' : ''}">${label}</td>`;
    syms.forEach(sym => {
      const tgt = dfa.transitions[`${state},${sym}`] || '—';
      html += `<td>${tgt}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  wrap.innerHTML = html;
}

// ─────────────────────────────────────────────────────────────────────────────
// DIAGRAMA SVG — versão corrigida sem sobreposição de labels/setas
// ─────────────────────────────────────────────────────────────────────────────

function computePositions(states, initial, n) {
  // Estado inicial sempre o primeiro, depois por ordem
  const ordered = [initial, ...states.filter(s => s !== initial)];
  const positions = {};

  if (n === 1) {
    positions[ordered[0]] = { x: 200, y: 180 };
  } else if (n <= 4) {
    // linha horizontal com gap generoso
    const GAP = 230;
    const startX = 130;
    ordered.forEach((s, i) => { positions[s] = { x: startX + i * GAP, y: 180 }; });
  } else if (n <= 7) {
    // duas linhas
    const cols = Math.ceil(n / 2);
    const GAP  = 220;
    ordered.forEach((s, i) => {
      positions[s] = {
        x: 140 + (i % cols) * GAP,
        y: 140 + Math.floor(i / cols) * 240
      };
    });
  } else {
    // círculo — mais estados = raio maior
    const cx  = 360;
    const cy  = 300;
    const rad = Math.min(260, 100 + n * 20);
    ordered.forEach((s, i) => {
      const a = (2 * Math.PI * i / n) - Math.PI / 2;
      positions[s] = {
        x: cx + rad * Math.cos(a),
        y: cy + rad * Math.sin(a)
      };
    });
  }
  return positions;
}

function renderAutomataDiagram(automata, containerId, isNFA = false) {
  _drawDiagram(automata, containerId, isNFA, null);
}

function renderAutomataDiagramHighlighted(automata, highlightState, containerId, isNFA) {
  _drawDiagram(automata, containerId, isNFA, highlightState);
}

function _drawDiagram(automata, containerId, isNFA, highlightState) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const states  = [...(automata.states || [])].sort();
  const accept  = new Set(automata.accept_states || []);
  const initial = automata.initial_state;
  const trans   = automata.transitions || {};
  const n       = states.length;
  const R       = 34;  // raio do círculo do estado

  if (n === 0) { container.innerHTML = ''; container.classList.add('hidden'); return; }

  const positions = computePositions(states, initial, n);

  const palette = ['#43C6AC','#6C63FF','#F7971E','#f953c6','#4facfe','#f5af19','#43e97b','#fa709a','#a18cd1','#fd7b6f'];
  const colorOf = {};
  states.forEach((s, i) => { colorOf[s] = palette[i % palette.length]; });

  // ── Agrupa transições por (from, to) para evitar labels duplicados ──
  const knownAlpha = [...(automata.alphabet || [])].sort((a, b) => b.length - a.length);
  const edges = {};
  Object.entries(trans).forEach(([key, val]) => {
    let from = null, symbol = 'ε';
    for (const sym of knownAlpha) {
      if (sym !== '' && key.endsWith(',' + sym)) {
        from   = key.slice(0, key.length - sym.length - 1);
        symbol = sym;
        break;
      }
    }
    if (from === null) {
      const ci = key.lastIndexOf(',');
      from   = ci >= 0 ? key.slice(0, ci) : key;
      symbol = ci >= 0 ? (key.slice(ci + 1) || 'ε') : 'ε';
    }
    const targets = isNFA ? (Array.isArray(val) ? val : [val]) : [val];
    targets.forEach(to => {
      if (!to) return;
      const k = `${from}|||${to}`;
      if (!edges[k]) edges[k] = { from, to, labels: [] };
      if (!edges[k].labels.includes(symbol)) edges[k].labels.push(symbol);
    });
  });

  // ── Dimensões do SVG ──
  const xs   = Object.values(positions).map(p => p.x);
  const ys   = Object.values(positions).map(p => p.y);
  const pad  = 80;
  const svgW = Math.max(560, Math.max(...xs) + R + pad);
  const svgH = Math.max(300, Math.max(...ys) + R + pad + 30);

  // ── ID único para markers ──
  const uid = containerId.replace(/[^a-zA-Z0-9]/g, '_') + '_' + Date.now();

  // ── DEFS: markers e filtros ──
  const allColors = new Set([...Object.values(colorOf), '#999']);
  let defs = '<defs>';
  allColors.forEach(c => {
    const mid = `arr_${uid}_${c.replace(/[^a-zA-Z0-9]/g, '')}`;
    defs += `<marker id="${mid}" viewBox="0 0 10 7" refX="8" refY="3.5"
      markerWidth="7" markerHeight="5" orient="auto" markerUnits="userSpaceOnUse">
      <path d="M 0 0 L 10 3.5 L 0 7 z" fill="${c}"/>
    </marker>`;
  });
  defs += `<filter id="lbl_shadow_${uid}" x="-20%" y="-40%" width="140%" height="180%">
    <feDropShadow dx="0" dy="1" stdDeviation="2" flood-color="#000" flood-opacity="0.55"/>
  </filter>`;
  defs += `<filter id="glow_${uid}">
    <feGaussianBlur stdDeviation="4" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`;
  defs += '</defs>';

  const getMid = c => `arr_${uid}_${c.replace(/[^a-zA-Z0-9]/g, '')}`;

  let svgPaths  = '';   // setas (atrás dos nós)
  let svgLabels = '';   // labels das arestas (acima das setas)
  let svgNodes  = '';   // nós (na frente de tudo)

  // ── Seta de início ──
  if (positions[initial]) {
    const p  = positions[initial];
    const c  = '#999';
    const x2 = p.x - R - 4;
    const x1 = x2 - 46;
    svgPaths += `<line x1="${x1}" y1="${p.y}" x2="${x2}" y2="${p.y}"
      stroke="${c}" stroke-width="2"
      marker-end="url(#${getMid(c)})"/>`;
    svgLabels += `<text x="${x1}" y="${p.y - 9}" font-size="10" fill="${c}"
      text-anchor="start" font-family="monospace">início</text>`;
  }

  // ── Arestas ──
  Object.values(edges).forEach(edge => {
    const { from, to, labels } = edge;
    const pf = positions[from], pt = positions[to];
    if (!pf || !pt) return;

    const c     = colorOf[from] || '#6C63FF';
    const label = labels.slice().sort().join(', ');

    if (from === to) {
      // ── Self-loop: arco acima do estado ──
      const lx   = pf.x;
      const loopH = 55; // altura do loop
      const cpY  = pf.y - R - loopH;
      const sx   = pf.x - 18, sy = pf.y - R + 4;
      const ex   = pf.x + 18, ey = pf.y - R + 4;
      svgPaths += `<path d="M${sx},${sy} C${sx-20},${cpY} ${ex+20},${cpY} ${ex},${ey}"
        fill="none" stroke="${c}" stroke-width="2"
        marker-end="url(#${getMid(c)})"/>`;
      // label centralizado acima do loop com fundo
      const ly = cpY - 14;
      svgLabels += labelBox(lx, ly, label, c, uid);

    } else {
      // ── Aresta entre estados distintos ──
      const dx   = pt.x - pf.x, dy = pt.y - pf.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      const ux   = dx / dist, uy = dy / dist;
      const nx   = -uy, ny = ux;   // normal à aresta

      const hasBidi = !!edges[`${to}|||${from}`];
      
      // CORREÇÃO: Usamos sempre um valor positivo para o offset.
      // O vetor normal (nx, ny) já cuida de espelhar as setas.
      const off = hasBidi ? 16 : 0;

      // Pontos na borda dos círculos
      const sx = pf.x + ux * R + nx * off;
      const sy = pf.y + uy * R + ny * off;
      
      // Ponta chega exatamente na borda do círculo destino
      const ex = pt.x - ux * (R + 8) + nx * off;
      const ey = pt.y - uy * (R + 8) + ny * off;

      let pathD, lx, ly;

      if (hasBidi) {
        // Curva: afasta a linha para fora criando a "barriga" da seta
        const bulge = 35;
        const cpx   = (sx + ex) / 2 + nx * bulge;
        const cpy   = (sy + ey) / 2 + ny * bulge;
        pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cpx.toFixed(1)},${cpy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
        
        // Coloca o texto bem no centro e fora da curva
        lx = (sx + ex) / 2 + nx * (bulge + 15);
        ly = (sy + ey) / 2 + ny * (bulge + 15);
      } else {
        pathD = `M${sx.toFixed(1)},${sy.toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}`;
        // Label perpendicular à aresta, 24px acima da linha
        lx = (sx + ex) / 2 + nx * 24;
        ly = (sy + ey) / 2 + ny * 24;
      }

      svgPaths += `<path d="${pathD}" fill="none" stroke="${c}"
        stroke-width="2" marker-end="url(#${getMid(c)})"/>`;
      svgLabels += labelBox(lx, ly, label, c, uid);
    }
  });

  // ── Nós (renderizados por cima das setas) ──
  states.forEach(s => {
    const p      = positions[s];
    const isAcc  = accept.has(s);
    const isInit = s === initial;
    const c      = colorOf[s];
    const isHigh = s === highlightState;

    if (isHigh) {
      svgNodes += `<circle cx="${p.x}" cy="${p.y}" r="${R+16}" fill="gold" opacity=".12" filter="url(#glow_${uid})"/>`;
      svgNodes += `<circle cx="${p.x}" cy="${p.y}" r="${R+7}" fill="none" stroke="gold" stroke-width="2.5" opacity=".7"/>`;
    } else {
      svgNodes += `<circle cx="${p.x}" cy="${p.y}" r="${R+7}" fill="${c}" opacity=".08"/>`;
    }
    if (isAcc) {
      svgNodes += `<circle cx="${p.x}" cy="${p.y}" r="${R+3}" fill="none"
        stroke="${isHigh ? 'gold' : c}" stroke-width="2" opacity=".6"/>`;
    }
    svgNodes += `<circle cx="${p.x}" cy="${p.y}" r="${R}" fill="#13161e"
      stroke="${isHigh ? 'gold' : c}" stroke-width="2.5"/>`;

    // Texto do estado — tamanho adaptativo
    const fs = s.length > 9 ? '7' : s.length > 6 ? '8.5' : s.length > 4 ? '10' : '12';
    svgNodes += `<text x="${p.x}" y="${p.y}" text-anchor="middle" dominant-baseline="middle"
      font-size="${fs}" fill="${isHigh ? '#FFD700' : c}"
      font-family="JetBrains Mono, monospace" font-weight="700">${s}</text>`;

    // Anotações abaixo do estado
    let by = p.y + R + 15;
    if (isInit) {
      svgNodes += `<text x="${p.x}" y="${by}" text-anchor="middle" font-size="9"
        fill="${c}" font-family="monospace" opacity=".65">▸ inicial</text>`;
      by += 13;
    }
    if (isAcc) {
      svgNodes += `<text x="${p.x}" y="${by}" text-anchor="middle" font-size="9"
        fill="${c}" font-family="monospace" opacity=".65">★ aceite</text>`;
    }
  });

  // Ordem de render: setas → labels → nós (nós ficam na frente)
  const svgContent = defs + svgPaths + svgLabels + svgNodes;

  container.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 ${svgW} ${svgH}"
    style="width:100%;height:auto;display:block;margin:0 auto;overflow:visible">
    ${svgContent}
  </svg>`;
  container.classList.remove('hidden');
}

/**
 * Caixa com fundo para o label da aresta — evita sobreposição com outras setas.
 * Usa filtro de sombra para legibilidade sobre qualquer fundo.
 */
function labelBox(x, y, text, color, uid) {
  // Largura proporcional ao texto
  const charW = 7.8;
  const padH  = 10;
  const padV  = 5;
  const w     = Math.max(text.length * charW + padH * 2, 22);
  const h     = 19;
  const rx    = x - w / 2;
  const ry    = y - h / 2;
  const filterId = uid ? `lbl_shadow_${uid}` : '';
  const filterAttr = filterId ? `filter="url(#${filterId})"` : '';
  return `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}"
      width="${w.toFixed(1)}" height="${h}" rx="4"
      fill="#181b23" stroke="${color}" stroke-width="1.3" opacity="1"
      ${filterAttr}/>
    <text x="${x.toFixed(1)}" y="${y.toFixed(1)}"
      text-anchor="middle" dominant-baseline="middle"
      font-size="12" fill="${color}"
      font-family="JetBrains Mono, monospace" font-weight="700">${text}</text>`;
}

// ─── API helper ──────────────────────────────────────────────────────────────
async function apiCall(endpoint, payload) {
  const res = await fetch(`${API}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

// ─── AFN → AFD ───────────────────────────────────────────────────────────────
async function convertNFAtoDFA() {
  if (!validateNFAFields('nfa')) return;
  try {
    const payload = buildNFAPayload('nfa');
    const data    = await apiCall('nfa-to-dfa', payload);
    if (!data.success) { toast(data.error, 'error'); return; }
    renderDFA(data.dfa, 'nfa-result', 'nfa-table-wrap');
    renderAutomataDiagram(data.dfa, 'nfa-diagram', false);
    toast('AFN convertido para AFD!', 'success');
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadNFAExample() {
  document.getElementById('nfa-states').value      = 'q0, q1, q2';
  document.getElementById('nfa-alphabet').value    = 'a, b';
  document.getElementById('nfa-initial').value     = 'q0';
  document.getElementById('nfa-accept').value      = 'q2';
  document.getElementById('nfa-transitions').value = 'q0,a=q0,q1\nq0,b=q0\nq1,b=q2';
  clearFieldStates('nfa-states','nfa-alphabet','nfa-initial','nfa-accept','nfa-transitions');
}

// ─── GR → AFN ────────────────────────────────────────────────────────────────
async function grToNFA() {
  if (!validateGRFields('gr')) return;
  try {
    const payload = buildGRPayload('gr');
    const data    = await apiCall('gr-to-nfa', payload);
    if (!data.success) { toast(data.error, 'error'); return; }
    const nfa = data.nfa;
    let text = `Estados: ${nfa.states.join(', ')}\n`;
    text += `Alfabeto: ${nfa.alphabet.join(', ')}\n`;
    text += `Inicial: ${nfa.initial_state}\n`;
    text += `Aceitação: ${nfa.accept_states.join(', ')}\n\nTransições:\n`;
    Object.entries(nfa.transitions).sort().forEach(([k, v]) => {
      text += `  ${k} → ${Array.isArray(v) ? v.join(', ') : v}\n`;
    });
    document.getElementById('gr-result').textContent = text;
    renderAutomataDiagram(nfa, 'gr-nfa-diagram', true);
    toast('GR convertida para AFN!', 'success');
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadGRExample() {
  document.getElementById('gr-vars').value       = 'S, A';
  document.getElementById('gr-terminals').value  = 'a, b';
  document.getElementById('gr-start').value      = 'S';
  document.getElementById('gr-productions').value = 'S=aA\nS=b\nA=bS\nA=ε';
  clearFieldStates('gr-vars','gr-terminals','gr-start','gr-productions');
}

// ─── GR → AFD ────────────────────────────────────────────────────────────────
async function grToAFD() {
  if (!validateGRFields('gr2')) return;
  try {
    const payload = buildGRPayload('gr2');
    // GR → AFN → AFD
    const nfaData = await apiCall('gr-to-nfa', payload);
    if (!nfaData.success) { toast(nfaData.error, 'error'); return; }
    const dfaData = await apiCall('nfa-to-dfa', nfaData.nfa);
    if (!dfaData.success) { toast(dfaData.error, 'error'); return; }
    renderDFA(dfaData.dfa, 'gr2-result', 'gr2-table-wrap');
    renderAutomataDiagram(dfaData.dfa, 'gr2-diagram', false);
    toast('GR convertida para AFD!', 'success');
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadGR2Example() {
  document.getElementById('gr2-vars').value        = 'S, A';
  document.getElementById('gr2-terminals').value   = 'a, b';
  document.getElementById('gr2-start').value       = 'S';
  document.getElementById('gr2-productions').value = 'S=aA\nS=b\nA=bS\nA=ε';
  clearFieldStates('gr2-vars','gr2-terminals','gr2-start','gr2-productions');
}

// ─── AFD → GR ────────────────────────────────────────────────────────────────
async function dfaToGR() {
  if (!validateDFAFields('dfa-gr')) return;
  try {
    const payload = buildDFAPayload('dfa-gr');
    const data    = await apiCall('dfa-to-gr', payload);
    if (!data.success) { toast(data.error, 'error'); return; }
    const gr = data.grammar;
    let text = `Variáveis: ${gr.variables.join(', ')}\n`;
    text += `Terminais: ${gr.terminals.join(', ')}\n`;
    text += `Inicial: ${gr.start_symbol}\n\nProduções:\n`;
    Object.entries(gr.productions).sort().forEach(([v, prods]) => {
      text += `  ${v} → ${prods.join(' | ')}\n`;
    });
    document.getElementById('dfa-gr-result').textContent = text;
    toast('AFD convertido para GR!', 'success');
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadDFAGRExample() {
  document.getElementById('dfa-gr-states').value      = 'q0, q1, q2';
  document.getElementById('dfa-gr-alphabet').value    = 'a, b';
  document.getElementById('dfa-gr-initial').value     = 'q0';
  document.getElementById('dfa-gr-accept').value      = 'q2';
  document.getElementById('dfa-gr-transitions').value = 'q0,a=q1\nq1,b=q2\nq2,a=q2';
  clearFieldStates('dfa-gr-states','dfa-gr-alphabet','dfa-gr-initial','dfa-gr-accept','dfa-gr-transitions');
}

// ─── AFN → GR (endpoint direto no backend) ───────────────────────────────────
async function nfaToGR() {
  if (!validateNFAFields('nfa-gr')) return;
  try {
    const payload = buildNFAPayload('nfa-gr');
    const data    = await apiCall('nfa-to-gr', payload);   // endpoint direto
    if (!data.success) { toast(data.error, 'error'); return; }
    const gr = data.grammar;
    let text = `Variáveis: ${gr.variables.join(', ')}\n`;
    text += `Terminais: ${gr.terminals.join(', ')}\n`;
    text += `Inicial: ${gr.start_symbol}\n\nProduções:\n`;
    Object.entries(gr.productions).sort().forEach(([v, prods]) => {
      text += `  ${v} → ${prods.join(' | ')}\n`;
    });
    document.getElementById('nfa-gr-result').textContent = text;
    toast('AFN convertido para GR!', 'success');
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadNFAGRExample() {
  document.getElementById('nfa-gr-states').value      = 'q0, q1, q2';
  document.getElementById('nfa-gr-alphabet').value    = 'a, b';
  document.getElementById('nfa-gr-initial').value     = 'q0';
  document.getElementById('nfa-gr-accept').value      = 'q2';
  document.getElementById('nfa-gr-transitions').value = 'q0,a=q0,q1\nq0,b=q0\nq1,b=q2';
  clearFieldStates('nfa-gr-states','nfa-gr-alphabet','nfa-gr-initial','nfa-gr-accept','nfa-gr-transitions');
}

// ─── Minimizar AFD ────────────────────────────────────────────────────────────
async function minimizeDFA() {
  if (!validateDFAFields('min')) return;
  try {
    const payload = buildDFAPayload('min');
    const data    = await apiCall('minimize', payload);
    if (!data.success) { toast(data.error, 'error'); return; }
    renderDFA(data.dfa, 'min-result', 'min-table-wrap');
    renderAutomataDiagram(data.dfa, 'min-diagram', false);
    const orig = payload.states.length;
    const mini = data.dfa.states.length;
    toast(`Minimizado: ${orig} → ${mini} estado(s)`, 'success');
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadMinExample() {//função de teste
  document.getElementById('min-states').value      = 'q0, q1, q2, q3, q4, q5';
  document.getElementById('min-alphabet').value    = 'a, b';
  document.getElementById('min-initial').value     = 'q0';
  document.getElementById('min-accept').value      = 'q2, q4';
  document.getElementById('min-transitions').value =
    'q0,a=q1\nq0,b=q3\nq1,a=q2\nq1,b=q3\nq2,a=q2\nq2,b=q3\nq3,a=q4\nq3,b=q3\nq4,a=q4\nq4,b=q3\nq5,a=q5\nq5,b=q5';
  clearFieldStates('min-states','min-alphabet','min-initial','min-accept','min-transitions');
}

// ─── Simular palavra no AFD ───────────────────────────────────────────────────
let _simAbort = false;

async function simulateWord() {
  if (!validateDFAFields('sim')) return;
  _simAbort = false;
  try {
    const dfa  = buildDFAPayload('sim');
    const word = document.getElementById('sim-word').value;
    const data = await apiCall('simulate', { dfa, word });
    if (!data.success) { toast(data.error, 'error'); return; }

    const box    = document.getElementById('sim-result');
    const pathEl = document.getElementById('sim-path');

    renderAutomataDiagram(dfa, 'sim-diagram', false);

    box.className   = 'result-box';
    box.textContent = `⏳ Simulando passo a passo…\nPalavra: "${word || 'ε'}"`;
    pathEl.innerHTML = '';

    const path    = data.path;
    const lastIdx = path.length - 1;
    const symbols = word.split('');

    for (let i = 0; i < path.length; i++) {
      if (_simAbort) break;
      const state  = path[i];
      const isLast = i === lastIdx;

      renderAutomataDiagramHighlighted(dfa, state, 'sim-diagram', false);

      pathEl.innerHTML = path.slice(0, i + 1).map((s, j) => {
        const isCurrent = j === i;
        const cls = isCurrent
          ? (isLast ? (data.accepted ? 'accept' : 'reject') : 'current')
          : 'done';
        const arrow = j < i ? '<span class="path-arrow">→</span>' : '';
        return `<span class="path-state ${cls}">${s}</span>${arrow}`;
      }).join('');

      const stepSymbol = i === 0 ? 'início' : `leu '${symbols[i - 1]}'`;
      box.className   = 'result-box';
      box.textContent = `⏳ Passo ${i+1}/${path.length} — Estado: ${state} (${stepSymbol})\nPalavra: "${word || 'ε'}"\nCaminho: ${path.slice(0, i+1).join(' → ')}`;

      if (i < lastIdx) await new Promise(r => setTimeout(r, 900));
    }

    if (_simAbort) return;

    if (data.accepted) {
      box.className   = 'result-box result-accepted';
      box.textContent = `✓ ACEITA\n\nPalavra: "${word || 'ε'}"\nCaminho: ${path.join(' → ')}`;
      toast('Palavra aceita!', 'success');
    } else {
      box.className   = 'result-box result-rejected';
      box.textContent = `✗ REJEITADA\n\nPalavra: "${word || 'ε'}"\nCaminho: ${path.join(' → ')}${data.error ? '\nErro: ' + data.error : ''}`;
      toast('Palavra rejeitada', 'error');
    }

    pathEl.innerHTML = path.map((s, i) => {
      const isLast = i === path.length - 1;
      const cls    = isLast ? (data.accepted ? 'accept' : 'reject') : '';
      const arrow  = i < path.length - 1 ? '<span class="path-arrow">→</span>' : '';
      return `<span class="path-state ${cls}">${s}</span>${arrow}`;
    }).join('');

    renderAutomataDiagram(dfa, 'sim-diagram', false);
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadSimExample() {
  document.getElementById('sim-states').value      = 'q0, q1, q2';
  document.getElementById('sim-alphabet').value    = 'a, b';
  document.getElementById('sim-initial').value     = 'q0';
  document.getElementById('sim-accept').value      = 'q2';
  document.getElementById('sim-transitions').value = 'q0,a=q1\nq1,b=q2\nq2,a=q2\nq2,b=q2';
  document.getElementById('sim-word').value        = 'ab';
  clearFieldStates('sim-states','sim-alphabet','sim-initial','sim-accept','sim-transitions');
}

// ─── Pipeline completo ────────────────────────────────────────────────────────
async function runPipeline() {
  if (!validateNFAFields('pipe')) return;
  try {
    const payload = buildNFAPayload('pipe');
    const data    = await apiCall('full-pipeline', payload);
    if (!data.success) { toast(data.error, 'error'); return; }

    document.getElementById('pipeline-steps').classList.remove('hidden');

    const nfa = data.nfa;
    document.getElementById('pipe-nfa').textContent =
      `Estados: ${nfa.states.join(', ')}\nInicial: ${nfa.initial_state}\nAceitação: ${nfa.accept_states.join(', ')}`;
    renderAutomataDiagram(nfa, 'pipe-nfa-diagram', true);

    const dfa = data.dfa;
    document.getElementById('pipe-dfa').textContent =
      `Estados: ${[...dfa.states].sort().join(', ')}\nInicial: ${dfa.initial_state}\nAceitação: ${[...dfa.accept_states].join(', ')}`;
    renderAutomataDiagram(dfa, 'pipe-dfa-diagram', false);

    const min = data.minimized_dfa;
    document.getElementById('pipe-min').textContent =
      `Estados: ${[...min.states].sort().join(', ')}\nInicial: ${min.initial_state}\nAceitação: ${[...min.accept_states].join(', ')}`;
    renderAutomataDiagram(min, 'pipe-min-diagram', false);

    const gr = data.grammar;
    let grText = `Inicial: ${gr.start_symbol}\nProduções:\n`;
    Object.entries(gr.productions).sort().forEach(([v, prods]) => {
      grText += `  ${v} → ${prods.join(' | ')}\n`;
    });
    document.getElementById('pipe-gr').textContent = grText;
    toast('Pipeline executado com sucesso!', 'success');
  } catch(e) { toast('Erro de conexão com o servidor', 'error'); }
}

function loadPipelineExample() {
  document.getElementById('pipe-states').value      = 'q0, q1, q2';
  document.getElementById('pipe-alphabet').value    = 'a, b';
  document.getElementById('pipe-initial').value     = 'q0';
  document.getElementById('pipe-accept').value      = 'q2';
  document.getElementById('pipe-transitions').value = 'q0,a=q0,q1\nq0,b=q0\nq1,b=q2';
  clearFieldStates('pipe-states','pipe-alphabet','pipe-initial','pipe-accept','pipe-transitions');
}


