// Planificador de contenidos de Pau Martí Felip
(function () {
  const STORAGE_KEY = "pau_planificador_v1";

  const FORMATS = {
    youtube: { label: "YouTube", color: "#ff0033", icon: "▶" },
    short: { label: "Short", color: "#ea4335", icon: "⚡" },
    reel: { label: "Reel", color: "#c13584", icon: "◎" },
    linkedin: { label: "LinkedIn", color: "#0a66c2", icon: "in" },
    skool: { label: "Skool", color: "#f4b400", icon: "S" },
    directo: { label: "Directo", color: "#7b1fa2", icon: "●" },
  };

  const STATUSES = {
    idea: { label: "Idea", color: "#fbbc05" },
    guion: { label: "Guion", color: "#ff8f00" },
    grabacion: { label: "Grabación", color: "#4285f4" },
    edicion: { label: "Edición", color: "#7c4dff" },
    programado: { label: "Programado", color: "#34a853" },
    publicado: { label: "Publicado", color: "#5f6368" },
  };

  const DEFAULT_CHECKLIST = {
    youtube: ["Título", "Guion", "Grabación", "Edición", "Miniatura", "Descripción y capítulos", "Programar"],
    short: ["Guion de 60 s", "Grabación", "Edición", "Publicar"],
    reel: ["Guion", "Grabación", "Edición", "Publicar"],
    linkedin: ["Texto", "Enlace al vídeo", "Programar"],
    skool: ["Tema y guion", "Material para alumnos", "Anuncio a la comunidad", "Lección en el classroom"],
    directo: ["Tema", "Anuncio", "Escaleta", "Emitir"],
  };

  // ---------- Utilidades de fecha ----------
  const pad = (n) => String(n).padStart(2, "0");
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromISO = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const today = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  };
  const addDays = (d, n) => {
    const r = new Date(d);
    r.setDate(r.getDate() + n);
    return r;
  };
  const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const WEEKDAYS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
  function prettyDate(iso) {
    if (!iso) return "Sin fecha";
    const d = fromISO(iso);
    const diff = Math.round((d - today()) / 864e5);
    if (diff === 0) return "Hoy";
    if (diff === 1) return "Mañana";
    if (diff === -1) return "Ayer";
    return `${WEEKDAYS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
  }

  function extractYtId(url) {
    const m = String(url || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/);
    return m ? m[1] : null;
  }

  function makeChecklist(format, doneCount = 0) {
    return (DEFAULT_CHECKLIST[format] || []).map((t, i) => ({ t, done: i < doneCount }));
  }

  // ---------- Datos de ejemplo ----------
  function seed() {
    const t = today();
    const nextMonday = addDays(t, ((8 - t.getDay()) % 7) || 7);
    const d = (n) => toISO(addDays(t, n));
    const mk = (title, format, status, date, extra = {}, done = 0) => ({
      id: Math.random().toString(36).slice(2, 10),
      title, format, status, date,
      time: "", thumbText: "", duration: "", url: "", sponsor: "", notes: "",
      checklist: makeChecklist(format, done),
      createdAt: Date.now(),
      ...extra,
    });
    return [
      mk("Google Gemini 5: 10 cosas que antes no podías hacer", "youtube", "guion", d(3), { thumbText: "GEMINI 5", time: "17:00", notes: "Gancho: «Gemini 5 ya está aquí y cambia cómo trabajas». Enseñar 10 novedades con ejemplos reales. CTA a Skool." }, 2),
      mk("Higgsfield: cómo hacer tu anuncio de Navidad con IA (paso a paso)", "youtube", "grabacion", d(1), { thumbText: "ANUNCIO DE NAVIDAD", sponsor: "Higgsfield", time: "17:00" }, 2),
      mk("Nano Banana 3 en 60 segundos", "short", "edicion", d(0), { notes: "Qué vas a aprender → presentación → 3 pasos → CTA al vídeo largo." }, 2),
      mk("Lunes de Skool: crea tu primer agente con Gemini", "skool", "programado", toISO(nextMonday), { time: "19:00" }, 3),
      mk("LinkedIn: «En este vídeo vas a aprender» – Nano Banana 3", "linkedin", "programado", d(1), { time: "09:00" }, 2),
      mk("Resumen del año en IA 2026: lo mejor de Google", "youtube", "idea", "", { notes: "Top 10 lanzamientos de Google IA del año. Publicar antes del 31 de diciembre." }),
      mk("3 trucos de Google Pics que nadie te ha contado", "reel", "idea", ""),
      mk("Directo: preguntas y respuestas sobre IA", "directo", "idea", d(9)),
      mk("Google Nano Banana 3: ¿Cómo usarlo? (TODO lo nuevo)", "youtube", "publicado", d(-1), { url: "https://youtu.be/whTlK6fX8SI", ytId: "whTlK6fX8SI", duration: "8:59", thumbText: "NANO BANANA 3" }, 7),
      mk("Cómo crear una serie con I-A con los MISMOS personajes: MAGI-2", "youtube", "publicado", d(-12), { url: "https://youtu.be/P_GrFBp-aUg", ytId: "P_GrFBp-aUg", duration: "11:29", thumbText: "MAGI-2" }, 7),
    ];
  }

  // ---------- Estado ----------
  let items = load();
  let view = "board";
  let formatFilter = "all";
  let query = "";
  let calCursor = new Date(today().getFullYear(), today().getMonth(), 1);
  let editing = null; // copia del elemento que se edita
  let dragId = null;

  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(parsed)) return parsed;
    } catch {}
    const s = seed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return s;
  }
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      toast("No se ha podido guardar");
    }
  }

  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function visibleItems() {
    const q = query.toLowerCase();
    return items.filter(
      (i) =>
        (formatFilter === "all" || i.format === formatFilter) &&
        (!q || i.title.toLowerCase().includes(q) || (i.notes || "").toLowerCase().includes(q) || (i.sponsor || "").toLowerCase().includes(q))
    );
  }

  function sortByDate(a, b) {
    if (!a.date && !b.date) return (b.createdAt || 0) - (a.createdAt || 0);
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || "");
  }

  function progress(item) {
    const list = item.checklist || [];
    if (!list.length) return item.status === "publicado" ? 100 : 0;
    return Math.round((list.filter((c) => c.done).length / list.length) * 100);
  }

  function isLate(item) {
    return item.date && item.status !== "publicado" && fromISO(item.date) < today();
  }

  // ---------- Componentes ----------
  function formatBadge(format) {
    const f = FORMATS[format] || FORMATS.youtube;
    const b = el("span", "badge");
    b.style.setProperty("--c", f.color);
    b.append(el("span", "badge-icon", f.icon), f.label);
    return b;
  }

  function statusPill(status) {
    const s = STATUSES[status] || STATUSES.idea;
    const p = el("span", "status-pill", s.label);
    p.style.setProperty("--c", s.color);
    return p;
  }

  function card(item, compact = false) {
    const c = el("article", "card" + (compact ? " compact" : ""));
    c.draggable = true;
    c.dataset.id = item.id;
    c.tabIndex = 0;
    c.style.setProperty("--c", (FORMATS[item.format] || FORMATS.youtube).color);
    c.addEventListener("click", () => openEditor(item.id));
    c.addEventListener("keydown", (e) => e.key === "Enter" && openEditor(item.id));
    c.addEventListener("dragstart", (e) => {
      dragId = item.id;
      c.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", item.id);
    });
    c.addEventListener("dragend", () => {
      dragId = null;
      c.classList.remove("dragging");
      document.querySelectorAll(".drop-over").forEach((n) => n.classList.remove("drop-over"));
    });

    if (compact) {
      c.append(el("span", "dot"), el("span", "compact-title", (item.time ? item.time + " · " : "") + item.title));
      c.title = `${FORMATS[item.format]?.label} · ${STATUSES[item.status]?.label}\n${item.title}`;
      if (item.status === "publicado") c.classList.add("done");
      return c;
    }

    if (item.ytId) {
      const img = el("img", "card-thumb");
      img.src = `https://i.ytimg.com/vi/${item.ytId}/mqdefault.jpg`;
      img.alt = "";
      img.loading = "lazy";
      c.appendChild(img);
    } else if (item.thumbText) {
      const t = el("div", "card-thumb-text", item.thumbText);
      c.appendChild(t);
    }

    const top = el("div", "card-top");
    top.appendChild(formatBadge(item.format));
    if (item.sponsor) top.appendChild(el("span", "sponsor", "€ " + item.sponsor));
    c.appendChild(top);
    c.appendChild(el("h4", "card-title", item.title));

    const meta = el("div", "card-meta");
    const date = el("span", "card-date" + (isLate(item) ? " late" : ""), "📅 " + prettyDate(item.date) + (item.time ? " · " + item.time : ""));
    meta.appendChild(date);
    const p = progress(item);
    if ((item.checklist || []).length) meta.appendChild(el("span", "card-progress-label", `${item.checklist.filter((x) => x.done).length}/${item.checklist.length}`));
    c.appendChild(meta);

    if ((item.checklist || []).length) {
      const bar = el("div", "card-bar");
      const fill = el("div");
      fill.style.width = p + "%";
      bar.appendChild(fill);
      c.appendChild(bar);
    }
    return c;
  }

  function makeDropZone(node, onDrop) {
    node.addEventListener("dragover", (e) => {
      if (!dragId) return;
      e.preventDefault();
      node.classList.add("drop-over");
    });
    node.addEventListener("dragleave", (e) => {
      if (!node.contains(e.relatedTarget)) node.classList.remove("drop-over");
    });
    node.addEventListener("drop", (e) => {
      e.preventDefault();
      node.classList.remove("drop-over");
      const id = e.dataTransfer.getData("text/plain") || dragId;
      const item = items.find((i) => i.id === id);
      if (item) {
        onDrop(item);
        save();
        render();
      }
    });
  }

  // ---------- Vistas ----------
  function renderStats() {
    const box = $("stats");
    box.innerHTML = "";
    const t = today();
    const in7 = addDays(t, 7);
    const monthStart = new Date(t.getFullYear(), t.getMonth(), 1);
    const inProgress = items.filter((i) => ["guion", "grabacion", "edicion"].includes(i.status)).length;
    const week = items.filter((i) => i.date && i.status !== "publicado" && fromISO(i.date) >= t && fromISO(i.date) <= in7).length;
    const publishedMonth = items.filter((i) => i.status === "publicado" && i.date && fromISO(i.date) >= monthStart).length;
    const late = items.filter(isLate).length;
    const ideas = items.filter((i) => i.status === "idea").length;
    const next = items.filter((i) => i.date && i.status !== "publicado" && fromISO(i.date) >= t).sort(sortByDate)[0];

    const stats = [
      ["💡", ideas, "Ideas guardadas", "#fbbc05"],
      ["🎬", inProgress, "En producción", "#4285f4"],
      ["📅", week, "Para los próximos 7 días", "#34a853"],
      ["✅", publishedMonth, `Publicados en ${MONTHS[t.getMonth()]}`, "#5f6368"],
    ];
    if (late) stats.push(["⏰", late, "Con la fecha pasada", "#ea4335"]);

    stats.forEach(([icon, n, label, color]) => {
      const s = el("div", "stat");
      s.style.setProperty("--c", color);
      s.append(el("span", "stat-icon", icon), el("strong", null, String(n)), el("span", null, label));
      box.appendChild(s);
    });

    if (next) {
      const s = el("button", "stat stat-next");
      s.type = "button";
      s.addEventListener("click", () => openEditor(next.id));
      s.append(el("span", "stat-kicker", "Lo próximo · " + prettyDate(next.date) + (next.time ? " " + next.time : "")), el("span", "stat-next-title", next.title));
      box.appendChild(s);
    }
  }

  function renderBoard() {
    const board = $("view-board");
    board.innerHTML = "";
    const list = visibleItems();
    Object.entries(STATUSES).forEach(([key, s]) => {
      const col = el("div", "column");
      col.style.setProperty("--c", s.color);
      const colItems = list.filter((i) => i.status === key).sort(key === "publicado" ? (a, b) => sortByDate(b, a) : sortByDate);
      const head = el("div", "column-head");
      head.append(el("span", "column-dot"), el("h3", null, s.label), el("span", "count", String(colItems.length)));
      const body = el("div", "column-body");
      colItems.forEach((i) => body.appendChild(card(i)));
      const add = el("button", "add-card", "+ Añadir");
      add.type = "button";
      add.addEventListener("click", () => openEditor(null, { status: key }));
      col.append(head, body, add);
      makeDropZone(col, (item) => {
        item.status = key;
        if (key === "publicado") item.checklist.forEach((c) => (c.done = true));
      });
      board.appendChild(col);
    });
  }

  function renderCalendar() {
    const grid = $("cal-grid");
    grid.innerHTML = "";
    $("cal-title").textContent = `${MONTHS[calCursor.getMonth()]} ${calCursor.getFullYear()}`;
    WEEKDAYS.forEach((w) => grid.appendChild(el("div", "cal-weekday", w)));

    const list = visibleItems();
    const first = new Date(calCursor);
    const offset = (first.getDay() + 6) % 7;
    const start = addDays(first, -offset);
    const t = toISO(today());
    const weeks = Math.ceil((offset + new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()) / 7);

    for (let i = 0; i < weeks * 7; i++) {
      const day = addDays(start, i);
      const iso = toISO(day);
      const cell = el("div", "cal-day");
      if (day.getMonth() !== calCursor.getMonth()) cell.classList.add("other");
      if (iso === t) cell.classList.add("today");
      if (day.getDay() === 0 || day.getDay() === 6) cell.classList.add("weekend");
      cell.appendChild(el("span", "cal-num", String(day.getDate())));
      const dayItems = list.filter((x) => x.date === iso).sort(sortByDate);
      dayItems.forEach((x) => cell.appendChild(card(x, true)));
      cell.addEventListener("click", (e) => {
        if (e.target === cell || e.target.classList.contains("cal-num")) openEditor(null, { date: iso });
      });
      makeDropZone(cell, (item) => (item.date = iso));
      grid.appendChild(cell);
    }

    const undated = $("undated-list");
    undated.innerHTML = "";
    const noDate = list.filter((x) => !x.date);
    noDate.forEach((x) => undated.appendChild(card(x, true)));
    if (!noDate.length) undated.appendChild(el("span", "muted", "Todo tiene fecha. Arrastra aquí un contenido para quitársela."));
    if (!undated.dataset.zone) {
      undated.dataset.zone = "1";
      makeDropZone(undated, (item) => (item.date = ""));
    }
  }

  function renderList() {
    const body = $("list-body");
    body.innerHTML = "";
    const list = visibleItems().sort(sortByDate);
    if (!list.length) {
      const tr = el("tr");
      const td = el("td", "empty", "No hay contenidos con este filtro.");
      td.colSpan = 5;
      tr.appendChild(td);
      body.appendChild(tr);
      return;
    }
    list.forEach((item) => {
      const tr = el("tr");
      tr.addEventListener("click", (e) => {
        if (!e.target.closest("select")) openEditor(item.id);
      });
      const tdTitle = el("td", "td-title");
      tdTitle.append(el("strong", null, item.title));
      if (item.sponsor) tdTitle.append(el("span", "sponsor", "€ " + item.sponsor));
      const tdFormat = el("td");
      tdFormat.appendChild(formatBadge(item.format));
      const tdStatus = el("td");
      const sel = el("select", "status-select");
      Object.entries(STATUSES).forEach(([k, s]) => {
        const o = el("option", null, s.label);
        o.value = k;
        if (k === item.status) o.selected = true;
        sel.appendChild(o);
      });
      sel.style.setProperty("--c", STATUSES[item.status].color);
      sel.addEventListener("change", () => {
        item.status = sel.value;
        save();
        render();
        toast(`Estado: ${STATUSES[item.status].label}`);
      });
      tdStatus.appendChild(sel);
      const tdDate = el("td", isLate(item) ? "late" : "", prettyDate(item.date) + (item.time ? " · " + item.time : ""));
      const tdProg = el("td");
      const bar = el("div", "card-bar wide");
      const fill = el("div");
      fill.style.width = progress(item) + "%";
      bar.appendChild(fill);
      tdProg.append(bar, el("span", "muted small", progress(item) + "%"));
      tr.append(tdTitle, tdFormat, tdStatus, tdDate, tdProg);
      body.appendChild(tr);
    });
  }

  function renderFilters() {
    const box = $("format-filters");
    box.innerHTML = "";
    const all = el("button", "chip" + (formatFilter === "all" ? " active" : ""), "Todos");
    all.type = "button";
    all.addEventListener("click", () => setFilter("all"));
    box.appendChild(all);
    Object.entries(FORMATS).forEach(([k, f]) => {
      const n = items.filter((i) => i.format === k).length;
      const b = el("button", "chip" + (formatFilter === k ? " active" : ""));
      b.type = "button";
      b.style.setProperty("--c", f.color);
      b.append(el("span", "chip-dot"), `${f.label} `, el("span", "chip-count", String(n)));
      b.addEventListener("click", () => setFilter(k));
      box.appendChild(b);
    });
  }

  function setFilter(f) {
    formatFilter = formatFilter === f ? "all" : f;
    render();
  }

  function render() {
    renderStats();
    renderFilters();
    ["board", "calendar", "list"].forEach((v) => $("view-" + v).classList.toggle("hidden", v !== view));
    document.querySelectorAll(".view-switch button").forEach((b) => {
      const on = b.dataset.view === view;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on);
    });
    if (view === "board") renderBoard();
    if (view === "calendar") renderCalendar();
    if (view === "list") renderList();
  }

  // ---------- Editor ----------
  const form = $("editor-form");
  Object.entries(FORMATS).forEach(([k, f]) => form.format.appendChild(Object.assign(el("option", null, f.label), { value: k })));
  Object.entries(STATUSES).forEach(([k, s]) => form.status.appendChild(Object.assign(el("option", null, s.label), { value: k })));

  function openEditor(id, preset = {}) {
    const existing = id ? items.find((i) => i.id === id) : null;
    editing = existing
      ? JSON.parse(JSON.stringify(existing))
      : {
          id: null,
          title: "",
          format: formatFilter !== "all" ? formatFilter : "youtube",
          status: "idea",
          date: "",
          time: "",
          thumbText: "",
          duration: "",
          url: "",
          sponsor: "",
          notes: "",
          checklist: null,
          ...preset,
        };
    if (!editing.checklist) editing.checklist = makeChecklist(editing.format);

    $("editor-title").textContent = existing ? "Editar contenido" : "Nuevo contenido";
    ["title", "format", "status", "date", "time", "thumbText", "duration", "url", "sponsor", "notes"].forEach((k) => {
      form[k].value = editing[k] || "";
    });
    $("delete-btn").classList.toggle("hidden", !existing);
    resetDelete();
    renderChecklist();
    updateChannelCard();
    $("editor").classList.remove("hidden");
    document.body.classList.add("modal-open");
    setTimeout(() => form.title.focus(), 30);
  }

  function closeEditor() {
    $("editor").classList.add("hidden");
    document.body.classList.remove("modal-open");
    editing = null;
  }

  function readForm() {
    ["title", "format", "status", "date", "time", "thumbText", "duration", "url", "sponsor", "notes"].forEach((k) => {
      editing[k] = form[k].value.trim();
    });
    editing.ytId = extractYtId(editing.url) || null;
  }

  function renderChecklist() {
    const ul = $("checklist");
    ul.innerHTML = "";
    editing.checklist.forEach((c, idx) => {
      const li = el("li", c.done ? "done" : "");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = c.done;
      cb.id = "chk-" + idx;
      cb.addEventListener("change", () => {
        c.done = cb.checked;
        renderChecklist();
      });
      const label = el("label", null, c.t);
      label.htmlFor = cb.id;
      const rm = el("button", "rm", "✕");
      rm.type = "button";
      rm.setAttribute("aria-label", "Quitar tarea");
      rm.addEventListener("click", () => {
        editing.checklist.splice(idx, 1);
        renderChecklist();
      });
      li.append(cb, label, rm);
      ul.appendChild(li);
    });
    const done = editing.checklist.filter((c) => c.done).length;
    const total = editing.checklist.length;
    $("check-count").textContent = total ? `${done}/${total}` : "";
    $("check-bar").style.width = total ? (done / total) * 100 + "%" : "0";
  }

  function addCheck() {
    const v = $("new-check").value.trim();
    if (!v) return;
    editing.checklist.push({ t: v, done: false });
    $("new-check").value = "";
    renderChecklist();
  }

  function updateChannelCard() {
    $("channel-card").classList.toggle("hidden", form.format.value !== "youtube");
  }

  function commit() {
    readForm();
    if (!editing.title) {
      form.title.focus();
      return null;
    }
    if (editing.status === "publicado") editing.checklist.forEach((c) => (c.done = true));
    if (editing.id) {
      const idx = items.findIndex((i) => i.id === editing.id);
      items[idx] = editing;
    } else {
      editing.id = Math.random().toString(36).slice(2, 10);
      editing.createdAt = Date.now();
      items.push(editing);
    }
    save();
    return editing;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const isNew = !editing.id;
    if (!commit()) return;
    closeEditor();
    render();
    toast(isNew ? "Contenido creado" : "Cambios guardados");
  });

  form.format.addEventListener("change", () => {
    const untouched = editing.checklist.every((c) => !c.done);
    if (untouched) {
      editing.checklist = makeChecklist(form.format.value);
      renderChecklist();
    }
    updateChannelCard();
  });

  $("add-check-btn").addEventListener("click", addCheck);
  $("new-check").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCheck();
    }
  });

  $("send-channel-btn").addEventListener("click", () => {
    const item = commit();
    if (!item) return;
    if (window.Canal && Canal.upsertPlannedVideo(item)) {
      toast("Añadido a la página del canal");
      render();
    } else {
      toast("No se ha podido enviar al canal");
    }
  });

  // Eliminar en dos pasos (sin diálogos del navegador)
  let deleteArmed = false;
  function resetDelete() {
    deleteArmed = false;
    $("delete-btn").textContent = "Eliminar";
    $("delete-btn").classList.remove("armed");
  }
  $("delete-btn").addEventListener("click", () => {
    if (!deleteArmed) {
      deleteArmed = true;
      $("delete-btn").textContent = "¿Seguro? Pulsa otra vez";
      $("delete-btn").classList.add("armed");
      return;
    }
    items = items.filter((i) => i.id !== editing.id);
    save();
    closeEditor();
    render();
    toast("Contenido eliminado");
  });

  $("editor").addEventListener("click", (e) => {
    if (e.target === $("editor") || e.target.closest("[data-close]")) closeEditor();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && editing) closeEditor();
    if (e.key === "n" && !editing && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault();
      openEditor(null);
    }
  });

  // ---------- Barra de herramientas ----------
  $("new-btn").addEventListener("click", () => openEditor(null));
  document.querySelectorAll(".view-switch button").forEach((b) =>
    b.addEventListener("click", () => {
      view = b.dataset.view;
      localStorage.setItem(STORAGE_KEY + "_view", view);
      render();
    })
  );
  $("search").addEventListener("input", (e) => {
    query = e.target.value.trim();
    render();
  });
  $("cal-prev").addEventListener("click", () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
    render();
  });
  $("cal-next").addEventListener("click", () => {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
    render();
  });
  $("cal-today").addEventListener("click", () => {
    calCursor = new Date(today().getFullYear(), today().getMonth(), 1);
    render();
  });

  // Exportar / importar copia de seguridad
  $("export-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `planificacion-${toISO(today())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $("import-input").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        const data = JSON.parse(txt);
        if (!Array.isArray(data)) throw new Error();
        items = data;
        save();
        render();
        toast(`${items.length} contenidos importados`);
      } catch {
        toast("El archivo no es válido");
      }
      e.target.value = "";
    });
  });

  // ---------- Toast ----------
  let toastTimer;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
  }

  const savedView = localStorage.getItem(STORAGE_KEY + "_view");
  if (["board", "calendar", "list"].includes(savedView)) view = savedView;
  render();
})();
