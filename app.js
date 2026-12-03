(() => {
  "use strict";

  // Formas (SVG, viewBox 0 0 100 100) e cores de cada dado
  const DICE = {
    4:   { color: "#22c55e", shape: '<polygon points="50,6 95,88 5,88" />',
           lines: '<line x1="50" y1="6" x2="50" y2="88"/>' },
    6:   { color: "#3b82f6", shape: '<rect x="8" y="8" width="84" height="84" rx="16" />', lines: "" },
    8:   { color: "#a855f7", shape: '<polygon points="50,4 95,50 50,96 5,50" />',
           lines: '<line x1="5" y1="50" x2="95" y2="50"/>' },
    10:  { color: "#ec4899", shape: '<polygon points="50,4 95,44 50,96 5,44" />',
           lines: '<polyline points="5,44 50,60 95,44"/><line x1="50" y1="60" x2="50" y2="96"/>' },
    12:  { color: "#f97316", shape: '<polygon points="50,4 96,37 78,93 22,93 4,37" />',
           lines: '<polygon points="50,24 72,40 64,68 36,68 28,40" fill="none"/>' },
    20:  { color: "#ef4444", shape: '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27" />',
           lines: '<polygon points="50,22 78,68 22,68" fill="none"/>' },
    100: { color: "#eab308", shape: '<circle cx="50" cy="50" r="45" />',
           lines: '<circle cx="50" cy="50" r="33" fill="none"/>' },
  };
  const SIDES = [4, 6, 8, 10, 12, 20, 100];
  const QTY = { min: 1, max: 30 };
  const MOD = { min: -50, max: 50 };
  const HISTORY_KEY = "diceroll.history.v1";
  const HISTORY_MAX = 30;

  const state = { sides: 20, qty: 1, mod: 0, rolling: false };

  const $ = (id) => document.getElementById(id);
  const els = {
    picker: $("dicePicker"), qty: $("qty"), mod: $("mod"), roll: $("rollBtn"),
    notation: $("notation"), breakdown: $("breakdown"),
    tray: $("tray"), resultWrap: $("resultWrap"), resultTable: $("resultTable"), copy: $("copyBtn"), history: $("historyList"), clear: $("clearHistory"),
  };

  // ---------- Utilitários ----------
  function dieSvg(sides) {
    const d = DICE[sides];
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <g fill="${d.color}" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linejoin="round">${d.shape}</g>
      <g stroke="rgba(255,255,255,.3)" stroke-width="2" fill="none" stroke-linejoin="round">${d.lines}</g>
    </svg>`;
  }

  // Inteiro uniforme em [1, sides] usando crypto com rejeição (sem viés)
  function randInt(sides) {
    const c = globalThis.crypto;
    if (!c || !c.getRandomValues) return 1 + Math.floor(Math.random() * sides);
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / sides) * sides;
    let x;
    do { c.getRandomValues(buf); x = buf[0]; } while (x >= limit);
    return 1 + (x % sides);
  }

  const fmtMod = (m) => (m >= 0 ? `+${m}` : `${m}`);
  const notation = (qty, sides, mod) => `${qty}d${sides}${mod ? fmtMod(mod) : ""}`;
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Renderização dos controles ----------
  function renderPicker() {
    els.picker.innerHTML = SIDES.map((s) => `
      <button type="button" class="die-option" role="radio" data-sides="${s}"
        aria-checked="${s === state.sides}" style="--c:${DICE[s].color}" aria-label="d${s}">
        ${dieSvg(s)}<span>d${s}</span>
      </button>`).join("");
  }

  function updateControls() {
    els.qty.textContent = state.qty;
    els.mod.textContent = fmtMod(state.mod);
    els.notation.textContent = notation(state.qty, state.sides, state.mod);
    els.picker.querySelectorAll(".die-option").forEach((b) => {
      b.setAttribute("aria-checked", String(Number(b.dataset.sides) === state.sides));
      b.tabIndex = Number(b.dataset.sides) === state.sides ? 0 : -1;
    });
  }

  function selectSides(sides) {
    state.sides = sides;
    updateControls();
  }

  // ---------- Rolagem ----------
  function roll() {
    if (state.rolling) return;
    state.rolling = true;
    els.roll.disabled = true;

    const { sides, qty, mod } = state;
    const results = Array.from({ length: qty }, () => randInt(sides));
    const finals = results.map((v) => v + mod);

    if (navigator.vibrate) navigator.vibrate(25);

    // Monta os dados na bandeja
    els.tray.innerHTML = "";
    const dieEls = results.map((value, i) => {
      const el = document.createElement("div");
      el.className = `die d${sides} rolling`;
      el.style.animationDelay = `${Math.min(i * 40, 400)}ms`;
      el.innerHTML = `${dieSvg(sides)}<span class="value">?</span>`;
      el.setAttribute("aria-label", `d${sides}: ${value}`);
      els.tray.appendChild(el);
      return { el, value };
    });

    const duration = reducedMotion() ? 0 : 650 + Math.min(qty * 40, 400);
    const valueEls = dieEls.map((d) => d.el.querySelector(".value"));
    const shuffle = duration
      ? setInterval(() => valueEls.forEach((v) => (v.textContent = randInt(sides))), 60)
      : null;
    els.breakdown.textContent = "Rolando…";
    els.resultWrap.hidden = true;

    setTimeout(() => {
      if (shuffle) clearInterval(shuffle);
      dieEls.forEach(({ el, value }, i) => {
        valueEls[i].textContent = value;
        el.classList.remove("rolling");
        if (sides > 2 && value === sides) el.classList.add("max");
        if (sides > 2 && value === 1) el.classList.add("min");
      });
      showResults(results, finals, mod, sides);
      addHistory({ n: notation(qty, sides, mod), r: finals, s: sides });
      state.rolling = false;
      els.roll.disabled = false;
    }, duration);
  }

  // Mostra o resultado de cada dado (com o modificador aplicado em cada um)
  function showResults(results, finals, mod, sides) {
    els.breakdown.textContent = "";
    renderResultTable(results, finals, mod, sides);

    // Crítico/falha no d20 único
    const old = els.tray.parentElement.querySelector(".crit");
    if (old) old.remove();
    if (state.sides === 20 && results.length === 1 && (results[0] === 20 || results[0] === 1)) {
      const c = document.createElement("div");
      const good = results[0] === 20;
      c.className = `crit ${good ? "good" : "bad"}`;
      c.textContent = good ? "✨ CRÍTICO! ✨" : "💀 Falha crítica";
      els.breakdown.after(c);
    }
  }

  // ---------- Tabela de resultados ----------
  const stats = (arr) => ({
    max: Math.max(...arr),
    min: Math.min(...arr),
    sum: arr.reduce((a, b) => a + b, 0),
  });
  const COPY_LABEL = "📋 Copiar dados";
  const COPY_LABEL_SHORT = "📋";

  function renderResultTable(results, finals, mod, sides) {
    const natClass = (v) => (sides > 2 && v === sides ? "nat-max" : sides > 2 && v === 1 ? "nat-min" : "");

    // Linhas: "Dado" e, se houver modificador, "Dado + Modificador"
    const lines = [{ label: "Dado", vals: results, nat: true, cls: "" }];
    if (mod) {
      lines.push({
        label: `Dado + Modificador <span class="mod-tag">${fmtMod(mod)}</span>`,
        vals: finals, nat: false, cls: "row-mod",
      });
    }

    const head = `<tr>
        <th scope="col" class="corner"></th>
        ${results.map((_, i) => `<th scope="col">#${i + 1}</th>`).join("")}
        <th scope="col" class="stat first-stat">Maior</th>
        <th scope="col" class="stat">Menor</th>
        <th scope="col" class="stat sum">Soma</th>
        ${mod ? '<th scope="col" class="copy-col"><span class="sr-only">Copiar</span></th>' : ""}
      </tr>`;

    const body = lines.map((l) => {
      const s = stats(l.vals);
      return `<tr class="${l.cls}">
        <th scope="row">${l.label}</th>
        ${l.vals.map((v) => `<td class="${l.nat ? natClass(v) : ""}">${v}</td>`).join("")}
        <td class="stat first-stat">${s.max}</td>
        <td class="stat">${s.min}</td>
        <td class="stat sum">${s.sum}</td>
        ${mod ? `<td class="copy-col"><button type="button" class="copy-btn small icon-only" data-copy="${results.length}d${sides} ${l.vals.join(" ")}" aria-label="Copiar dados: ${l.nat ? "Dado" : "Dado + Modificador"}" title="Copiar dados">${COPY_LABEL_SHORT}</button></td>` : ""}
      </tr>`;
    }).join("");

    els.resultTable.innerHTML = `<thead>${head}</thead><tbody>${body}</tbody>`;
    // Compacta a tabela conforme a quantidade de dados
    els.resultTable.dataset.density = results.length > 12 ? "compact" : results.length > 6 ? "dense" : "normal";

    // Sem modificador: botão único abaixo da tabela
    els.copy.hidden = Boolean(mod);
    els.copy.dataset.copy = `${results.length}d${sides} ${results.join(" ")}`;
    resetCopyBtn(els.copy);
    els.resultWrap.hidden = false;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback para navegadores sem a Clipboard API (ou fora de HTTPS)
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }

  function resetCopyBtn(btn) {
    clearTimeout(btn._timer);
    btn.classList.remove("copied", "failed");
    btn.textContent = btn.classList.contains("small") ? COPY_LABEL_SHORT : COPY_LABEL;
  }

  // Copia os valores puros de cada dado, separados por espaço
  els.resultWrap.addEventListener("click", async (e) => {
    const btn = e.target.closest(".copy-btn");
    if (!btn || btn.dataset.copy == null) return;
    const ok = await copyText(btn.dataset.copy);
    resetCopyBtn(btn);
    btn.classList.add(ok ? "copied" : "failed");
    const small = btn.classList.contains("small");
    btn.textContent = ok ? (small ? "✓" : "✓ Copiado!") : (small ? "✕" : "Falhou");
    btn._timer = setTimeout(() => resetCopyBtn(btn), 1800);
  });

  // ---------- Histórico ----------
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
    catch { return []; }
  }
  function saveHistory(h) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(h)); } catch { /* modo privado */ }
  }
  let history = loadHistory();

  function addHistory(entry) {
    history.unshift(entry);
    history = history.slice(0, HISTORY_MAX);
    saveHistory(history);
    renderHistory();
  }

  function renderHistory() {
    if (!history.length) {
      els.history.innerHTML = '<li class="empty">Nenhuma rolagem ainda.</li>';
      return;
    }
    els.history.innerHTML = history.map((h) => `
      <li>
        <span class="h-not" style="color:${(DICE[h.s] || DICE[20]).color}">${h.n}</span>
        <span class="h-rolls">${h.r.join(", ")}</span>
      </li>`).join("");
  }

  // ---------- Eventos ----------
  els.picker.addEventListener("click", (e) => {
    const btn = e.target.closest(".die-option");
    if (btn) selectSides(Number(btn.dataset.sides));
  });

  // Navegação por setas no grupo de rádio
  els.picker.addEventListener("keydown", (e) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const idx = (SIDES.indexOf(state.sides) + dir + SIDES.length) % SIDES.length;
    selectSides(SIDES[idx]);
    els.picker.querySelector(`[data-sides="${SIDES[idx]}"]`).focus();
  });

  // Steppers com repetição ao manter pressionado
  function step(target, delta) {
    const lim = target === "qty" ? QTY : MOD;
    state[target] = Math.max(lim.min, Math.min(lim.max, state[target] + delta));
    updateControls();
  }
  document.querySelectorAll(".step").forEach((btn) => {
    let timer, repeat;
    const stop = () => { clearTimeout(timer); clearInterval(repeat); };
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const { target, delta } = btn.dataset;
      step(target, Number(delta));
      timer = setTimeout(() => { repeat = setInterval(() => step(target, Number(delta)), 80); }, 400);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        step(btn.dataset.target, Number(btn.dataset.delta));
      }
    });
  });

  els.roll.addEventListener("click", roll);
  els.clear.addEventListener("click", () => { history = []; saveHistory(history); renderHistory(); });

  // Espaço rola (fora dos botões que já tratam a tecla)
  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || e.repeat) return;
    const t = e.target;
    if (t.closest && t.closest("button, input, textarea")) return;
    e.preventDefault();
    roll();
  });

  // ---------- Início ----------
  renderPicker();
  updateControls();
  renderHistory();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
