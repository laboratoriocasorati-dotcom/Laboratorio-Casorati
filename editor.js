/* Laboratorio Casorati — editor tutorial, modifica sito e Studio.
   Caricato SOLO quando serve (Modifica/Studio/Nuovo): gli studenti
   che guardano le opere non scaricano questo codice. Condivide lo
   scope globale con app.js (state, helper): le dichiarazioni qui
   sostituiscono gli stub in fondo ad app.js. */
/* ================= Editor tutorial ================= */
let draftTutorial = null;
function localDraftKey(id) {
  return "sl-local-draft-" + (state.user?.id || "anon") + "-" + (id || "nuovo");
}
function openTutorialEditor(id, restoredContent) {
  if (!requireApproved("creare tutorial")) return;
  const existing = id ? state.tutorials.find((t) => t.id === id) : null;
  if (existing && !canEditTutorial(existing)) {
    toast("Non hai i permessi per modificare questa opera."); return;
  }
  const base = restoredContent ? clone(restoredContent)
    : existing ? clone(existing.bozza || existing.pubblico || {}) : {};
  const baseSteps = contentSteps(base);
  draftTutorial = {
    id: existing?.id || null,
    stato: existing?.stato || "bozza",
    hasPublic: Boolean(existing?.pubblico),
    content: {
      titolo: base.titolo || "", descrizione: base.descrizione || "",
      categoria: base.categoria || "gesso", firma: base.firma || "completo",
      /* Una sola foto: un eventuale vecchio video resta come sorgente
         per scegliere un fotogramma, non viene mostrato come copertina. */
      copertina: normalizeMedia(base.copertina || base.cover || base.immagine || base.image),
      nota_esposizione: base.nota_esposizione || "",
      difficolta: base.difficolta || "",
      tempo_minuti: base.tempo_minuti || "",
      materiali: asList(base.materiali),
      tecniche: asList(base.tecniche),
      sicurezza: base.sicurezza || "",
      classe: base.classe || state.profile?.classe || "",
      anno_scolastico: base.anno_scolastico || base.anno || currentSchoolYear(),
      passi: (baseSteps.length ? baseSteps : [{ testo: "", media: [] }])
        .map((s) => ({ testo: s.testo || "", media: normalizeMediaList(s.media) }))
    }
  };
  const { body, card } = openModal(existing ? "Modifica opera / tutorial" : "Nuova opera / tutorial", "");
  const c = draftTutorial.content;
  body.innerHTML = `
    ${draftTutorial.hasPublic ? `<div class="warn">La versione pubblicata resta online finché la modifica non viene approvata.</div>` : ""}
    <div data-local-draft></div>
    <div data-pending-videos></div>
    <div class="grid2">
      <label class="field"><span>Titolo *</span><input type="text" data-titolo value="${escapeHtml(c.titolo)}" placeholder="Titolo dell'opera" /></label>
      <label class="field"><span>Categoria</span><select data-categoria>
        ${Object.entries(CATEGORIES).map(([k, v]) =>
          `<option value="${k}" ${c.categoria === k ? "selected" : ""}>${escapeHtml(v.label)}</option>`).join("")}
      </select></label>
    </div>
    <label class="field"><span>Descrizione</span>
      <textarea data-descrizione rows="2" placeholder="In breve: cosa hai fatto?">${escapeHtml(c.descrizione)}</textarea></label>
    <div>
      <div class="row between"><strong class="mono small">COPERTINA · 1 FOTO</strong></div>
      <div class="cover-main">
      <div class="cover-preview upload-zone" data-cover-preview title="Tocca per caricare una foto, oppure trascinala qui"></div>
      <div class="cover-actions">
        <button type="button" class="btn btn-sm btn-yellow" data-cover-image>${icon("upload")}<span>Nuova foto</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-cover-pick="image" aria-expanded="false">${icon("gallery")}<span>Dalle foto</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-cover-pick="video" aria-expanded="false">${icon("video")}<span>Da video</span></button>
      </div>
      </div>
      <div class="cover-picker hidden" data-cover-picker></div>
    </div>
    <div class="progress-wrap hidden" data-progress-wrap>
      <div class="row between mono small"><span data-upload-label>Caricamento…</span>
      <span data-upload-pct>0%</span></div>
      <div class="progress-track"><div class="progress-bar" data-upload-bar></div></div>
    </div>
    <div class="row between"><strong class="mono small">FASI</strong>
      <button type="button" class="btn btn-sm btn-yellow" data-add-step>${icon("plus")}<span>Fase</span></button></div>
    <div data-steps style="display:flex;flex-direction:column;gap:.7rem"></div>
    <details class="more-options">
      <summary>${icon("sliders")}<span>Altre opzioni</span></summary>
      <div class="more-options-body">
        <div class="grid2">
          <label class="field"><span>Firma autore</span><select data-firma>
            <option value="completo" ${c.firma === "completo" ? "selected" : ""}>Nome completo</option>
            <option value="nome" ${c.firma === "nome" ? "selected" : ""}>Solo nome</option>
            <option value="anonimo" ${c.firma === "anonimo" ? "selected" : ""}>Anonimo</option>
          </select></label>
          <label class="field"><span>Nota esposizione</span>
            <input type="text" data-nota value="${escapeHtml(c.nota_esposizione)}" placeholder="Es. Sala A · Basamento 01" /></label>
        </div>
        <div class="grid3">
          <label class="field"><span>Difficoltà</span><select data-difficolta>
            <option value="">—</option>
            ${Object.entries(DIFFICULTIES).map(([k, v]) =>
              `<option value="${k}" ${c.difficolta === k ? "selected" : ""}>${v}</option>`).join("")}
          </select></label>
          <label class="field"><span>Tempo (minuti)</span>
            <input type="number" min="0" step="5" data-tempo value="${escapeHtml(c.tempo_minuti)}" placeholder="Es. 90" /></label>
          <label class="field"><span>Classe</span>
            <input type="text" data-classe value="${escapeHtml(c.classe)}" placeholder="Es. 3A Arti Figurative" /></label>
          <label class="field"><span>Anno scolastico</span>
            <input type="text" data-anno value="${escapeHtml(c.anno_scolastico)}" placeholder="Es. 2025/26" /></label>
          <label class="field"><span>Tecniche</span>
            <input type="text" data-tecniche value="${escapeHtml(c.tecniche.join(", "))}" placeholder="Es. Calco, Armatura" /></label>
        </div>
        <label class="field"><span>Materiali (uno per riga)</span>
          <textarea data-materiali rows="3" placeholder="Gesso alabastrino&#10;Plastilina">${escapeHtml(c.materiali.join("\n"))}</textarea></label>
        <label class="field"><span>Sicurezza</span>
          <textarea data-sicurezza rows="2" placeholder="Es. Guanti e mascherina con la polvere di gesso…">${escapeHtml(c.sicurezza)}</textarea></label>
        <div class="step-edit">
          <strong class="mono small">Testo → fasi</strong>
          <p class="muted small" style="margin:0">Una riga = una fase. Le foto restano in ordine.</p>
          <textarea data-multiline rows="3" placeholder="Prepara la base…&#10;Versa il gesso…"></textarea>
          <div class="row"><button type="button" class="btn btn-sm btn-yellow" data-split>${icon("layers")}<span>Dividi in fasi</span></button></div>
        </div>
      </div>
    </details>
    <p class="muted small checklist-hint">${icon("check")} Serve solo il <strong>titolo</strong>: tutto il resto è facoltativo.</p>
    <p class="muted small" data-autosave-note>Bozza automatica <strong>solo su questo dispositivo</strong> (non è un backup cloud: altro dispositivo o cache svuotata = bozza persa). Max 50 MB per file; consigliato sotto 15 MB per non riempire lo spazio gratuito.</p>`;
  const foot = document.createElement("div");
  foot.className = "modal-foot";
  foot.innerHTML = `<span class="row">
      ${existing ? `<button type="button" class="icon-btn icon-btn-danger" data-delete title="Elimina" aria-label="Elimina">${iconBtn("trash", "Elimina")}</button>` : ""}
      ${canModerate() && existing ? `<button type="button" class="btn btn-green" data-approve>${icon("check")}<span>Approva</span></button>` : ""}
    </span>
    <span class="row">
      <button type="button" class="btn btn-blue" data-preview>${icon("eye")}<span>Anteprima</span></button>
      <button type="button" class="btn btn-alt" data-save-draft>${icon("save")}<span>Bozza</span></button>
      <button type="button" class="btn btn-primary" data-submit-review>${icon("send")}<span>Invia</span></button>
    </span>`;
  card.appendChild(foot);
  const progress = (pct, label, extra) => {
    body.querySelector("[data-progress-wrap]")?.classList.remove("hidden");
    body.querySelector("[data-upload-bar]").style.width = pct + "%";
    body.querySelector("[data-upload-pct]").textContent = Math.round(pct) + "%";
    if (label) body.querySelector("[data-upload-label]").textContent =
      (pct >= 100 ? "Caricato ✓ · " + label : label) +
      (extra && pct < 100 ? " · " + extra : "");
  };
  const syncInputs = () => {
    c.titolo = body.querySelector("[data-titolo]").value.trim();
    c.categoria = body.querySelector("[data-categoria]").value;
    c.firma = body.querySelector("[data-firma]").value;
    c.nota_esposizione = body.querySelector("[data-nota]").value.trim();
    c.descrizione = body.querySelector("[data-descrizione]").value.trim();
    c.difficolta = body.querySelector("[data-difficolta]").value;
    c.tempo_minuti = Number(body.querySelector("[data-tempo]").value) || 0;
    c.classe = body.querySelector("[data-classe]").value.trim();
    c.anno_scolastico = body.querySelector("[data-anno]").value.trim();
    c.tecniche = asList(body.querySelector("[data-tecniche]").value);
    c.materiali = asList(body.querySelector("[data-materiali]").value);
    c.sicurezza = body.querySelector("[data-sicurezza]").value.trim();
  };
  /* Ogni modifica (anche da click: elimina/ordina/copertina/media)
     riattiva la bozza automatica dopo un salvataggio. */
  let autosaveTimer = null;
  const markDirty = () => {
    draftTutorial.justSaved = false;
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(autosave, 900);
  };
  const renderCover = () => {
    const box = body.querySelector("[data-cover-preview]");
    const cover = normalizeMedia(c.copertina);
    if (cover.src && cover.tipo === "image") {
      box.innerHTML = mediaHtml(cover, c.titolo) +
        `<span class="media-caption cover-caption">${icon("check")} Foto di copertina${cover.nome ? " · " + escapeHtml(cover.nome) : ""}</span>`;
    } else if (cover.src) {
      /* Vecchia copertina video: la copertina ora è una foto sola. */
      box.innerHTML = `<span class="upload-empty">${icon("video")}<strong>La copertina deve essere una foto</strong>
         <small>Tocca qui e scegli un fotogramma da questo video</small></span>`;
    } else {
      box.innerHTML = `<span class="upload-empty">${icon("image")}<strong>Foto di copertina</strong>
         <small>Nuova foto, dalle foto o da un video · trascina o incolla (Ctrl+V)</small></span>`;
    }
  };
  /* --- Scegli copertina: foto già nel tutorial, o fotogramma da un video --- */
  let coverPickerMode = null; /* "image" | "video" | null */
  let coverVideoSrc = "", coverVideoTime = 0, coverScrubbing = false;
  const fmtCoverTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  };
  const coverSources = (tipo) => {
    const seen = new Set(), out = [];
    const add = (media, label) => {
      const m = normalizeMedia(media);
      if (!m.src || m.tipo !== tipo || seen.has(m.src)) return;
      seen.add(m.src); out.push({ media: m, label });
    };
    c.passi.forEach((s, i) => normalizeMediaList(s.media)
      .forEach((m) => add(m, "Fase " + (i + 1))));
    add(c.copertina, "Copertina attuale");
    return out;
  };
  const syncCoverPickButtons = () => {
    body.querySelectorAll("[data-cover-pick]").forEach((b) => {
      const on = b.dataset.coverPick === coverPickerMode;
      b.classList.toggle("cover-action-active", on);
      b.setAttribute("aria-expanded", on ? "true" : "false");
    });
  };
  const closeCoverPicker = () => {
    coverPickerMode = null; coverScrubbing = false;
    const panel = body.querySelector("[data-cover-picker]");
    panel.querySelector("video")?.pause();
    panel.classList.add("hidden"); panel.innerHTML = "";
    syncCoverPickButtons();
  };
  const captureCoverFrame = async (video, btn) => {
    if (!video || video.readyState < 2 || !video.videoWidth) {
      toast("Aspetta che il fotogramma sia caricato, poi riprova."); return;
    }
    const old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = icon("refresh") + "<span>Creo la foto…</span>";
    try {
      video.pause();
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve, reject) => {
        try { canvas.toBlob(resolve, "image/jpeg", 0.88); }
        catch (e) { reject(e); }
      });
      if (!blob) throw new Error("fotogramma vuoto");
      const file = new File([blob], "copertina-fotogramma.jpg",
        { type: "image/jpeg", lastModified: Date.now() });
      const media = await uploadMedia(file, progress);
      c.copertina = { ...media, tipo: "image" };
      markDirty(); renderCover(); closeCoverPicker();
      toast("Copertina creata dal video ✓");
    } catch (e) {
      toast(e?.name === "SecurityError"
        ? "Il browser blocca la cattura da questo video: usa «Nuova foto»."
        : "Fotogramma non riuscito: " + (e?.message || e));
    } finally {
      if (btn.isConnected) { btn.disabled = false; btn.innerHTML = old; }
    }
  };
  const renderCoverPicker = () => {
    const panel = body.querySelector("[data-cover-picker]");
    syncCoverPickButtons();
    if (!coverPickerMode) { panel.classList.add("hidden"); panel.innerHTML = ""; return; }
    panel.classList.remove("hidden");
    if (coverPickerMode === "image") {
      const photos = coverSources("image");
      panel.innerHTML = `<div class="cover-picker-head">${icon("gallery")}
          <span><strong>Scegli una foto</strong><small>Tocca una foto del tutorial: diventa la copertina.</small></span></div>` +
        (photos.length
          ? `<div class="cover-pick-grid">${photos.map((p, i) => `
              <button type="button" class="cover-pick-btn${normalizeMedia(c.copertina).src === p.media.src ? " selected" : ""}"
                data-cover-photo="${i}" title="Usa come copertina">
                <img src="${escapeHtml(safeUrl(thumbSrc(p.media)))}"${corsAttr(thumbSrc(p.media))}${thumbFallback(p.media)} alt="" loading="lazy" decoding="async" fetchpriority="low" />
                <span>${icon("image")} ${escapeHtml(p.label)}</span></button>`).join("")}</div>`
          : `<p class="muted small">Nessuna foto nelle fasi. Aggiungi prima una foto a una fase, oppure usa «Nuova foto».</p>`);
      panel.querySelectorAll("[data-cover-photo]").forEach((btn) => {
        btn.onclick = () => {
          c.copertina = { ...photos[Number(btn.dataset.coverPhoto)].media, tipo: "image" };
          markDirty(); renderCover(); closeCoverPicker(); toast("Copertina scelta ✓");
        };
      });
      return;
    }
    const videos = coverSources("video");
    if (!videos.length) {
      panel.innerHTML = `<div class="cover-picker-head">${icon("video")}
          <span><strong>Da un video</strong><small>Nessun video nelle fasi: aggiungine uno a una fase, poi torna qui.</small></span></div>`;
      return;
    }
    if (!videos.some((v) => v.media.src === coverVideoSrc)) {
      coverVideoSrc = videos[0].media.src; coverVideoTime = 0;
    }
    panel.innerHTML = `<div class="cover-picker-head">${icon("video")}
        <span><strong>Scegli un fotogramma</strong><small>Trascina la barra, poi tocca «Usa fotogramma».</small></span></div>
      <div class="cover-pick-grid">${videos.map((v, i) => `
        <button type="button" class="cover-pick-btn${v.media.src === coverVideoSrc ? " selected" : ""}"
          data-cover-video-pick="${i}" title="Scegli questo video">
          ${videoThumbHtml(v.media)}
          <span>${icon("video")} ${escapeHtml(v.label)}</span></button>`).join("")}</div>
      <video class="cover-frame-video" data-cover-frame crossorigin="anonymous"
        src="${escapeHtml(safeUrl(coverVideoSrc))}" muted playsinline preload="auto"
        title="Tocca per riprodurre o mettere in pausa"></video>
      <div class="row cover-frame-controls">
        <button type="button" class="btn btn-sm btn-alt" data-cover-play>${icon("play")}<span>Play</span></button>
        <input type="range" class="cover-scrub" data-cover-scrub min="0" max="1000" value="0"
          aria-label="Posizione nel video" />
        <span class="cover-time" data-cover-time>0:00 / 0:00</span>
      </div>
      <div class="row" style="justify-content:flex-end">
        <button type="button" class="btn btn-yellow" data-cover-use-frame disabled>${icon("camera")}<span>Usa fotogramma</span></button>
      </div>`;
    panel.querySelectorAll("[data-cover-video-pick]").forEach((btn) => {
      btn.onclick = () => {
        coverVideoSrc = videos[Number(btn.dataset.coverVideoPick)].media.src;
        coverVideoTime = 0; renderCoverPicker();
      };
    });
    const curVideo = videos.find((v) => v.media.src === coverVideoSrc)?.media;
    if (isYouTube(curVideo)) {
      /* Da YouTube non si cattura il fotogramma (iframe): la copertina
         è la miniatura del video. */
      const frame = panel.querySelector("[data-cover-frame]");
      const img = document.createElement("img");
      img.className = "cover-frame-video";
      img.src = curVideo.thumb; img.alt = "";
      frame.replaceWith(img);
      panel.querySelector(".cover-frame-controls")?.classList.add("hidden");
      const useBtnYt = panel.querySelector("[data-cover-use-frame]");
      useBtnYt.disabled = false;
      useBtnYt.innerHTML = icon("camera") + "<span>Usa miniatura</span>";
      useBtnYt.onclick = () => {
        c.copertina = { tipo: "image", src: curVideo.thumb, thumb: curVideo.thumb,
          nome: curVideo.nome || "copertina-video" };
        markDirty(); renderCover(); closeCoverPicker();
        toast("Copertina creata dalla miniatura del video ✓");
      };
      return;
    }
    const video = panel.querySelector("[data-cover-frame]");
    const scrub = panel.querySelector("[data-cover-scrub]");
    const timeLabel = panel.querySelector("[data-cover-time]");
    const playBtn = panel.querySelector("[data-cover-play]");
    const useBtn = panel.querySelector("[data-cover-use-frame]");
    const syncTime = () => {
      timeLabel.textContent = fmtCoverTime(video.currentTime) + " / " + fmtCoverTime(video.duration);
      if (!coverScrubbing && Number.isFinite(video.duration) && video.duration > 0) {
        scrub.value = String(Math.round(video.currentTime / video.duration * 1000));
      }
    };
    const syncPlayBtn = () => {
      playBtn.innerHTML = video.paused
        ? icon("play") + "<span>Play</span>" : icon("pause") + "<span>Pausa</span>";
    };
    video.addEventListener("loadedmetadata", () => {
      /* Evita il primo fotogramma nero: parti un po' avanti. */
      const start = coverVideoTime > 0 && coverVideoTime < video.duration
        ? coverVideoTime : Math.min(1, video.duration * 0.1);
      if (start > 0) video.currentTime = start; else { useBtn.disabled = false; syncTime(); }
    });
    video.addEventListener("seeked", () => {
      coverVideoTime = video.currentTime; useBtn.disabled = false; syncTime();
    });
    video.addEventListener("timeupdate", () => { coverVideoTime = video.currentTime; syncTime(); });
    video.addEventListener("play", syncPlayBtn);
    video.addEventListener("pause", syncPlayBtn);
    video.addEventListener("error", () => {
      /* Senza CORS il video non parte con crossorigin: riprova per
         mostrarlo; la cattura, se bloccata, lo dirà con un messaggio. */
      if (video.hasAttribute("crossorigin")) {
        video.removeAttribute("crossorigin");
        video.src = safeUrl(coverVideoSrc); video.load();
      } else toast("Video non caricabile per il fotogramma.");
    });
    const togglePlay = () => {
      if (video.paused) video.play().catch(() => toast("Riproduzione negata dal browser."));
      else video.pause();
    };
    playBtn.onclick = togglePlay;
    video.onclick = togglePlay;
    scrub.addEventListener("input", () => {
      coverScrubbing = true; video.pause(); useBtn.disabled = true;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = Number(scrub.value) / 1000 * video.duration;
        coverVideoTime = video.currentTime; syncTime();
      }
    });
    scrub.addEventListener("change", () => { coverScrubbing = false; syncTime(); });
    useBtn.onclick = () => captureCoverFrame(video, useBtn);
  };
  const toggleCoverPicker = (mode) => {
    if (coverPickerMode === mode) { closeCoverPicker(); return; }
    coverPickerMode = mode; renderCoverPicker();
    body.querySelector("[data-cover-picker]")
      .scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  /* Tutti i media caricati insieme restano nella STESSA fase
     (array), in ordine di scelta: mai una fase nuova per file. */
  const appendToStep = (step, medias) => {
    if (!step) { c.passi.push({ testo: "", media: [...medias] }); return; }
    step.media = [...normalizeMediaList(step.media), ...medias];
  };
  const setCoverFiles = async (files) => {
    try {
      const medias = await uploadFiles(files, progress);
      const imgIdx = medias.findIndex((m) => m.tipo === "image");
      if (imgIdx >= 0) {
        c.copertina = { ...medias.splice(imgIdx, 1)[0], tipo: "image" };
        renderCover();
      }
      if (imgIdx >= 0 || medias.length) markDirty();
      if (medias.length) {
        appendToStep(c.passi[0], medias);
        renderSteps();
      } else if (coverPickerMode) renderCoverPicker();
      toast(imgIdx >= 0 ? "Copertina caricata."
        : "La copertina è una foto: file aggiunto alle fasi. Usa «Da video» per un fotogramma.");
    } catch (e) { toast("Errore: " + e.message); }
  };
  const uploadCover = async () => {
    try {
      const media = await pickAndUpload(progress, "image");
      if (media) {
        c.copertina = { ...media, tipo: "image" };
        markDirty(); renderCover(); closeCoverPicker(); toast("Copertina caricata.");
      }
    } catch (e) { toast("Errore: " + e.message); }
  };
  body.querySelector("[data-cover-image]").onclick = uploadCover;
  body.querySelectorAll("[data-cover-pick]").forEach((b) => {
    b.onclick = () => toggleCoverPicker(b.dataset.coverPick);
  });
  body.querySelector("[data-cover-preview]").onclick = () => {
    const cover = normalizeMedia(c.copertina);
    if (cover.src && cover.tipo === "video") {
      coverVideoSrc = cover.src; coverVideoTime = 0;
      coverPickerMode = "video"; renderCoverPicker();
      body.querySelector("[data-cover-picker]")
        .scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else uploadCover();
  };
  makeDropZone(body.querySelector("[data-cover-preview]"), setCoverFiles);
  const renderSteps = () => {
    const wrap = body.querySelector("[data-steps]");
    wrap.innerHTML = "";
    c.passi.forEach((step, i) => {
      const row = document.createElement("div");
      row.className = "step-edit";
      row.dataset.stepIndex = String(i);
      row.title = "Trascina qui una foto o un video";
      row.innerHTML = `<div class="row between">
          <span class="step-num" aria-label="Fase ${i + 1}">${i + 1}</span>
          <span class="row">
            <button type="button" class="icon-btn icon-btn-sm" data-up ${i === 0 ? "disabled" : ""} title="Sposta su" aria-label="Sposta fase su">${iconBtn("chevUp", "Su")}</button>
            <button type="button" class="icon-btn icon-btn-sm" data-down ${i === c.passi.length - 1 ? "disabled" : ""} title="Sposta giù" aria-label="Sposta fase giù">${iconBtn("chevDown", "Giù")}</button>
            <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del title="Elimina fase" aria-label="Elimina fase">${iconBtn("trash", "Elimina")}</button>
          </span></div>
        <textarea rows="2" data-step-text placeholder="Cosa fai in questa fase?">${escapeHtml(step.testo)}</textarea>
        <div class="step-media-row">
          ${normalizeMediaList(step.media).length
            ? `<span class="step-media-grid">${normalizeMediaList(step.media).map((m, k) => `
              <span class="step-media-cell">
                ${m.tipo === "video"
                  ? (isYouTube(m)
                    ? `<img class="thumb thumb-video" src="${escapeHtml(m.thumb)}" alt="" loading="lazy" title="Video" />`
                    : `<video class="thumb thumb-video" src="${escapeHtml(safeUrl(m.src))}" controls preload="metadata" muted playsinline title="Anteprima video"></video>`)
                  : `<img class="thumb" src="${escapeHtml(safeUrl(thumbSrc(m)))}"${corsAttr(thumbSrc(m))}${thumbFallback(m)} alt="" loading="lazy" decoding="async" fetchpriority="low" />`}
                <small class="media-caption">${icon(m.tipo === "video" ? "video" : "image")} ${k + 1}${m.nome ? " · " + escapeHtml(m.nome) : ""}</small>
                <span class="step-media-actions">
                  <button type="button" class="icon-btn icon-btn-sm" data-media-left="${k}" ${k === 0 ? "disabled" : ""} title="Sposta prima" aria-label="Sposta media prima">${iconBtn("chevLeft", "Prima")}</button>
                  <button type="button" class="icon-btn icon-btn-sm" data-media-right="${k}" ${k === normalizeMediaList(step.media).length - 1 ? "disabled" : ""} title="Sposta dopo" aria-label="Sposta media dopo">${iconBtn("chevRight", "Dopo")}</button>
                  ${isYouTube(m) ? `<button type="button" class="icon-btn icon-btn-sm" data-media-cap="${k}" title="Capitoli del video" aria-label="Capitoli del video">${iconBtn("list", "Capitoli")}</button>` : ""}
                  <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-media-del="${k}" title="Togli dalla fase" aria-label="Togli media dalla fase">${iconBtn("trash", "Togli")}</button>
                </span>
              </span>`).join("")}</span>`
            : `<span class="upload-empty upload-empty-sm">${icon("image")}<small>Trascina o incolla foto/video qui (anche più file insieme)</small></span>`}
          <span class="row">
            <button type="button" class="btn btn-sm btn-yellow" data-step-media
              title="Aggiungi più foto e video a questa fase (selezione multipla)">${icon("gallery")}<span>Foto/Video</span></button>
            <button type="button" class="btn btn-sm btn-alt" data-step-youtube
              title="Aggiungi un video da link">${icon("video")}<span>Da link</span></button>
          </span>
        </div>`;
      row.querySelector("[data-step-text]").oninput = (e) => step.testo = e.target.value;
      row.querySelector("[data-up]").onclick = () => {
        [c.passi[i - 1], c.passi[i]] = [c.passi[i], c.passi[i - 1]];
        markDirty(); renderSteps();
      };
      row.querySelector("[data-down]").onclick = () => {
        [c.passi[i + 1], c.passi[i]] = [c.passi[i], c.passi[i + 1]];
        markDirty(); renderSteps();
      };
      row.querySelector("[data-del]").onclick = () => {
        c.passi.splice(i, 1);
        if (!c.passi.length) c.passi.push({ testo: "", media: [] });
        markDirty(); renderSteps();
      };
      const addMedias = (medias) => {
        if (!medias.length) return;
        appendToStep(step, medias);
        markDirty(); renderSteps();
        toast(medias.length + (medias.length === 1
          ? " media aggiunto alla fase " + (i + 1) + "."
          : " media aggiunti alla fase " + (i + 1) + " in ordine."));
      };
      const setStepFiles = async (files) => {
        try { addMedias(await uploadFiles(files, progress)); }
        catch (e) { toast("Errore: " + e.message); }
      };
      const up = async () => {
        try { addMedias(await pickMultipleAndUpload(progress, "all")); }
        catch (e) { toast("Errore: " + e.message); }
      };
      row.querySelector("[data-step-media]").onclick = up;
      row.querySelector("[data-step-youtube]").onclick = () => {
        const link = prompt("Incolla il link del video:");
        if (!link) return;
        const m = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/)
          || link.trim().match(/^([A-Za-z0-9_-]{11})$/);
        if (!m) return toast("Link non riconosciuto.");
        addMedias([{ tipo: "video", provider: "youtube", youtubeId: m[1],
          nome: "Video", src: ytEmbed(m[1]), thumb: ytThumb(m[1]) }]);
      };
      /* Ordinamento/eliminazione dei singoli media nella fase. */
      row.querySelectorAll("[data-media-del]").forEach((btn) => {
        btn.onclick = () => {
          step.media = normalizeMediaList(step.media);
          step.media.splice(Number(btn.dataset.mediaDel), 1);
          markDirty(); renderSteps(); toast("Media tolto dalla fase.");
        };
      });
      const moveMedia = (k, dir) => {
        step.media = normalizeMediaList(step.media);
        const j = k + dir;
        if (j < 0 || j >= step.media.length) return;
        [step.media[k], step.media[j]] = [step.media[j], step.media[k]];
        markDirty(); renderSteps();
      };
      row.querySelectorAll("[data-media-cap]").forEach((btn) => {
        btn.onclick = () => {
          step.media = normalizeMediaList(step.media);
          const m = step.media[Number(btn.dataset.mediaCap)];
          if (!m) return;
          const cur = ytCapitoliOf(m)
            .map((c) => ytFmt(c.t) + " " + c.titolo).join("\n");
          const text = prompt(
            "Capitoli, uno per riga: minuto:secondi Titolo\n" +
            "Esempio: 0:30 Preparazione\nVuoto = nessun capitolo.", cur);
          if (text == null) return;
          const caps = ytParseCapitoli(text);
          if (caps.length) m.capitoli = caps; else delete m.capitoli;
          markDirty(); renderSteps();
          toast(caps.length ? caps.length + " capitoli salvati."
            : "Capitoli tolti.");
        };
      });
      row.querySelectorAll("[data-media-left]").forEach((btn) => {
        btn.onclick = () => moveMedia(Number(btn.dataset.mediaLeft), -1);
      });
      row.querySelectorAll("[data-media-right]").forEach((btn) => {
        btn.onclick = () => moveMedia(Number(btn.dataset.mediaRight), 1);
      });
      makeDropZone(row, setStepFiles);
      wrap.appendChild(row);
    });
    /* Le sorgenti copertina (foto/video delle fasi) restano aggiornate. */
    if (coverPickerMode) renderCoverPicker();
  };
  body.querySelector("[data-split]").onclick = () => {
    const lines = body.querySelector("[data-multiline]").value
      .split(/\r?\n/).map((l) => l.replace(/^\s*\d+[\.\)]\s*/, "").trim()).filter(Boolean);
    if (!lines.length) return toast("Scrivi almeno una riga.");
    const oldMedia = c.passi.map((s) => normalizeMediaList(s.media));
    c.passi = lines.map((testo, i) => ({ testo, media: oldMedia[i] || [] }));
    /* Se le righe sono meno delle fasi vecchie, i media in più non
       si perdono: vanno in coda all'ultima fase. */
    if (oldMedia.length > lines.length && c.passi.length) {
      c.passi[c.passi.length - 1].media.push(...oldMedia.slice(lines.length).flat());
    }
    markDirty(); renderSteps(); toast("Fasi create: ora puoi sostituire le foto.");
  };
  body.querySelector("[data-add-step]").onclick = () => {
    c.passi.push({ testo: "", media: [] });
    markDirty(); renderSteps();
  };
  /* Anti doppio invio: un salvataggio alla volta, pulsanti bloccati. */
  let saving = false;
  const save = async (stato) => {
    if (saving) return null;
    saving = true;
    const footBtns = [...foot.querySelectorAll("button")];
    footBtns.forEach((b) => { b.disabled = true; });
    try { return await saveInner(stato); }
    finally {
      saving = false;
      footBtns.forEach((b) => { if (b.isConnected) b.disabled = false; });
    }
  };
  const saveInner = async (stato) => {
    syncInputs();
    if (!c.titolo) { toast("Il titolo è obbligatorio."); return null; }
    /* Copertina = una foto: un vecchio video non scelto come fotogramma
       viene conservato come fase, non salvato come copertina. */
    const coverNow = normalizeMedia(c.copertina);
    if (coverNow.src && coverNow.tipo === "video") {
      if (!c.passi.some((s) => normalizeMediaList(s.media)
          .some((m) => m.src === coverNow.src))) {
        if (!c.passi.length) c.passi.push({ testo: "", media: [] });
        c.passi[0].media = [clone(coverNow), ...normalizeMediaList(c.passi[0].media)];
      }
      c.copertina = { tipo: "image", src: "" };
      renderCover(); renderSteps();
    }
    c.passi = c.passi
      .map((s) => ({ testo: s.testo, media: normalizeMediaList(s.media) }))
      .filter((s) => s.testo.trim() || s.media.length);
    if (!c.passi.length) c.passi = [{ testo: "", media: [] }];
    /* La lista nell'editor deve seguire le fasi filtrate: niente
       fasi "fantasma" su cui poi eliminare/operare a vuoto. */
    renderSteps();
    let res;
    if (draftTutorial.id) {
      res = await state.sb.from("tutorials")
        .update({ bozza: c, stato }).eq("id", draftTutorial.id).select("*").maybeSingle();
    } else {
      res = await state.sb.from("tutorials")
        .insert({ bozza: c, stato }).select("*").maybeSingle();
    }
    if (res.error) { toast("Errore: " + res.error.message); return null; }
    forgetPendingVideos(c.passi.flatMap((st) =>
      normalizeMediaList(st.media).map((m) => youtubeIdOf(m)).filter(Boolean)));
    draftTutorial.justSaved = true;
    try { localStorage.removeItem(localDraftKey(draftTutorial.id)); } catch (_) {}
    draftTutorial.id = res.data.id;
    draftTutorial.stato = stato;
    await loadTutorials(); renderAll();
    return res.data;
  };
  foot.querySelector("[data-save-draft]").onclick = async () => {
    if (await save("bozza")) toast("Bozza salvata.");
  };
  foot.querySelector("[data-submit-review]").onclick = async () => {
    if (await save("attesa")) {
      closeModal();
      toast(canModerate() ? "Inviato in revisione (puoi approvarlo dalla coda)."
                          : "Inviato in revisione: riceverai una notifica.");
    }
  };
  foot.querySelector("[data-preview]").onclick = async () => {
    syncInputs();
    const saved = await save(draftTutorial.stato === "attesa" ? "attesa" : "bozza");
    if (!saved) return;
    closeModal();
    const t = state.tutorials.find((x) => x.id === draftTutorial.id);
    if (t) { state.drawerId = t.id; renderDrawer(t, clone(c)); loadComments(t); }
  };
  const approveBtn = foot.querySelector("[data-approve]");
  if (approveBtn) approveBtn.onclick = async () => {
    const saved = await save("attesa");
    if (!saved) return;
    const { error } = await state.sb.rpc("modera",
      { tid: draftTutorial.id, ok: true, motivo: null, contenuto: c });
    if (error) return toast("Errore: " + error.message);
    await loadTutorials(); closeModal(); renderAll(); toast("Approvato e pubblicato.");
  };
  const delBtn = foot.querySelector("[data-delete]");
  if (delBtn) delBtn.onclick = async () => {
    const existing = state.tutorials.find((x) => x.id === draftTutorial.id);
    if (existing) { closeModal(); await deleteTutorial(existing); }
  };
  /* Incolla immagini: nella fase sotto il cursore, altrimenti copertina/fasi nuove. */
  card.addEventListener("paste", async (e) => {
    const files = mediaFilesFrom(e.clipboardData);
    if (!files.length) return;
    e.preventDefault();
    const stepRow = e.target.closest?.("[data-step-index]");
    try {
      const medias = await uploadFiles(files, progress);
      if (stepRow) {
        const i = Number(stepRow.dataset.stepIndex);
        appendToStep(c.passi[i], medias);
        renderSteps();
      } else if (normalizeMedia(c.copertina).tipo !== "image" || !c.copertina?.src) {
        /* In copertina solo una foto: il resto va nelle fasi. */
        const imgIdx = medias.findIndex((m) => m.tipo === "image");
        if (imgIdx >= 0) {
          c.copertina = { ...medias.splice(imgIdx, 1)[0], tipo: "image" };
          renderCover();
        }
        if (medias.length) appendToStep(c.passi[c.passi.length - 1], medias);
        if (medias.length) renderSteps();
        else if (coverPickerMode) renderCoverPicker();
      } else {
        if (medias.length) appendToStep(c.passi[c.passi.length - 1], medias);
        renderSteps();
      }
      markDirty();
      toast("Immagine incollata e caricata.");
    } catch (err) { toast("Errore: " + err.message); }
  });
  /* Bozza locale: salvataggio automatico + ripristino */
  const draftKey = localDraftKey(id);
  if (!restoredContent) {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
      if (saved?.content && JSON.stringify(saved.content) !== JSON.stringify(c)) {
        const box = body.querySelector("[data-local-draft]");
        box.innerHTML = `<div class="warn">Bozza locale non inviata del
          ${escapeHtml(new Date(saved.savedAt).toLocaleString("it-IT"))}:
          <button type="button" class="btn btn-sm btn-yellow" data-restore-local>Ripristina</button>
          <button type="button" class="btn btn-sm btn-alt" data-discard-local>Scarta</button></div>`;
        box.querySelector("[data-restore-local]").onclick = () =>
          openTutorialEditor(id, saved.content);
        box.querySelector("[data-discard-local]").onclick = () => {
          try { localStorage.removeItem(draftKey); } catch (_) {}
          box.innerHTML = "";
        };
      }
    } catch (_) { /* bozza locale illeggibile: ignora */ }
  }
  function autosave() {
    if (!document.body.contains(card) || draftTutorial.justSaved) return;
    try {
      syncInputs();
      safeSet(draftKey,
        JSON.stringify({ savedAt: Date.now(), content: clone(c) }));
      const note = body.querySelector("[data-autosave-note]");
      if (note) note.textContent = "Bozza salvata alle " +
        new Date().toLocaleTimeString("it-IT") + " su questo dispositivo.";
    } catch (_) { /* storage pieno/non disponibile */ }
  }
  card.addEventListener("input", markDirty);
  card.addEventListener("change", markDirty);
  const autosaveInterval = setInterval(() => {
    if (!document.body.contains(card)) { clearInterval(autosaveInterval); return; }
    autosave();
  }, 15000);
  renderCover(); renderSteps();
  /* Video caricati ma mai salvati: proponi di recuperarli. */
  const pend = pendingVideos().filter((v) =>
    !c.passi.some((st) => normalizeMediaList(st.media)
      .some((m) => youtubeIdOf(m) === v.id)));
  if (pend.length) {
    const box = body.querySelector("[data-pending-videos]");
    box.innerHTML = pend.map((v, i) => `<div class="warn">Video caricato ma non salvato:
      <strong>${escapeHtml(v.nome)}</strong>
      <button type="button" class="btn btn-sm btn-yellow" data-pend-add="${i}">Aggiungi alla prima fase</button>
      <button type="button" class="btn btn-sm btn-alt" data-pend-drop="${i}">Ignora</button></div>`).join("");
    box.querySelectorAll("[data-pend-add]").forEach((btn) => btn.onclick = () => {
      const v = pend[Number(btn.dataset.pendAdd)];
      if (!c.passi.length) c.passi.push({ testo: "", media: [] });
      appendToStep(c.passi[0], [{ tipo: "video", provider: "youtube",
        youtubeId: v.id, nome: v.nome, src: ytEmbed(v.id), thumb: ytThumb(v.id) }]);
      markDirty(); renderSteps(); btn.closest(".warn").remove();
      toast("Video aggiunto alla prima fase: salva per confermare.");
    });
    box.querySelectorAll("[data-pend-drop]").forEach((btn) => btn.onclick = () => {
      forgetPendingVideos([pend[Number(btn.dataset.pendDrop)].id]);
      btn.closest(".warn").remove();
    });
  }
}

/* ================= Modifica sito ================= */
async function loadSiteDraft() {
  if (state.siteDraft) return;
  const { data } = await state.sb.from("site_config")
    .select("config").eq("id", "bozza").maybeSingle();
  state.siteDraft = data?.config?.pagine?.length
    ? normalizeConfig(data.config) : clone(state.sitePublic);
  state.savedDraftJson = JSON.stringify(state.siteDraft);
}
function draftDirty() {
  return Boolean(state.siteDraft) && state.savedDraftJson !== null &&
    JSON.stringify(state.siteDraft) !== state.savedDraftJson;
}
/* Uscita dalla modifica (pulsante Modifica o Fine modifica): se la
   bozza ha modifiche non ancora salvate (l'autosalvataggio è dopo
   1,2 s, o un salvataggio è fallito) si chiede prima. */
async function requestExitSiteEditing() {
  if (!state.editing) return;
  if (!draftDirty()) {
    await exitSiteEditing();
    toast("Modalità modifica chiusa.");
    return;
  }
  const choice = await choiceDialog(
    "Ci sono modifiche non salvate nella bozza del sito. Cosa vuoi fare?",
    [{ value: "annulla", label: "Resta in modifica", cls: "btn-alt", icon: "x" },
     { value: "abbandona", label: "Chiudi senza salvare", cls: "btn-primary", icon: "trash" },
     { value: "salva", label: "Salva e chiudi", cls: "btn-yellow", icon: "save" }]);
  if (choice === "salva") {
    clearTimeout(saveDraftTimer);
    if (await saveSiteDraft(true)) {
      await exitSiteEditing();
      toast("Modalità modifica chiusa.");
    } /* salvataggio fallito: si resta in modifica, avviso già mostrato */
  } else if (choice === "abbandona") {
    clearTimeout(saveDraftTimer);
    state.siteDraft = normalizeConfig(JSON.parse(state.savedDraftJson));
    state.undoStack = []; state.redoStack = [];
    if (!state.siteDraft.pagine.some((p) => p.id === state.pageId)) {
      state.pageId = state.siteDraft.pagine[0]?.id;
    }
    await exitSiteEditing();
    toast("Modifiche non salvate abbandonate.");
  }
  /* annulla / chiusura modale: si resta in modifica */
}
async function enterSiteEditing() {
  if (!canEditSite()) { toast("Non hai i permessi per modificare il sito."); return; }
  await loadSiteDraft();
  state.editing = true; state.previewDraft = false;
  /* Solo la barra in basso: il pannello si apre con "Pannello" o selezionando. */
  state.layersOpen = false; state.layersCollapsed = false;
  await claimEditLock();
  renderAll();
  toast("Modalità modifica attiva.");
}
async function exitSiteEditing(silent) {
  state.editing = false; state.previewDraft = false;
  state.selectedBlockId = null; state.dragMode = false; state.layersOpen = false;
  await releaseEditLock();
  if (!silent) renderAll();
}
async function claimEditLock() {
  try {
    const { data: locks } = await state.sb.from("edit_locks").select("*").eq("scope", "sito");
    const other = (locks || []).find((l) => l.user_id !== state.user.id &&
      Date.now() - new Date(l.aggiornato).getTime() < 90000);
    state.otherLock = other || null;
    const banner = $("lock-banner");
    if (other) {
      banner.classList.remove("hidden");
      banner.textContent = "Attenzione: " + (other.user_email || "Un altro utente") +
        " sta modificando il sito ora: le modifiche simultanee possono sovrascriversi.";
    } else banner.classList.add("hidden");
    const beat = async () => {
      await state.sb.from("edit_locks").upsert({
        scope: "sito", user_id: state.user.id,
        user_email: state.user.email, aggiornato: new Date().toISOString()
      });
    };
    await beat();
    clearInterval(state.lockTimer);
    state.lockTimer = setInterval(beat, 30000);
  } catch (e) { console.warn("Edit lock:", e); }
}
async function releaseEditLock() {
  clearInterval(state.lockTimer); state.lockTimer = null;
  $("lock-banner").classList.add("hidden");
  if (state.sb && state.user) {
    try {
      await state.sb.from("edit_locks").delete()
        .eq("scope", "sito").eq("user_id", state.user.id);
    } catch (_) { /* ignora */ }
  }
}
window.addEventListener("beforeunload", () => {
  if (state.editing && state.user) {
    fetch(SUPABASE_URL + "/rest/v1/edit_locks?scope=eq.sito&user_id=eq." + state.user.id, {
      method: "DELETE", keepalive: true,
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY,
                 Authorization: "Bearer " + (state.accessToken || SUPABASE_PUBLISHABLE_KEY) }
    }).catch(() => {});
  }
});
const UNDO_MAX = 50;
function pushUndo() {
  if (!state.siteDraft) return;
  const snap = JSON.stringify(state.siteDraft);
  if (state.undoStack[state.undoStack.length - 1] !== snap) {
    state.undoStack.push(snap);
    if (state.undoStack.length > UNDO_MAX) state.undoStack.shift();
  }
  state.redoStack = [];
  updateUndoButtons();
}
function updateUndoButtons() {
  const canUndo = state.undoStack.length > 0;
  const canRedo = state.redoStack.length > 0;
  document.querySelectorAll("[data-undo-btn]").forEach((b) => {
    b.disabled = !canUndo;
    b.classList.toggle("has-history", canUndo);
    b.title = canUndo
      ? "Annulla ultima modifica (Ctrl+Z) · " + state.undoStack.length + " passi"
      : "Niente da annullare";
  });
  document.querySelectorAll("[data-redo-btn]").forEach((b) => {
    b.disabled = !canRedo;
    b.classList.toggle("has-history", canRedo);
    b.title = canRedo
      ? "Ripeti modifica annullata (Ctrl+Shift+Z) · " + state.redoStack.length + " passi"
      : "Niente da ripetere";
  });
}
function restoreDraftSnapshot(snap) {
  state.siteDraft = normalizeConfig(JSON.parse(snap));
  if (!state.siteDraft.pagine.some((p) => p.id === state.pageId)) {
    state.pageId = state.siteDraft.pagine[0]?.id;
  }
  const page = currentPage();
  if (state.selectedBlockId &&
      !page?.blocchi.some((b) => b.id === state.selectedBlockId)) {
    state.selectedBlockId = null;
  }
  renderAll();
  scheduleSaveDraft();
  updateUndoButtons();
}
function performUndo() {
  if (!state.siteDraft) return;
  const current = JSON.stringify(state.siteDraft);
  let prev = state.undoStack.pop();
  while (prev && prev === current) prev = state.undoStack.pop();
  if (!prev) { updateUndoButtons(); toast("Niente da annullare."); return; }
  state.redoStack.push(current);
  if (state.redoStack.length > UNDO_MAX) state.redoStack.shift();
  restoreDraftSnapshot(prev);
  toast("Modifica annullata" + (state.undoStack.length
    ? " · ancora " + state.undoStack.length + " passi" : "") + ".");
}
function performRedo() {
  if (!state.siteDraft) return;
  const current = JSON.stringify(state.siteDraft);
  let next = state.redoStack.pop();
  while (next && next === current) next = state.redoStack.pop();
  if (!next) { updateUndoButtons(); toast("Niente da ripetere."); return; }
  state.undoStack.push(current);
  if (state.undoStack.length > UNDO_MAX) state.undoStack.shift();
  restoreDraftSnapshot(next);
  toast("Modifica ripetuta.");
}
let saveDraftTimer = null;
function scheduleSaveDraft() {
  clearTimeout(saveDraftTimer);
  saveDraftTimer = setTimeout(() => saveSiteDraft(false), 1200);
}
/* Registro azioni sito: chi salva/pubblica la bozza finisce in
   audit_logs (visibile in Studio). Limite onesto: è il client a
   scrivere il log; chi scrive site_config via API diretta bypassa
   questo registro — la sezione 12 aggiunge un trigger nel DB che
   registra comunque ogni scrittura su site_config. */
async function logSiteAction(azione, dettaglio) {
  if (!state.user || state.demo) return;
  try {
    await state.sb.from("audit_logs").insert({
      attore_email: state.user.email, azione, dettaglio });
  } catch (_) { /* il log non deve bloccare il salvataggio */ }
}
async function saveSiteDraft(notify) {
  if (!state.siteDraft || !canEditSite()) return false;
  const sentJson = JSON.stringify(state.siteDraft);
  const { error } = await state.sb.from("site_config")
    .upsert({ id: "bozza", config: state.siteDraft });
  if (error) { toast("Salvataggio bozza fallito: " + error.message); return false; }
  state.savedDraftJson = sentJson;
  if (!isSuper()) logSiteAction("SALVA_BOZZA_SITO",
    "Bozza sito salvata da " + (state.profile?.ruolo || "revisore"));
  if (notify) toast("Bozza del sito salvata.");
  return true;
}
async function publishSite() {
  if (!await saveSiteDraft(false)) return;
  if (!await confirmDialog("Pubblicare la bozza del sito? La versione precedente resta nello storico (10 versioni).")) return;
  const { error } = await state.sb.rpc("pubblica_sito");
  if (error) return toast("Pubblicazione fallita: " + error.message);
  logSiteAction("PUBBLICA_SITO", "Sito pubblicato da " +
    (state.profile?.ruolo || "utente"));
  state.sitePublic = clone(state.siteDraft);
  state.previewDraft = false;
  renderAll(); toast("Sito pubblicato.");
}
function selectedBlock() {
  return currentPage()?.blocchi.find((b) => b.id === state.selectedBlockId) || null;
}
function blockEditableByMe(blk) {
  if (isSuper()) return true;
  if (blk.tipo === "annuncio") return hasPermesso("annunci");
  if (blk.tipo === "esposizione") return hasPermesso("esposizione");
  return false;
}
function selectBlock(id) {
  const blk = currentPage()?.blocchi.find((b) => b.id === id);
  if (!blk) return;
  if (!blockEditableByMe(blk)) {
    toast("Il tuo ruolo può modificare solo blocchi annunci/esposizione abilitati.");
    return;
  }
  if (blk.bloccato && !isSuper()) { toast("Elemento bloccato."); return; }
  state.selectedBlockId = id;
  /* Selezionare un elemento apre il pannello (su ogni schermo). */
  state.layersOpen = true; state.layersCollapsed = false;
  renderBlocks(); renderQuickBar(); renderEditBanner();
}
function mutateDraft(fn, save) {
  pushUndo(); fn(); renderAll();
  if (save !== false) scheduleSaveDraft();
}
function renderQuickBar() {
  const bar = $("quick-bar");
  const blk = state.editing ? selectedBlock() : null;
  if (!blk) { bar.classList.add("hidden"); bar.innerHTML = ""; return; }
  bar.classList.remove("hidden");
  ensureLayers(currentPage());
  bar.innerHTML = `<span class="qb-label">${icon(BLOCK_ICONS[blk.tipo] || "cube")}
    <span>${escapeHtml(BLOCK_TYPES[blk.tipo] || blk.tipo)} · L${blk.livello}${blk.bloccato ? " · bloccato" : ""}</span></span>`;
  const add = (name, label, fn, cls, short) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "icon-btn " + (cls || "");
    b.innerHTML = iconBtn(name, short || label); b.title = label; b.setAttribute("aria-label", label);
    b.onclick = fn; bar.appendChild(b); return b;
  };
  add("type", "Modifica testo", quickEditText, "", "Testo");
  add("gallery", "Aggiungi foto e video (selezione multipla)", () => quickAddMedia(), "", "Media");
  add("panel", state.layersOpen ? "Nascondi pannello" : "Pannello di modifica",
    () => { state.layersOpen = !state.layersOpen; state.layersCollapsed = false; renderAll(); },
    state.layersOpen ? "icon-btn-accent" : "", "Pannello");
  add("move", state.dragMode ? "Trascinamento attivo" : "Trascina da qualsiasi punto",
    () => { state.dragMode = !state.dragMode; renderAll(); },
    state.dragMode ? "icon-btn-accent" : "", "Muovi");
  add("settings", "Proprietà avanzate", () => openAdvancedPanel(blk), "", "Opzioni");
  add("trash", "Elimina elemento", async () => {
    if (!await confirmDialog("Eliminare questo elemento? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
    trashAdd("elemento", (BLOCK_TYPES[blk.tipo] || blk.tipo) + " · " +
      (blk.contenuto?.titolo || blk.contenuto?.etichetta || "elemento"),
      { pagina_id: currentPage()?.id || "", blocco: blk });
    mutateDraft(() => {
      const page = currentPage();
      page.blocchi = page.blocchi.filter((b) => b.id !== blk.id);
      state.selectedBlockId = null;
    });
  }, "icon-btn-danger", "Elimina");
  add("x", "Deseleziona", () => {
    state.selectedBlockId = null; renderBlocks(); renderQuickBar();
  }, "", "Chiudi");
}
function moveBlock(dir) {
  const page = currentPage();
  const i = page.blocchi.findIndex((b) => b.id === state.selectedBlockId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= page.blocchi.length) return;
  mutateDraft(() => { [page.blocchi[i], page.blocchi[j]] = [page.blocchi[j], page.blocchi[i]]; });
}
/* azione: "avanti" | "indietro" | "primo" (in primo piano) | "fondo" (in fondo) */
function changeLayer(blockId, azione) {
  const page = currentPage();
  if (!page) return;
  ensureLayers(page);
  const blk = page.blocchi.find((b) => b.id === blockId);
  if (!blk) return;
  if (!blockEditableByMe(blk)) {
    toast("Permesso insufficiente per questo blocco."); return;
  }
  if (blk.bloccato) { toast("Elemento bloccato: sbloccalo dalle proprietà avanzate."); return; }
  const ordered = [...page.blocchi].sort((a, b) => a.livello - b.livello); /* fondo → primo piano */
  const i = ordered.findIndex((b) => b.id === blockId);
  let j = i;
  if (azione === "avanti") j = Math.min(i + 1, ordered.length - 1);
  else if (azione === "indietro") j = Math.max(i - 1, 0);
  else if (azione === "primo") j = ordered.length - 1;
  else if (azione === "fondo") j = 0;
  if (j === i) {
    toast(azione === "primo" || azione === "avanti"
      ? "È già in primo piano." : "È già in fondo.");
    return;
  }
  mutateDraft(() => {
    ordered.splice(i, 1);
    ordered.splice(j, 0, blk);
    ordered.forEach((b, pos) => { b.livello = pos + 1; });
  });
}
/* Pannello editor laterale: Aggiungi (griglia icone) + Elemento selezionato
   (colori, icona, azioni) + Livelli. Lato/larghezza regolabili e salvati. */
function addBlockOfType(tipo) {
  if (!isSuper()) { toast("Solo il super amministratore aggiunge nuovi elementi."); return; }
  const blk = emptyBlock(tipo);
  mutateDraft(() => {
    ensureLayers(currentPage());
    blk.livello = currentPage().blocchi.length + 1;
    currentPage().blocchi.push(blk);
    state.selectedBlockId = blk.id;
  });
  requestAnimationFrame(() =>
    document.querySelector(`[data-block-id="${CSS.escape(blk.id)}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" }));
}
function renderEditorPanel() {
  const panel = $("layers-panel");
  if (!panel) return;
  if (!state.editing || !state.layersOpen) {
    panel.classList.add("hidden");
    document.body.classList.remove("panel-open", "panel-left");
    return;
  }
  const page = currentPage();
  panel.classList.remove("hidden");
  panel.classList.toggle("collapsed", state.layersCollapsed);
  panel.classList.toggle("side-left", state.panelSide === "left");
  document.documentElement.style.setProperty("--panel-w", state.panelWidth + "px");
  if (innerWidth > 820) panel.style.width = state.panelWidth + "px";
  else panel.style.width = "";
  document.body.classList.add("panel-open");
  document.body.classList.toggle("panel-left", state.panelSide === "left");
  const title = panel.querySelector("[data-layers-title]");
  if (title) title.textContent = "Modifica · " + (page?.titolo || "");
  const collapseBtn = $("layers-collapse");
  if (collapseBtn) collapseBtn.innerHTML = iconBtn(state.layersCollapsed ? "chevUp" : "chevDown", state.layersCollapsed ? "Apri" : "Riduci");

  /* --- Aggiungi: griglia di icone --- */
  const addGrid = panel.querySelector("[data-add-blocks]");
  const addNote = panel.querySelector("[data-add-note]");
  addGrid.innerHTML = "";
  for (const [tipo, label] of Object.entries(BLOCK_TYPES)) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "add-tile";
    b.innerHTML = icon(BLOCK_ICONS[tipo] || "cube") + `<span>${escapeHtml(label)}</span>`;
    b.title = "Aggiungi: " + label;
    b.setAttribute("aria-label", "Aggiungi elemento " + label);
    b.disabled = !isSuper();
    b.onclick = () => addBlockOfType(tipo);
    addGrid.appendChild(b);
  }
  addNote?.classList.toggle("hidden", isSuper());

  /* --- Elemento selezionato --- */
  const sel = panel.querySelector("[data-selection]");
  const blk = selectedBlock();
  sel.innerHTML = "";
  if (!blk) {
    sel.innerHTML = `<p class="panel-note">Tocca un elemento nella pagina per modificarlo.</p>`;
  } else {
    const editable = blockEditableByMe(blk);
    const st = blk.stile || (blk.stile = {});
    const head = document.createElement("div");
    head.className = "sel-head";
    head.innerHTML = `<span class="sel-type">${icon(BLOCK_ICONS[blk.tipo] || "cube")}
      <span><strong>${escapeHtml(BLOCK_TYPES[blk.tipo] || blk.tipo)}</strong>
      <small>${escapeHtml(blockShortTitle(blk).slice(0, 42))} · Livello ${blk.livello}</small></span></span>`;
    sel.appendChild(head);

    const actions = document.createElement("div");
    actions.className = "sel-actions";
    const act = (name, label, fn, cls, short) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "icon-btn " + (cls || "");
      b.innerHTML = iconBtn(name, short || label); b.title = label; b.setAttribute("aria-label", label);
      b.disabled = !editable;
      b.onclick = fn; actions.appendChild(b); return b;
    };
    act("type", "Modifica testo", quickEditText, "", "Testo");
    act("gallery", "Aggiungi foto e video (selezione multipla)", () => quickAddMedia(), "", "Media");
    act(blk.visibile === false ? "eyeOff" : "eye",
      blk.visibile === false ? "Mostra elemento" : "Nascondi elemento",
      () => mutateDraft(() => blk.visibile = blk.visibile === false), "",
      blk.visibile === false ? "Mostra" : "Nascondi");
    act(blk.bloccato ? "lock" : "unlock",
      blk.bloccato ? "Sblocca elemento" : "Blocca elemento",
      () => mutateDraft(() => blk.bloccato = !blk.bloccato), "",
      blk.bloccato ? "Sblocca" : "Blocca");
    act("settings", "Proprietà avanzate", () => openAdvancedPanel(blk), "", "Opzioni");
    act("trash", "Elimina elemento", async () => {
      if (!await confirmDialog("Eliminare questo elemento? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
      trashAdd("elemento", (BLOCK_TYPES[blk.tipo] || blk.tipo) + " · " +
        (blk.contenuto?.titolo || blk.contenuto?.etichetta || "elemento"),
        { pagina_id: currentPage()?.id || "", blocco: blk });
      mutateDraft(() => {
        const pg = currentPage();
        pg.blocchi = pg.blocchi.filter((b) => b.id !== blk.id);
        state.selectedBlockId = null;
      });
    }, "icon-btn-danger", "Elimina");
    sel.appendChild(actions);

    /* Colori sfondo / testo */
    const colors = document.createElement("div");
    colors.className = "sel-colors";
    const colorField = (label, key, fallback) => {
      const wrap = document.createElement("label");
      wrap.className = "color-field";
      wrap.innerHTML = `<span>${label}</span>`;
      const input = document.createElement("input");
      input.type = "color"; input.value = st[key] || fallback;
      input.title = label; input.setAttribute("aria-label", label);
      input.disabled = !editable || blk.bloccato;
      let undoDone = false;
      input.addEventListener("focus", () => { if (!undoDone) { pushUndo(); undoDone = true; } });
      input.addEventListener("input", () => {
        st[key] = input.value;
        /* Aggiorna solo il blocco: ri-renderizzare chiuderebbe il selettore colore. */
        const sec = document.querySelector(`[data-block-id="${CSS.escape(blk.id)}"]`);
        if (sec) sec.style[key === "bg" ? "backgroundColor" : "color"] = input.value;
        scheduleSaveDraft();
      });
      const clear = document.createElement("button");
      clear.type = "button"; clear.className = "icon-btn icon-btn-sm";
      clear.innerHTML = iconBtn("x", "Togli"); clear.title = "Rimuovi " + label.toLowerCase();
      clear.setAttribute("aria-label", clear.title);
      clear.disabled = input.disabled;
      clear.onclick = () => mutateDraft(() => { st[key] = ""; });
      wrap.append(input, clear);
      return wrap;
    };
    colors.append(colorField("Sfondo", "bg", "#ffffff"),
                  colorField("Testo", "colore", "#111111"));
    sel.appendChild(colors);

    /* Icona dell'elemento */
    const iconTitle = document.createElement("p");
    iconTitle.className = "panel-note"; iconTitle.textContent = "Icona";
    sel.appendChild(iconTitle);
    const iconGrid = document.createElement("div");
    iconGrid.className = "icon-grid";
    for (const name of PICKABLE_ICONS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "icon-pick" + ((blk.contenuto.icona || "") === name ? " active" : "");
      b.innerHTML = iconBtn(name || "none", name || "Nessuna");
      b.title = name ? "Icona: " + name : "Nessuna icona";
      b.setAttribute("aria-label", b.title);
      b.disabled = !editable || blk.bloccato;
      b.onclick = () => mutateDraft(() => { blk.contenuto.icona = name; });
      iconGrid.appendChild(b);
    }
    sel.appendChild(iconGrid);

    /* Livello + posizione nella pagina */
    const layerRow = document.createElement("div");
    layerRow.className = "sel-actions";
    const lbtn = (name, label, fn, short) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "icon-btn";
      b.innerHTML = iconBtn(name, short || label); b.title = label; b.setAttribute("aria-label", label);
      b.disabled = !editable || blk.bloccato;
      b.onclick = fn; layerRow.appendChild(b);
    };
    lbtn("front", "In primo piano", () => changeLayer(blk.id, "primo"), "Primo");
    lbtn("chevUp", "Porta avanti", () => changeLayer(blk.id, "avanti"), "Avanti");
    lbtn("chevDown", "Porta indietro", () => changeLayer(blk.id, "indietro"), "Indietro");
    lbtn("back", "In fondo", () => changeLayer(blk.id, "fondo"), "Fondo");
    lbtn("arrowUp", "Sposta su nella pagina", () => moveBlock(-1), "Su");
    lbtn("arrowDown", "Sposta giù nella pagina", () => moveBlock(1), "Giù");
    if (blk.x || blk.y) {
      lbtn("home", "Riporta alla posizione originale",
        () => mutateDraft(() => { blk.x = 0; blk.y = 0; }), "Centro");
    }
    /* Dimensione anche a tocchi (oltre alla maniglia in basso a destra). */
    const size = blockSize(blk);
    const stepSize = (dir) => mutateDraft(() => {
      const cur = blockSize(blk);
      blk.dimensione = {
        larghezza: Math.max(30, Math.min(100, Math.round(cur.larghezza + dir * 10))),
        scala: Math.max(0.7, Math.min(1.6, Math.round((cur.scala + dir * 0.1) * 100) / 100))
      };
    });
    lbtn("chevDown", "Riduci elemento", () => stepSize(-1), "Piccolo");
    lbtn("chevUp", "Ingrandisci elemento", () => stepSize(1), "Grande");
    if (size.larghezza !== 100 || size.scala !== 1) {
      lbtn("ruler", "Dimensione originale",
        () => mutateDraft(() => { blk.dimensione = { larghezza: 100, scala: 1 }; }), "Misura");
    }
    sel.appendChild(layerRow);
  }

  /* --- Livelli --- */
  const list = panel.querySelector("[data-layers-list]");
  list.innerHTML = "";
  if (!page) return;
  for (const b of blocksByLayer(page)) { /* dal primo piano al fondo */
    const row = document.createElement("div");
    const editable = blockEditableByMe(b);
    row.className = "layer-row" +
      (state.selectedBlockId === b.id ? " selected" : "") +
      (b.visibile === false ? " invisible-block" : "");
    row.innerHTML = `<span class="layer-num">${b.livello}</span>
      <span class="layer-ic">${icon(b.contenuto?.icona || BLOCK_ICONS[b.tipo] || "cube")}</span>
      <span class="layer-main"><strong>${escapeHtml(BLOCK_TYPES[b.tipo] || b.tipo)}</strong>
      <span class="layer-title">${escapeHtml(blockShortTitle(b).slice(0, 48))}</span></span>
      <span class="row layer-tools">
        <button type="button" class="icon-btn icon-btn-sm" data-layer-up title="Porta avanti" aria-label="Porta avanti">${iconBtn("chevUp", "Avanti")}</button>
        <button type="button" class="icon-btn icon-btn-sm" data-layer-down title="Porta indietro" aria-label="Porta indietro">${iconBtn("chevDown", "Indietro")}</button>
        <button type="button" class="icon-btn icon-btn-sm" data-layer-vis
          title="${b.visibile === false ? "Mostra" : "Nascondi"}" aria-label="${b.visibile === false ? "Mostra elemento" : "Nascondi elemento"}">${iconBtn(b.visibile === false ? "eyeOff" : "eye", b.visibile === false ? "Mostra" : "Nascondi")}</button>
        <button type="button" class="icon-btn icon-btn-sm" data-layer-lock
          title="${b.bloccato ? "Sblocca" : "Blocca"}" aria-label="${b.bloccato ? "Sblocca elemento" : "Blocca elemento"}">${iconBtn(b.bloccato ? "lock" : "unlock", b.bloccato ? "Sblocca" : "Blocca")}</button>
      </span>`;
    const up = row.querySelector("[data-layer-up]");
    const down = row.querySelector("[data-layer-down]");
    const vis = row.querySelector("[data-layer-vis]");
    const lock = row.querySelector("[data-layer-lock]");
    if (!editable || b.bloccato || b.livello >= page.blocchi.length) up.disabled = true;
    if (!editable || b.bloccato || b.livello <= 1) down.disabled = true;
    vis.disabled = !editable;
    lock.disabled = !editable || (b.bloccato && !isSuper());
    up.onclick = (e) => { e.stopPropagation(); changeLayer(b.id, "avanti"); };
    down.onclick = (e) => { e.stopPropagation(); changeLayer(b.id, "indietro"); };
    vis.onclick = (e) => {
      e.stopPropagation();
      mutateDraft(() => b.visibile = b.visibile === false);
    };
    lock.onclick = (e) => {
      e.stopPropagation();
      mutateDraft(() => b.bloccato = !b.bloccato);
    };
    row.onclick = () => {
      selectBlock(b.id);
      document.querySelector(`[data-block-id="${CSS.escape(b.id)}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    list.appendChild(row);
  }
  if (!page.blocchi.length) {
    list.innerHTML = `<p class="panel-note">Nessun elemento: aggiungine uno qui sopra.</p>`;
  }
}
function renderLayersPanel() { renderEditorPanel(); }
async function quickEditText() {
  const blk = selectedBlock(); if (!blk) return;
  const c = blk.contenuto;
  const current = blk.tipo === "pulsante" ? c.etichetta : (c.titolo || c.testo || "");
  const val = await confirmDialog("Testo principale del blocco:", true, current);
  if (val === null || !val.trim()) return;
  mutateDraft(() => {
    if (blk.tipo === "pulsante") c.etichetta = val.trim();
    else c.titolo = val.trim();
  });
}
async function quickAddMedia() {
  const blk = selectedBlock(); if (!blk) return;
  try {
    const medias = await pickMultipleAndUpload(showUploadProgress, "all");
    if (medias.length) {
      applyMediasToBlock(blk, medias);
      toast(medias.length + " media aggiunti alla bozza.");
    }
  } catch (e) { toast("Errore: " + e.message); }
  finally { hideUploadProgress(); }
}
function mediaCaption(media) {
  return String(media.nome || "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
}
function newMediaBlock(media) {
  const blk = emptyBlock(media.tipo === "video" ? "video" : "immagine");
  blk.contenuto.src = media.src;
  blk.contenuto.thumb = media.thumb || "";
  blk.contenuto.titolo = "";
  blk.contenuto.didascalia = mediaCaption(media);
  return blk;
}
/* Inserisce blocchi media dopo `afterBlk` (o in fondo), sopra gli altri livelli. */
function insertMediaBlocks(medias, afterBlk) {
  const page = currentPage();
  if (!page || !medias.length) return [];
  ensureLayers(page);
  let nextLayer = page.blocchi.length;
  const created = [];
  /* Ordine di scelta conservato: solo le foto consecutive diventano
     una galleria, i video restano dove erano nella selezione. */
  for (let i = 0; i < medias.length;) {
    if (medias[i].tipo === "video") { created.push(newMediaBlock(medias[i++])); continue; }
    const run = [];
    while (i < medias.length && medias[i].tipo !== "video") run.push(medias[i++]);
    if (run.length > 1) {
      const gal = emptyBlock("galleria");
      gal.contenuto.titolo = "Galleria";
      gal.contenuto.immagini = run.map((m) =>
        ({ src: m.src, thumb: m.thumb || "", tipo: "image", didascalia: mediaCaption(m) }));
      created.push(gal);
    } else created.push(newMediaBlock(run[0]));
  }
  for (const b of created) b.livello = ++nextLayer;
  const at = afterBlk ? page.blocchi.findIndex((b) => b.id === afterBlk.id) : -1;
  if (at >= 0) page.blocchi.splice(at + 1, 0, ...created);
  else page.blocchi.push(...created);
  if (created[0]) state.selectedBlockId = created[0].id;
  return created;
}
/* Aggiunge media a un blocco: galleria = accoda, immagine/video = sostituisce,
   altri tipi = crea nuovi blocchi media subito dopo (serve il super admin). */
function applyMediasToBlock(blk, medias) {
  if (!blk || !medias.length) return false;
  if (blk.bloccato) { toast("Elemento bloccato."); return false; }
  if (!blockEditableByMe(blk)) { toast("Permesso insufficiente per questo blocco."); return false; }
  if (blk.tipo === "galleria") {
    mutateDraft(() => {
      blk.contenuto.immagini = blk.contenuto.immagini || [];
      for (const m of medias) {
        blk.contenuto.immagini.push({ src: m.src, thumb: m.thumb || "", tipo: m.tipo, didascalia: mediaCaption(m) });
      }
      state.selectedBlockId = blk.id;
    });
    return true;
  }
  if (blk.tipo === "immagine" || blk.tipo === "video") {
    mutateDraft(() => {
      const [first, ...rest] = medias;
      blk.contenuto.src = first.src;
      blk.contenuto.thumb = first.thumb || "";
      blk.tipo = first.tipo === "video" ? "video" : "immagine";
      if (!blk.contenuto.didascalia) blk.contenuto.didascalia = mediaCaption(first);
      state.selectedBlockId = blk.id;
      if (rest.length && isSuper()) insertMediaBlocks(rest, blk);
      else if (rest.length) toast("Aggiunto solo il primo file: per nuovi blocchi serve il super amministratore.");
    });
    return true;
  }
  if (!isSuper()) {
    toast("Solo il super amministratore può aggiungere nuovi blocchi media.");
    return false;
  }
  mutateDraft(() => insertMediaBlocks(medias, blk));
  return true;
}
/* Ridimensiona trascinando l'angolo in basso a destra.
   Orizzontale = larghezza (% pagina); verticale = scala font/media.
   Foto/video/galleria: scala proporzionale alla larghezza (proporzioni ok).
   Testo: larghezza libera, scala dolce dal movimento verticale.
   Bloccato o senza permessi: niente ridimensionamento. */
function enableResize(sec, blk, handle) {
  if (!handle) return;
  const isMedia = ["immagine", "video", "galleria"].includes(blk.tipo);
  const applySize = (larghezza, scala) => {
    blk.dimensione = { larghezza, scala };
    sec.style.width = larghezza + "%";
    sec.style.alignSelf = larghezza < 100 ? "flex-start" : "";
    sec.style.setProperty("--blk-scale", String(scala));
  };
  handle.addEventListener("click", (e) => {
    e.stopPropagation();
    if (blk.bloccato) toast("Elemento bloccato: sbloccalo per ridimensionarlo.");
  });
  handle.addEventListener("keydown", (e) => {
    if (blk.bloccato || !blockEditableByMe(blk)) return;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const cur = blockSize(blk);
    const now = Date.now();
    if (now - (state.lastResizeAt || 0) > 900) pushUndo();
    state.lastResizeAt = now;
    let { larghezza, scala } = cur;
    if (e.key === "ArrowRight") larghezza = Math.min(100, larghezza + 5);
    if (e.key === "ArrowLeft") larghezza = Math.max(30, larghezza - 5);
    if (e.key === "ArrowUp") scala = Math.min(1.6, Math.round((scala + 0.05) * 100) / 100);
    if (e.key === "ArrowDown") scala = Math.max(0.7, Math.round((scala - 0.05) * 100) / 100);
    applySize(Math.round(larghezza), scala);
    scheduleSaveDraft();
  });
  handle.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    if (blk.bloccato) { toast("Elemento bloccato: sbloccalo per ridimensionarlo."); return; }
    if (!blockEditableByMe(blk)) {
      toast("Permesso insufficiente per questo blocco."); return;
    }
    state.selectedBlockId = blk.id;
    document.querySelectorAll(".block.selected").forEach((el) => el.classList.remove("selected"));
    sec.classList.add("selected");
    const canvas = $("page-canvas");
    const containerW = Math.max(200, canvas?.clientWidth || sec.offsetWidth);
    const startX = e.clientX, startY = e.clientY;
    const start = blockSize(blk);
    const startWpx = containerW * start.larghezza / 100;
    let moved = false, undoPushed = false;
    const chip = document.createElement("span");
    chip.className = "drag-coords resize-coords";
    chip.textContent = `${Math.round(start.larghezza)}% · ${start.scala.toFixed(2)}×`;
    sec.appendChild(chip);
    const prevZ = sec.style.zIndex;
    sec.classList.add("resizing-block");
    sec.style.zIndex = "60";
    document.body.classList.add("dragging", "resizing");
    try { handle.setPointerCapture(e.pointerId); } catch (_) { /* ignora */ }
    const move = rafCoalesce((clientX, clientY) => {
      const dx = clientX - startX, dy = clientY - startY;
      const larghezza = Math.max(30, Math.min(100,
        Math.round((startWpx + dx) / containerW * 100)));
      let scala;
      if (isMedia) {
        /* Proporzionale: la scala segue la larghezza. */
        scala = start.scala * (larghezza / start.larghezza);
      } else {
        scala = start.scala + dy / 260;
      }
      scala = Math.max(0.7, Math.min(1.6, Math.round(scala * 20) / 20));
      const cur = blockSize(blk);
      if (larghezza === Math.round(cur.larghezza) && scala === cur.scala) return;
      if (!undoPushed) { pushUndo(); undoPushed = true; }
      moved = true;
      applySize(larghezza, scala);
      chip.textContent = `${larghezza}% · ${scala.toFixed(2)}×`;
    });
    const onMove = (ev) => move(ev.clientX, ev.clientY);
    const up = () => {
      move.flush();
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", up);
      document.body.classList.remove("dragging", "resizing");
      chip.remove();
      sec.classList.remove("resizing-block");
      sec.style.zIndex = prevZ;
      if (moved) { scheduleSaveDraft(); renderBlocks(); renderQuickBar(); }
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", up);
  });
}
function enableDrag(sec, blk) {
  if (blk.bloccato || !blockEditableByMe(blk)) return;
  const handle = sec.querySelector("[data-drag-handle]");
  const startDrag = (e, fromHandle) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!fromHandle &&
        e.target.closest("button,a,input,select,textarea,video,img,.block-add-media")) return;
    e.preventDefault(); e.stopPropagation();
    /* Seleziona senza ri-renderizzare (il blocco deve restare sotto il dito). */
    state.selectedBlockId = blk.id;
    document.querySelectorAll(".block.selected").forEach((el) => el.classList.remove("selected"));
    sec.classList.add("selected");
    renderQuickBar(); renderLayersPanel();
    const canvas = $("page-canvas");
    const startX = e.clientX, startY = e.clientY;
    const origX = blk.x || 0, origY = blk.y || 0;
    /* Limiti: almeno 64px del blocco restano dentro la pagina, così non si perde. */
    const minX = -(sec.offsetLeft + sec.offsetWidth - 64);
    const maxX = canvas.clientWidth - sec.offsetLeft - 64;
    const minY = -sec.offsetTop;
    const maxY = canvas.offsetHeight - sec.offsetTop - 48 + 480;
    const snap = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v / 24) * 24));
    let moved = false, undoPushed = false;
    const chip = document.createElement("span");
    chip.className = "drag-coords";
    chip.textContent = `x ${origX} · y ${origY}`;
    sec.appendChild(chip);
    const prevZ = sec.style.zIndex;
    sec.classList.add("dragging-block");
    sec.style.zIndex = "60"; /* sopra gli altri mentre trascini, sotto header/quick-bar */
    document.body.classList.add("dragging");
    canvas.classList.add("grid-snap");
    try { sec.setPointerCapture(e.pointerId); } catch (_) { /* ignora */ }
    const move = rafCoalesce((clientX, clientY) => {
      const nx = snap(origX + clientX - startX, minX, maxX);
      const ny = snap(origY + clientY - startY, minY, maxY);
      if (nx === (blk.x || 0) && ny === (blk.y || 0)) return;
      if (!undoPushed) { pushUndo(); undoPushed = true; }
      moved = true;
      blk.x = nx; blk.y = ny;
      sec.style.transform = `translate3d(${nx}px,${ny}px,0)`;
      chip.textContent = `x ${nx} · y ${ny}`;
    });
    const onMove = (ev) => move(ev.clientX, ev.clientY);
    const up = () => {
      move.flush();
      sec.removeEventListener("pointermove", onMove);
      sec.removeEventListener("pointerup", up);
      sec.removeEventListener("pointercancel", up);
      document.body.classList.remove("dragging");
      canvas.classList.toggle("grid-snap", state.editing && state.dragMode);
      chip.remove();
      sec.classList.remove("dragging-block");
      sec.style.zIndex = prevZ;
      if (moved) { scheduleSaveDraft(); renderBlocks(); renderQuickBar(); }
    };
    sec.addEventListener("pointermove", onMove);
    sec.addEventListener("pointerup", up);
    sec.addEventListener("pointercancel", up);
  };
  if (handle) {
    handle.addEventListener("pointerdown", (e) => startDrag(e, true));
    handle.addEventListener("click", (e) => e.stopPropagation());
  }
  if (state.dragMode) sec.addEventListener("pointerdown", (e) => startDrag(e, false));
}
function luminance(hex) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return 0.5;
  const chan = (i) => {
    const c = parseInt(clean.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(0) + 0.7152 * chan(2) + 0.0722 * chan(4);
}
function contrastRatio(a, b) {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function openAdvancedPanel(blk) {
  const c = blk.contenuto, st = blk.stile || (blk.stile = {});
  const { body } = openModal("Proprietà avanzate · " + (BLOCK_TYPES[blk.tipo] || blk.tipo), "blue");
  body.innerHTML = `
    <label class="field"><span>Titolo / etichetta</span>
      <input type="text" data-titolo value="${escapeHtml(blk.tipo === "pulsante" ? c.etichetta || "" : c.titolo || "")}" /></label>
    <label class="field"><span>Testo</span>
      <textarea data-testo rows="3">${escapeHtml(c.testo || "")}</textarea></label>
    <div class="grid2">
      <label class="field"><span>Dimensione font (es. 28px)</span>
        <input type="text" data-fontsize value="${escapeHtml(st.fontSize || "")}" /></label>
      <label class="field"><span>Padding (es. 18px 24px)</span>
        <input type="text" data-padding value="${escapeHtml(st.padding || "")}" /></label>
      <label class="field"><span>Font (Google Fonts)</span><select data-fontfamily>
        <option value="">Predefinito</option>
        ${GOOGLE_FONTS.map((f) => `<option value="${f}" ${st.fontFamily === f ? "selected" : ""}>${f}</option>`).join("")}
      </select></label>
      <label class="field"><span>Colore sfondo</span>
        <input type="color" data-bg value="${escapeHtml(st.bg || "#fffdf8")}" /></label>
      <label class="field"><span>Colore testo</span>
        <input type="color" data-colore value="${escapeHtml(st.colore || "#111111")}" /></label>
      <label class="field"><span>Link / ancora</span>
        <input type="text" data-url value="${escapeHtml(c.url || "")}" placeholder="https://… oppure #…" /></label>
    </div>
    <div data-contrast class="warn hidden"></div>
    <div class="grid2">
      <label class="field"><span>Larghezza elemento (% pagina, 30–100)</span>
        <input type="number" min="30" max="100" step="5" data-size-w
          value="${Math.round(blockSize(blk).larghezza)}" /></label>
      <label class="field"><span>Scala testo/media (0.7–1.6)</span>
        <input type="number" min="0.7" max="1.6" step="0.05" data-size-s
          value="${blockSize(blk).scala}" /></label>
    </div>
    <div class="grid2">
      <label class="field"><span>Posizione X (px, griglia 24)</span>
        <input type="number" step="24" data-pos-x value="${Number(blk.x) || 0}" /></label>
      <label class="field"><span>Posizione Y (px, griglia 24)</span>
        <input type="number" step="24" data-pos-y value="${Number(blk.y) || 0}" /></label>
    </div>
    <div class="row between">
      <strong class="mono small">Livello <span data-layer-value>${blockLayerValue(blk, 0)}</span>
        di ${(currentPage()?.blocchi || []).length}</strong>
      <span class="row">
        <button type="button" class="btn btn-sm btn-alt" data-layer="primo">${icon("front")}<span>Primo piano</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-layer="avanti">${icon("chevUp")}<span>Avanti</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-layer="indietro">${icon("chevDown")}<span>Indietro</span></button>
        <button type="button" class="btn btn-sm btn-alt" data-layer="fondo">${icon("back")}<span>Fondo</span></button>
      </span>
    </div>
    <label class="field"><span>Azione pulsante</span><select data-azione>
      ${[["nessuna", "Nessuna / link"], ["nuovo_tutorial", "Nuovo tutorial"],
         ["su", "Torna su"]]
        .map(([v, l]) => `<option value="${v}" ${c.azione === v ? "selected" : ""}>${l}</option>`).join("")}
    </select></label>
    <label class="field"><span>CSS personalizzato (proprietà: valore; …)</span>
      <textarea data-css rows="2" placeholder="border-radius: 10px; letter-spacing: .04em">${escapeHtml(st.css || "")}</textarea></label>
    <label class="field"><span>Contenuto avanzato (JSON: annunci, galleria, timeline…)</span>
      <textarea data-json rows="6" class="mono">${escapeHtml(JSON.stringify(c, null, 2))}</textarea></label>
    <div class="row between">
      <label class="mono small"><input type="checkbox" data-lock ${blk.bloccato ? "checked" : ""} /> Blocca elemento</label>
      <span class="row">
        <button type="button" class="btn btn-alt" data-reset>Ripristina stile</button>
        <button type="button" class="btn btn-primary" data-save>Applica</button>
      </span>
    </div>`;
  const checkContrast = () => {
    const ratio = contrastRatio(body.querySelector("[data-bg]").value,
                                body.querySelector("[data-colore]").value);
    const warn = body.querySelector("[data-contrast]");
    if (ratio < 4.5) {
      warn.classList.remove("hidden");
      warn.textContent = "Contrasto basso tra sfondo e testo: " + ratio.toFixed(1) +
        ":1 (consigliato almeno 4.5:1).";
    } else warn.classList.add("hidden");
  };
  body.querySelector("[data-bg]").oninput = checkContrast;
  body.querySelector("[data-colore]").oninput = checkContrast;
  checkContrast();
  body.querySelectorAll("[data-layer]").forEach((b) => {
    b.onclick = () => {
      changeLayer(blk.id, b.dataset.layer);
      body.querySelector("[data-layer-value]").textContent = blk.livello;
    };
  });
  body.querySelector("[data-reset]").onclick = () => mutateDraft(() => {
    blk.stile = { bg: "", colore: "", fontSize: "", padding: "", fontFamily: "", css: "" };
    blk.x = 0; blk.y = 0; blk.bloccato = false;
    blk.dimensione = { larghezza: 100, scala: 1 };
    closeModal();
  });
  body.querySelector("[data-save]").onclick = () => {
    let parsed;
    try { parsed = JSON.parse(body.querySelector("[data-json]").value); }
    catch (e) { toast("JSON non valido: " + e.message); return; }
    mutateDraft(() => {
      blk.contenuto = { ...parsed };
      const titolo = body.querySelector("[data-titolo]").value.trim();
      if (blk.tipo === "pulsante") blk.contenuto.etichetta = titolo;
      else blk.contenuto.titolo = titolo;
      blk.contenuto.testo = body.querySelector("[data-testo]").value;
      blk.contenuto.url = body.querySelector("[data-url]").value.trim();
      blk.contenuto.azione = body.querySelector("[data-azione]").value;
      blk.stile = { ...st,
        fontSize: body.querySelector("[data-fontsize]").value.trim(),
        padding: body.querySelector("[data-padding]").value.trim(),
        fontFamily: body.querySelector("[data-fontfamily]").value,
        bg: body.querySelector("[data-bg]").value,
        colore: body.querySelector("[data-colore]").value,
        css: body.querySelector("[data-css]").value.trim() };
      blk.bloccato = body.querySelector("[data-lock]").checked;
      blk.dimensione = {
        larghezza: Math.max(30, Math.min(100,
          Math.round(Number(body.querySelector("[data-size-w]").value) || 100))),
        scala: Math.max(0.7, Math.min(1.6,
          Number(body.querySelector("[data-size-s]").value) || 1))
      };
      const clampPos = (v) => Math.max(-2400, Math.min(2400, Math.round((Number(v) || 0) / 24) * 24));
      blk.x = clampPos(body.querySelector("[data-pos-x]").value);
      blk.y = clampPos(body.querySelector("[data-pos-y]").value);
    });
    closeModal(); toast("Blocco aggiornato nella bozza.");
  };
}

/* ================= Studio ================= */
async function openStudio(tab) {
  if (!canEditSite()) return;
  /* Studio e' solo il pannello di gestione: carica la bozza ma NON
     entra in modalita' modifica pagina (quella e' il bottone Modifica).
     Se la modifica pagina e' gia' attiva, resta attiva dietro il modale. */
  await loadSiteDraft();
  if (!state.lockTimer) await claimEditLock();
  const { body, card } = openModal("Studio · " + state.siteDraft.nome_sito, "yellow");
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  const tabDefs = [["sito", "Sito"], ["pagine", "Pagine & blocchi"], ["eventi", "Eventi"],
    ["dati", "Dati"], ["versioni", "Versioni"], ["registro", "Registro"], ["backup", "Backup · Cestino"],
    ["passaggio", "Passaggio"]];
  for (const [key, label] of tabDefs) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-sm " + (key === tab ? "btn-dark" : "btn-alt");
    b.textContent = label;
    b.onclick = () => openStudio(key);
    tabs.appendChild(b);
  }
  if (state.user) {
    const out = document.createElement("button");
    out.type = "button"; out.className = "btn btn-sm btn-primary logout-btn";
    out.innerHTML = iconBtn("logout", "Esci");
    out.setAttribute("aria-label", "Esci dall'account");
    out.onclick = () => performLogout(out);
    tabs.appendChild(out);
  }
  card.insertBefore(tabs, body);
  if (tab === "sito") renderStudioSite(body);
  else if (tab === "pagine") renderStudioPages(body);
  else if (tab === "eventi") renderStudioEvents(body);
  else if (tab === "dati") renderStudioStats(body);
  else if (tab === "versioni") renderStudioVersions(body);
  else if (tab === "registro") renderStudioLogs(body);
  else if (tab === "passaggio") renderStudioHandover(body);
  else renderStudioBackup(body);
}
/* Gestione foto carosello home (config.carosello, nella bozza del sito).
   Chi può modificare il sito (super o revisore con permessi) può gestirle. */
function renderCarouselAdmin(body, cfg) {
  const list = body.querySelector("[data-carousel-list]");
  const note = body.querySelector("[data-carousel-note]");
  const addBtn = body.querySelector("[data-carousel-add]");
  if (!list || !addBtn) return;
  if (!Array.isArray(cfg.carosello)) cfg.carosello = [];
  const refresh = () => {
    list.innerHTML = "";
    if (!cfg.carosello.length) {
      list.innerHTML = `<div class="empty">Nessuna foto caricata: in home scorrono
        le copertine delle opere in evidenza (o il segnaposto della scuola).</div>`;
    }
    cfg.carosello.forEach((item, i) => {
      const row = document.createElement("div");
      row.className = "carousel-admin-row";
      row.innerHTML = `
        ${item.tipo === "video"
          ? (isYouTube(item)
            ? `<img class="carousel-admin-thumb" src="${escapeHtml(thumbSrc(normalizeMedia(item)))}" alt="" loading="lazy" title="Video" />`
            : `<video class="carousel-admin-thumb" src="${escapeHtml(safeUrl(item.src))}" controls muted preload="metadata" playsinline title="Anteprima video"></video>`)
          : `<img class="carousel-admin-thumb" src="${escapeHtml(safeUrl(thumbSrc(item)))}"${corsAttr(thumbSrc(item))}${thumbFallback(item)} alt="" loading="lazy" decoding="async" fetchpriority="low" />`}
        <span class="carousel-admin-fields">
          <small class="media-caption">${icon("check")} Caricato ✓${item.nome ? " · " + escapeHtml(item.nome) : ""}</small>
          <input type="text" data-car-titolo value="${escapeHtml(item.titolo || "")}"
            placeholder="Titolo sulla foto" aria-label="Titolo foto ${i + 1}" />
          <input type="text" data-car-testo value="${escapeHtml(item.testo || "")}"
            placeholder="Testo breve (facoltativo)" aria-label="Testo foto ${i + 1}" />
        </span>
        <span class="row carousel-admin-tools">
          <button type="button" class="icon-btn icon-btn-sm" data-car-up ${i === 0 ? "disabled" : ""}
            title="Sposta prima" aria-label="Sposta foto prima">${iconBtn("chevUp", "Su")}</button>
          <button type="button" class="icon-btn icon-btn-sm" data-car-down ${i === cfg.carosello.length - 1 ? "disabled" : ""}
            title="Sposta dopo" aria-label="Sposta foto dopo">${iconBtn("chevDown", "Giù")}</button>
          <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-car-del
            title="Elimina foto" aria-label="Elimina foto dal carosello">${iconBtn("trash", "Elimina")}</button>
        </span>`;
      const saveField = (key) => (e) => {
        pushUndo(); item[key] = e.target.value.trim();
        renderBlocks(); scheduleSaveDraft();
      };
      row.querySelector("[data-car-titolo]").onchange = saveField("titolo");
      row.querySelector("[data-car-testo]").onchange = saveField("testo");
      row.querySelector("[data-car-up]").onclick = () => {
        mutateDraft(() => { [cfg.carosello[i - 1], cfg.carosello[i]] =
          [cfg.carosello[i], cfg.carosello[i - 1]]; });
        renderCarouselAdmin(body, cfg);
      };
      row.querySelector("[data-car-down]").onclick = () => {
        mutateDraft(() => { [cfg.carosello[i + 1], cfg.carosello[i]] =
          [cfg.carosello[i], cfg.carosello[i + 1]]; });
        renderCarouselAdmin(body, cfg);
      };
      row.querySelector("[data-car-del]").onclick = async () => {
        if (!await confirmDialog("Togliere questa foto dal carosello home? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
        trashAdd("carosello", item.titolo || item.nome || "Foto carosello", { media: item });
        mutateDraft(() => { cfg.carosello.splice(i, 1); });
        renderCarouselAdmin(body, cfg);
      };
      list.appendChild(row);
    });
    if (note) note.textContent = cfg.carosello.length
      ? cfg.carosello.length + " foto nel carosello (bozza: Pubblica per renderle visibili a tutti)."
      : "";
  };
  addBtn.onclick = async () => {
    try {
      const medias = await pickMultipleAndUpload(showUploadProgress, "all");
      if (!medias.length) return;
      mutateDraft(() => {
        for (const m of medias) {
          cfg.carosello.push({ id: uid("car"), src: m.src, thumb: m.thumb || "", tipo: m.tipo, nome: m.nome || "",
            youtubeId: m.youtubeId || "", provider: m.provider || "",
            titolo: mediaCaption(m), testo: "" });
        }
      });
      toast(medias.length + " media aggiunti al carosello in ordine (bozza).");
      renderCarouselAdmin(body, cfg);
    } catch (e) { toast("Errore: " + e.message); }
    finally { hideUploadProgress(); }
  };
  refresh();
}
function renderStudioSite(body) {
  const cfg = state.siteDraft;
  const dis = isSuper() ? "" : "disabled";
  body.innerHTML = `
    ${isSuper() ? "" : `<div class="warn">Come revisore puoi modificare annunci ed esposizione secondo i tuoi permessi; impostazioni generali riservate al super amministratore.</div>`}
    <div class="grid3">
      <label class="field"><span>Nome sito</span>
        <input type="text" data-nome value="${escapeHtml(cfg.nome_sito)}" ${dis} /></label>
      <label class="field"><span>Tema</span><select data-tema ${dis}>
        <option value="chiaro" ${cfg.tema !== "scuro" ? "selected" : ""}>Chiaro</option>
        <option value="scuro" ${cfg.tema === "scuro" ? "selected" : ""}>Scuro</option></select></label>
      <label class="field"><span>Font principale (Google Fonts)</span><select data-font ${dis}>
        ${GOOGLE_FONTS.map((f) => `<option value="${f}" ${cfg.font === f ? "selected" : ""}>${f}</option>`).join("")}
      </select></label>
    </div>
    <div class="grid3">
      <label class="field"><span>Colore primario</span>
        <input type="color" data-col-primario value="${escapeHtml(cfg.colori.primario)}" ${dis} /></label>
      <label class="field"><span>Colore secondario</span>
        <input type="color" data-col-secondario value="${escapeHtml(cfg.colori.secondario)}" ${dis} /></label>
      <label class="field"><span>Colore terziario</span>
        <input type="color" data-col-terziario value="${escapeHtml(cfg.colori.terziario)}" ${dis} /></label>
    </div>
    <label class="field"><span>Testo piè di pagina</span>
      <input type="text" data-footer value="${escapeHtml(cfg.footer || "")}" ${dis} /></label>
    <label class="field"><span>Sicurezza predefinita</span>
      <textarea data-sicurezza rows="2" ${dis}>${escapeHtml(cfg.sicurezza_default || "")}</textarea></label>
    <label class="field"><span>Link piè di pagina (uno per riga: Etichetta | https://…)</span>
      <textarea data-footer-links rows="3" ${dis}>${escapeHtml((cfg.footer_links || [])
        .map((l) => l.etichetta + " | " + l.url).join("\n"))}</textarea></label>
    <section class="carousel-admin" aria-label="Foto carosello home">
      <h3 class="section-title">Carosello home</h3>
      <p class="muted small">Foto grandi in cima alla home. Se carichi foto qui,
      il carosello le alterna con le copertine delle opere pubblicate (in evidenza prima); senza foto admin usa solo le opere in
      evidenza. Ordina con Su/Giù, poi Pubblica sito.</p>
      <div data-carousel-list class="carousel-admin-list"></div>
      <div class="row">
        <button type="button" class="btn btn-sm btn-yellow" data-carousel-add title="Aggiungi foto e video (selezione multipla)">${icon("gallery")}<span>Foto/Video</span></button>
        <span class="muted small" data-carousel-note></span>
      </div>
    </section>
    <div class="row between">
      <button type="button" class="btn btn-alt" data-restore-default ${dis}>↺ Ripristina default</button>
      <span class="row">
        <button type="button" class="btn btn-yellow" data-save-draft>Salva bozza</button>
        <button type="button" class="btn btn-primary" data-publish>Pubblica sito</button>
      </span>
    </div>
    <p class="muted small">Le modifiche vanno nella bozza: usa Anteprima nella barra in alto, poi Pubblica.
    Ogni pubblicazione conserva una versione (ultime 10).</p>`;
  const apply = () => {
    if (!isSuper()) return;
    pushUndo();
    cfg.nome_sito = migrateSiteName(body.querySelector("[data-nome]").value);
    cfg.tema = body.querySelector("[data-tema]").value;
    cfg.font = body.querySelector("[data-font]").value;
    cfg.colori = {
      primario: body.querySelector("[data-col-primario]").value,
      secondario: body.querySelector("[data-col-secondario]").value,
      terziario: body.querySelector("[data-col-terziario]").value
    };
    cfg.footer = body.querySelector("[data-footer]").value;
    cfg.sicurezza_default = body.querySelector("[data-sicurezza]").value.trim();
    cfg.footer_links = body.querySelector("[data-footer-links]").value
      .split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
        const [etichetta, url] = l.split("|").map((s) => (s || "").trim());
        return { etichetta: etichetta || url, url: url || etichetta };
      }).filter((l) => /^https?:\/\//i.test(l.url) || l.url.startsWith("#"));
    renderAll(); scheduleSaveDraft();
  };
  renderCarouselAdmin(body, cfg);
  body.querySelectorAll("input,select,textarea").forEach((el) => {
    if (!el.closest(".carousel-admin")) el.onchange = apply;
  });
  body.querySelector("[data-save-draft]").onclick = async () => {
    apply(); await saveSiteDraft(true);
  };
  body.querySelector("[data-publish]").onclick = async () => { apply(); await publishSite(); };
  const restore = body.querySelector("[data-restore-default]");
  if (restore) restore.onclick = async () => {
    if (!await confirmDialog("Ripristinare la configurazione predefinita nella bozza?")) return;
    pushUndo();
    state.siteDraft = defaultSiteConfig();
    state.pageId = state.siteDraft.pagine[0].id;
    renderAll(); scheduleSaveDraft(); openStudio("sito");
    toast("Default ripristinato nella bozza (non ancora pubblicato).");
  };
}
function renderStudioEvents(body) {
  const cfg = state.siteDraft;
  cfg.eventi = Array.isArray(cfg.eventi) ? cfg.eventi : [];
  const published = state.tutorials.filter((t) => t.pubblico);
  body.innerHTML = `
    <p class="muted small">Attività e mostre della scuola: compaiono in home e nel blocco
    “Calendario eventi”. Le modifiche vanno nella bozza del sito: poi Pubblica.</p>
    <div class="grid2">
      <label class="field"><span>Titolo evento *</span>
        <input type="text" data-ev-titolo placeholder="Es. Mostra di fine anno" /></label>
      <label class="field"><span>Data</span><input type="date" data-ev-data /></label>
      <label class="field"><span>Ora</span><input type="time" data-ev-ora /></label>
      <label class="field"><span>Luogo</span>
        <input type="text" data-ev-luogo list="ev-luoghi"
          placeholder="Es. Via Mario Greppi 18, 28100 Novara (NO)" />
        <datalist id="ev-luoghi">
          <option value="Via Mario Greppi 18, 28100 Novara (NO)"></option>
          <option value="Liceo Casorati · sede di Romagnano Sesia"></option>
          <option value="Laboratorio di Scultura"></option>
          <option value="Aula Magna"></option>
        </datalist></label>
      <label class="field"><span>Opera collegata (per QR mostra)</span>
        <select data-ev-tutorial><option value="">— Nessuna —</option>
        ${published.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.pubblico.titolo || "Senza titolo")}</option>`).join("")}
        </select></label>
    </div>
    <label class="field"><span>Descrizione</span>
      <textarea data-ev-descrizione rows="2"></textarea></label>
    <div class="row between">
      <button type="button" class="btn btn-yellow" data-ev-add>+ Aggiungi evento</button>
      <button type="button" class="btn btn-primary" data-ev-publish>Pubblica sito</button>
    </div>
    <h3 class="section-title">Eventi in bozza (${cfg.eventi.length})</h3>
    <div data-ev-list style="display:flex;flex-direction:column;gap:.5rem"></div>`;
  const list = body.querySelector("[data-ev-list]");
  const renderList = () => {
    list.innerHTML = "";
    const events = [...cfg.eventi].sort((a, b) => String(a.data || "").localeCompare(String(b.data || "")));
    if (!events.length) list.innerHTML = `<div class="empty">Nessun evento.</div>`;
    for (const ev of events) {
      const row = document.createElement("div");
      row.className = "list-item";
      row.innerHTML = `<span class="mono small"><strong>${escapeHtml(ev.titolo)}</strong><br />
        ${escapeHtml(ev.data || "—")}${ev.ora ? " · " + escapeHtml(ev.ora) : ""}
        ${ev.luogo ? " · " + escapeHtml(ev.luogo) : ""}</span>
        <span class="row">
          <button type="button" class="btn btn-sm btn-alt" data-ev-edit>${icon("pencil")}<span>Modifica</span></button>
          <button type="button" class="btn btn-sm btn-primary" data-ev-del>${icon("trash")}<span>Elimina</span></button>
        </span>`;
      row.querySelector("[data-ev-del]").onclick = async () => {
        if (!await confirmDialog("Eliminare l'evento “" + ev.titolo + "”? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
        trashAdd("evento", ev.titolo, { evento: ev });
        mutateDraft(() => { cfg.eventi = cfg.eventi.filter((x) => x.id !== ev.id); });
        openStudio("eventi");
      };
      row.querySelector("[data-ev-edit]").onclick = () => {
        body.querySelector("[data-ev-titolo]").value = ev.titolo || "";
        body.querySelector("[data-ev-data]").value = ev.data || "";
        body.querySelector("[data-ev-ora]").value = ev.ora || "";
        body.querySelector("[data-ev-luogo]").value = ev.luogo || "";
        body.querySelector("[data-ev-descrizione]").value = ev.descrizione || "";
        body.querySelector("[data-ev-tutorial]").value = ev.tutorial_id || "";
        body.querySelector("[data-ev-add]").textContent = "Salva modifiche";
        body.querySelector("[data-ev-add]").dataset.editId = ev.id;
        body.querySelector("[data-ev-titolo]").focus();
      };
      list.appendChild(row);
    }
  };
  renderList();
  body.querySelector("[data-ev-add]").onclick = (e) => {
    const titolo = body.querySelector("[data-ev-titolo]").value.trim();
    if (!titolo) return toast("Il titolo dell'evento è obbligatorio.");
    const data = {
      titolo,
      data: body.querySelector("[data-ev-data]").value,
      ora: body.querySelector("[data-ev-ora]").value,
      luogo: body.querySelector("[data-ev-luogo]").value.trim(),
      descrizione: body.querySelector("[data-ev-descrizione]").value.trim(),
      tutorial_id: body.querySelector("[data-ev-tutorial]").value
    };
    const editId = e.currentTarget.dataset.editId;
    mutateDraft(() => {
      if (editId) {
        const i = cfg.eventi.findIndex((x) => x.id === editId);
        if (i >= 0) cfg.eventi[i] = { ...cfg.eventi[i], ...data };
      } else cfg.eventi.push({ id: uid("evt"), ...data });
    });
    toast(editId ? "Evento aggiornato nella bozza." : "Evento aggiunto alla bozza.");
    openStudio("eventi");
  };
  body.querySelector("[data-ev-publish]").onclick = publishSite;
}

/* ===== Studio: quota piano gratuito + autodiagnosi schema =====
   Quota: dal client si puo' contare cosa c'e' nel bucket media
   (se le policy lo permettono) e i media citati nelle opere.
   Egress/cache e uso totale del progetto NON sono visibili dal
   sito: vanno letti nella dashboard Supabase (Usage). Qui non si
   inventano numeri: se un dato non si puo' leggere, lo si dice. */
function collectReferencedMedia() {
  const urls = new Set();
  const scan = (obj) => {
    if (!obj) return;
    const txt = typeof obj === "string" ? obj : JSON.stringify(obj);
    for (const m of txt.matchAll(/https?:\/\/[^\s"'\\]+/g)) {
      const u = m[0].replace(/[),.]+$/, "");
      if (/\.(mp4|mov|m4v|webm|jpe?g|png|webp|gif|heic)(\?|$)/i.test(u)) urls.add(u);
    }
  };
  for (const t of state.tutorials) { scan(t.pubblico); scan(t.bozza); }
  scan(activeConfig().carosello);
  const list = [...urls].sort();
  return { total: list.length, list,
    videos: list.filter((u) => /\.(mp4|mov|m4v|webm)(\?|$)/i.test(u)),
    photos: list.filter((u) => !/\.(mp4|mov|m4v|webm)(\?|$)/i.test(u)).length };
}
async function listBucketMedia() {
  /* Elenco bucket media (cartelle = utenti). Solo lettura, max
     20 cartelle x 100 file: oltre, si dichiara parziale. */
  const out = []; let partial = false;
  const root = await state.sb.storage.from("media").list("", { limit: 100 });
  if (root.error) throw root.error;
  const folders = (root.data || []).filter((x) => !x.metadata);
  for (const f of (root.data || []).filter((x) => x.metadata)) out.push({ path: f.name, size: f.metadata.size || 0, created: f.created_at || f.updated_at || null });
  if (folders.length > 20) partial = true;
  for (const folder of folders.slice(0, 20)) {
    const r = await state.sb.storage.from("media").list(folder.name, { limit: 100 });
    if (r.error) { partial = true; continue; }
    if ((r.data || []).length >= 100) partial = true;
    for (const f of r.data || []) if (f.metadata)
      out.push({ path: folder.name + "/" + f.name, size: f.metadata.size || 0, created: f.created_at || f.updated_at || null });
  }
  return { files: out, partial };
}
/* Pulizia media orfani: file nel bucket non citati da nessuna opera
   (pubblico+bozza), configurazione sito (pubblica+bozza+versioni)
   o cestino locale. Protezioni: file degli ultimi 7 giorni mai
   elencati (potrebbero essere appena caricati e non ancora salvati
   in un'opera); prima di cancellare si rileggono i riferimenti dal
   database e si cancella solo ciò che resta orfano; cancellazione
   solo super (policy sezione 11 di schema.sql). */
function referencedMediaPaths(objects) {
  const paths = new Set();
  const scan = (obj) => {
    if (!obj) return;
    const txt = typeof obj === "string" ? obj : JSON.stringify(obj);
    for (const m of txt.matchAll(/\/object\/public\/media\/([^"'\\\s]+)/g)) {
      try { paths.add(decodeURIComponent(m[1].split("?")[0])); }
      catch (_) { paths.add(m[1].split("?")[0]); }
    }
  };
  (objects || []).forEach(scan);
  return paths;
}
function localReferencedPaths() {
  let trash = [];
  try { trash = JSON.parse(localStorage.getItem(TRASH_KEY) || "[]"); } catch (_) {}
  return referencedMediaPaths([
    ...state.tutorials.flatMap((t) => [t.pubblico, t.bozza]),
    state.sitePublic, state.siteDraft, trash]);
}
async function freshReferencedPaths() {
  const [tut, cfg, ver] = await Promise.all([
    state.sb.from("tutorials").select("pubblico,bozza"),
    state.sb.from("site_config").select("config"),
    state.sb.from("site_versions").select("config")]);
  if (tut.error || cfg.error || ver.error)
    throw new Error("riferimenti non rileggibili dal database");
  let trash = [];
  try { trash = JSON.parse(localStorage.getItem(TRASH_KEY) || "[]"); } catch (_) {}
  return referencedMediaPaths([
    ...(tut.data || []).flatMap((t) => [t.pubblico, t.bozza]),
    ...(cfg.data || []).map((r) => r.config),
    ...(ver.data || []).map((r) => r.config),
    state.siteDraft, trash]);
}
function orphanMedia(files, referenced) {
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const orphans = [], recent = [];
  for (const f of files) {
    if (referenced.has(f.path)) continue;
    const created = f.created ? new Date(f.created).getTime() : 0;
    if (created > weekAgo) recent.push(f); else orphans.push(f);
  }
  orphans.sort((a, b) => b.size - a.size);
  return { orphans, recent };
}
async function renderStudioQuota(el) {
  if (!el) return;
  const ref = collectReferencedMedia();
  let bucketHtml = `<p class="muted small">Lettura bucket media…</p>`;
  el.innerHTML = `<h3 class="section-title">Spazio e quota (piano gratuito)</h3>
    <div class="warn">Limiti gratuiti da ricordare: circa <strong>1 GB</strong> di
    Storage e <strong>5 GB</strong> di egress cache al mese. I file originali
    (fino a 50 MB) riempiono in fretta: consigliato <strong>sotto 15 MB</strong>
    per file. L'egress reale si vede solo in Supabase → Usage, non da qui.</div>
    ${isSuper() ? `<div class="warn" data-yt-box><strong>Video su YouTube:</strong>
      i nuovi video vanno sul canale della scuola (non elencati), così non
      consumano la quota Supabase. <span data-yt-status>Controllo collegamento…</span>
      <div class="row" style="margin-top:.4rem"><button type="button" class="btn btn-sm btn-yellow" data-yt-connect>Collega / ricollega YouTube</button></div></div>` : ""}
    <p class="muted small">Media citati nelle opere a te visibili:
    <strong>${ref.total}</strong> (${ref.photos} foto · ${ref.videos.length} video).</p>
    <div data-quota-bucket>${bucketHtml}</div>`;
  const ytBtn = el.querySelector("[data-yt-connect]");
  if (ytBtn) {
    const ytStatus = el.querySelector("[data-yt-status]");
    ytFunction({ action: "check" })
      .then(() => { ytStatus.textContent = "Canale collegato ✓"; })
      .catch(() => { ytStatus.textContent = "Canale NON ancora collegato: i caricamenti video sono bloccati finché non lo colleghi."; });
    ytBtn.onclick = async () => {
      ytBtn.disabled = true;
      try {
        const token = await authToken();
        const res = await fetch(SUPABASE_URL + "/functions/v1/youtube-auth/start", {
          headers: { Authorization: "Bearer " + token, apikey: SUPABASE_PUBLISHABLE_KEY }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) throw new Error(data.error || ("Errore " + res.status));
        location.href = data.url;
      } catch (e) { toast("YouTube: " + e.message); ytBtn.disabled = false; }
    };
  }
  const box = el.querySelector("[data-quota-bucket]");
  if (!state.sb) { box.innerHTML = `<p class="muted small">Supabase non collegato: uso bucket non leggibile.</p>`; return; }
  try {
    const { files, partial } = await listBucketMedia();
    const bytes = files.reduce((n, f) => n + f.size, 0);
    const pct = Math.min(100, bytes / (1024 * 1024 * 1024) * 100);
    const big = [...files].sort((a, b) => b.size - a.size)
      .filter((f) => /\.(mp4|mov|m4v|webm)$/i.test(f.path)).slice(0, 10);
    box.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><strong>${files.length}${partial ? "+" : ""}</strong><span>File nel bucket media${partial ? " (elenco parziale)" : ""}</span></div>
        <div class="stat-card"><strong>${formatFileSize(bytes)}</strong><span>Storage usato (stima da elenco)</span></div>
        <div class="stat-card"><strong>${pct.toFixed(1)}%</strong><span>di circa 1 GB gratuito</span></div>
      </div>
      ${pct > 70 ? `<div class="warn">Storage oltre il 70%: archivia o rimuovi i video grandi qui sotto prima che i caricamenti si blocchino.</div>` : ""}
      <h4 class="section-title">Video più grandi (pulizia manuale, nessuna cancellazione automatica)</h4>
      ${big.length ? big.map((f) => `<div class="list-item">
          <span class="mono small">${escapeHtml(f.path)}</span>
          <span class="mono small">${formatFileSize(f.size)}</span></div>`).join("")
        : `<div class="empty">Nessun video nel bucket.</div>`}
      <p class="muted small">Per liberare spazio: elimina o sostituisci l'opera che usa il video,
      poi rimuovi il file da Supabase → Storage → media. Qui si elenca soltanto.</p>
      <div data-orphans></div>`;
    renderOrphans(box.querySelector("[data-orphans]"), files, partial, el);
  } catch (e) {
    box.innerHTML = `<p class="muted small">Uso bucket non leggibile dal sito
      (${escapeHtml(e.message || e)}): controlla Supabase → Storage / Usage.
      I conteggi dei media citati qui sopra restano validi.</p>
      ${ref.videos.length ? `<h4 class="section-title">Video citati nelle opere (dimensione ignota)</h4>` +
        ref.videos.slice(0, 10).map((u) => `<div class="list-item"><span class="mono small">${escapeHtml(u.split("/").pop())}</span></div>`).join("") : ""}`;
  }
}
function renderOrphans(box, files, partial, quotaEl) {
  if (!box) return;
  const { orphans, recent } = orphanMedia(files, localReferencedPaths());
  const totalSize = orphans.reduce((n, f) => n + f.size, 0);
  const typeOf = (path) => /\.(mp4|mov|m4v|webm)$/i.test(path) ? "Video"
    : /\.(jpe?g|png|webp|gif|heic)$/i.test(path) ? "Foto" : "File";
  box.innerHTML = `
    <h4 class="section-title">${icon("trash")} Pulizia media orfani</h4>
    <p class="muted small">File nel bucket non citati da nessuna opera o dalla
    configurazione del sito. I file degli ultimi 7 giorni sono protetti
    (${recent.length} non elencati: potrebbero non essere ancora salvati in un'opera).
    Prima di eliminare, i riferimenti vengono ricontrollati dal database:
    viene cancellato solo ciò che risulta ancora orfano.
    ${partial ? "Elenco bucket parziale." : ""}</p>
    ${orphans.length ? `
      <p class="mono small"><strong>${orphans.length}</strong> file orfani ·
      <strong>${formatFileSize(totalSize)}</strong> recuperabili</p>
      <div data-orphan-list>${orphans.map((f) => `
        <label class="list-item orphan-item">
          <input type="checkbox" data-orphan value="${escapeHtml(f.path)}" />
          <span class="mono small orphan-path">${escapeHtml(f.path)}</span>
          <span class="tag">${typeOf(f.path)}</span>
          <span class="mono small">${formatFileSize(f.size)}</span>
        </label>`).join("")}</div>
      ${isSuper() ? `<div class="row" style="margin-top:.6rem">
        <button type="button" class="btn btn-sm btn-alt" data-orphan-all>${icon("check")}<span>Seleziona tutti</span></button>
        <button type="button" class="btn btn-sm btn-yellow" data-orphan-delete>${icon("trash")}<span>Elimina selezionati</span></button>
      </div>` : `<p class="muted small">Solo il super amministratore può eliminare i file orfani.</p>`}`
    : `<div class="empty">Nessun file orfano: tutto ciò che è nel bucket è usato.</div>`}`;
  const allBtn = box.querySelector("[data-orphan-all]");
  if (allBtn) allBtn.onclick = () =>
    box.querySelectorAll("[data-orphan]").forEach((c) => c.checked = true);
  const delBtn = box.querySelector("[data-orphan-delete]");
  if (delBtn) delBtn.onclick = async () => {
    const chosen = [...box.querySelectorAll("[data-orphan]:checked")].map((c) => c.value);
    if (!chosen.length) { toast("Seleziona almeno un file orfano."); return; }
    const size = orphans.filter((f) => chosen.includes(f.path))
      .reduce((n, f) => n + f.size, 0);
    const ok = await confirmDialog(
      `Eliminare definitivamente ${chosen.length} file orfani (${formatFileSize(size)})? ` +
      "Non sono citati da nessuna opera o configurazione. L'operazione non si può annullare.");
    if (!ok) return;
    delBtn.disabled = true;
    try {
      /* Ricontrollo fresco dal database: cancella solo chi è ancora orfano. */
      const fresh = await freshReferencedPaths();
      const safe = chosen.filter((path) => !fresh.has(path));
      const skipped = chosen.length - safe.length;
      if (!safe.length) {
        toast("Nessun file eliminato: risultano tutti usati al ricontrollo.");
        renderStudioQuota(quotaEl); return;
      }
      const { data, error } = await state.sb.storage.from("media").remove(safe);
      if (error) throw error;
      const removed = (data || []).length;
      if (removed < safe.length)
        toast(`Eliminati ${removed} su ${safe.length}. Se mancano permessi, esegui la sezione 11 di supabase/schema.sql.`);
      else toast(`Eliminati ${removed} file orfani${skipped ? ` · ${skipped} saltati perché usati` : ""} ✓`);
      renderStudioQuota(quotaEl);
    } catch (e) {
      toast("Eliminazione non riuscita: " + (e.message || e));
      delBtn.disabled = false;
    }
  };
}
async function renderStudioSelfCheck(el) {
  if (!el) return;
  el.innerHTML = `<h3 class="section-title">Autodiagnosi database</h3>
    <p class="muted small">Verifica in corso…</p>`;
  if (!state.sb) { el.innerHTML += `<p class="muted small">Supabase non collegato.</p>`; return; }
  const probe = async (table, cols) => {
    const { error } = await state.sb.from(table).select(cols).limit(1);
    if (!error) return { ok: true, note: "raggiungibile" };
    const msg = String(error.message || error);
    if (/permission|row-level|42501/i.test(msg + error.code))
      return { ok: true, note: "esiste, accesso limitato da RLS (normale)" };
    return { ok: false, note: msg };
  };
  const checks = [
    ["Vista pubblicati", () => probe("pubblicati", "id"), "sezione 4 di supabase/schema.sql"],
    ["Vista tutorial_stats con bookmarks_count", () => probe("tutorial_stats", "tutorial_id,likes_count,comments_count,bookmarks_count"), "sezione 8 o 9 di supabase/schema.sql"],
    ["Tabella profiles (laureato, permessi)", () => probe("profiles", "id,approvato,ruolo,laureato,permessi"), "sezioni 1 e 6"],
    ["Tabella tutorials (in_evidenza, aggiornato)", () => probe("tutorials", "id,bozza,pubblico,stato,in_evidenza,aggiornato"), "sezioni 1 e 6"],
    ["Tabella tutorial_comments", () => probe("tutorial_comments", "id"), "sezioni 1 e 6"],
    ["Tabella tutorial_likes", () => probe("tutorial_likes", "tutorial_id,user_id"), "sezione 9"],
    ["Tabella tutorial_bookmarks", () => probe("tutorial_bookmarks", "tutorial_id,user_id"), "sezione 9"],
    ["Tabella notifications", () => probe("notifications", "id"), "sezioni 1 e 6"],
    ["Tabella site_config", () => probe("site_config", "id"), "sezioni 1 e 6"],
    ["Tabella site_versions", () => probe("site_versions", "id"), "sezioni 1 e 6"],
    ["Tabella audit_logs", () => probe("audit_logs", "id"), "sezioni 1 e 6"],
    ["Tabella edit_locks", () => probe("edit_locks", "id"), "sezioni 1 e 6"],
    ["Bucket Storage media", async () => {
        const { error } = await state.sb.storage.from("media").list("", { limit: 1 });
        return error ? { ok: false, note: error.message } : { ok: true, note: "raggiungibile" };
      }, "sezione 7 (Storage)"],
  ];
  const rows = [];
  for (const [label, fn, fix] of checks) {
    let r; try { r = await fn(); } catch (e) { r = { ok: false, note: String(e.message || e) }; }
    rows.push(`<div class="list-item"><span class="mono small">
      ${r.ok ? "✓" : "✗"} <strong>${escapeHtml(label)}</strong> · ${escapeHtml(r.note)}</span>
      ${r.ok ? "" : `<span class="mono small">Esegui: ${escapeHtml(fix)} in Supabase → SQL Editor → Run, poi ricarica.</span>`}
      </div>`);
  }
  const bad = rows.filter((r) => r.includes("✗")).length;
  el.innerHTML = `<h3 class="section-title">Autodiagnosi database</h3>
    ${bad ? `<div class="warn">${bad} controlli falliti: esegui le sezioni indicate di
      supabase/schema.sql in Supabase → SQL Editor (sono idempotenti, non cancellano dati).</div>`
      : `<p class="muted small">Tutti i controlli superati. Le funzioni RPC (modera, gestisci,
        pubblica_sito, imposta_evidenza) non sono verificabili dal client senza eseguirle:
        se una fallisce, riesegui la sezione 5.</p>`}
    ${rows.join("")}`;
}

async function renderStudioStats(body) {
  body.innerHTML = `<p class="muted small">Caricamento dati…</p>`;
  const stats = [
    ["Tutorial totali (visibili a te)", state.tutorials.length],
    ["Pubblicati", state.tutorials.filter((t) => t.pubblico).length],
    ["In attesa di revisione", state.tutorials.filter((t) => t.stato === "attesa").length],
    ["Bozze", state.tutorials.filter((t) => t.stato === "bozza").length],
    ["In evidenza", state.tutorials.filter((t) => t.in_evidenza).length],
    ["Like totali", state.tutorials.reduce((n, t) => n + (t.likes_count || 0), 0)],
    ["Commenti totali", state.tutorials.reduce((n, t) => n + (t.comments_count || 0), 0)],
    ["Salvataggi totali", state.tutorials.reduce((n, t) => n + (t.bookmarks_count || 0), 0)],
    ["Eventi in calendario", (activeConfig().eventi || []).length],
    ["Pagine del sito", activeConfig().pagine.length]
  ];
  let usersHtml = "";
  if (isSuper() && state.sb) {
    const { data, error } = await state.sb.from("profiles").select("id,approvato,ruolo,laureato");
    if (!error && data) {
      stats.push(["Utenti registrati", data.length],
        ["Utenti approvati", data.filter((u) => u.approvato).length],
        ["In attesa di approvazione", data.filter((u) => !u.approvato).length],
        ["Revisori", data.filter((u) => u.ruolo === "revisore").length],
        ["Laureati", data.filter((u) => u.laureato).length]);
    } else usersHtml = `<p class="muted small">Dati utenti non leggibili con i permessi attuali.</p>`;
  } else if (!isSuper()) {
    usersHtml = `<p class="muted small">I dati sugli utenti sono visibili solo al super amministratore; qui vedi i dati dei contenuti a te accessibili.</p>`;
  }
  const byCategory = Object.entries(CATEGORIES).map(([k, v]) =>
    [v.label, state.tutorials.filter((t) => t.pubblico?.categoria === k).length]);
  const top = [...state.tutorials].filter((t) => t.pubblico)
    .sort((a, b) => (b.likes_count || 0) + (b.bookmarks_count || 0) -
                    ((a.likes_count || 0) + (a.bookmarks_count || 0))).slice(0, 5);
  body.innerHTML = `
    <div class="stats-grid">
      ${stats.map(([label, value]) => `<div class="stat-card">
        <strong>${value}</strong><span>${escapeHtml(label)}</span></div>`).join("")}
    </div>
    ${usersHtml}
    <h3 class="section-title">Opere pubblicate per categoria</h3>
    <div class="row">${byCategory.map(([label, n]) =>
      `<span class="tag tag-blue">${escapeHtml(label)} · ${n}</span>`).join("")}</div>
    <h3 class="section-title">Più apprezzate</h3>
    ${top.length ? top.map((t, i) => `<div class="list-item">
        <span class="mono small"><strong>${i + 1}. ${escapeHtml(t.pubblico.titolo || "Senza titolo")}</strong></span>
        <span class="mono small">♥ ${t.likes_count || 0} · ★ ${t.bookmarks_count || 0} · 💬 ${t.comments_count || 0}</span>
      </div>`).join("") : `<div class="empty">Nessuna opera pubblicata.</div>`}
    <div data-studio-quota></div><div data-studio-selfcheck></div>`;
  renderStudioQuota(body.querySelector("[data-studio-quota]"));
  renderStudioSelfCheck(body.querySelector("[data-studio-selfcheck]"));
}
function renderStudioPages(body) {
  const cfg = state.siteDraft;
  body.innerHTML = `<div class="row">
      ${isSuper() ? `<button type="button" class="btn btn-sm btn-yellow" data-add-page>+ Nuova pagina</button>
      <select data-block-type>${Object.entries(BLOCK_TYPES)
        .map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <button type="button" class="btn btn-sm btn-blue" data-add-block>+ Aggiungi blocco</button>` : ""}
      <button type="button" class="btn btn-sm btn-alt" data-drag-toggle>
        Trascinamento + griglia 24px: ${state.dragMode ? "ON" : "OFF"}</button>
    </div>
    <div data-pages style="display:flex;flex-direction:column;gap:.6rem"></div>
    <h3 class="section-title">Blocchi della pagina corrente: ${escapeHtml(currentPage()?.titolo || "")}</h3>
    <div data-blocks style="display:flex;flex-direction:column;gap:.5rem"></div>`;
  const pagesWrap = body.querySelector("[data-pages]");
  for (const p of cfg.pagine) {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="row">
        <strong>${escapeHtml(p.titolo)}</strong>
        <span class="mono small muted">${p.blocchi.length} blocchi</span>
        ${p.id === currentPage()?.id ? `<span class="tag tag-yellow">Corrente</span>` : ""}
      </span>
      <span class="row">
        <label class="mono small"><input type="checkbox" data-menu ${p.menu !== false ? "checked" : ""}
          ${isSuper() ? "" : "disabled"} /> Nel menu</label>
        <button type="button" class="btn btn-sm btn-alt" data-open>Apri</button>
        ${isSuper() ? `<button type="button" class="btn btn-sm btn-alt" data-rename>Rinomina</button>
        <button type="button" class="icon-btn icon-btn-danger" data-del-page title="Elimina pagina" aria-label="Elimina pagina">${iconBtn("trash", "Elimina")}</button>` : ""}
      </span>`;
    row.querySelector("[data-open]").onclick = () => {
      state.pageId = p.id; state.selectedBlockId = null; renderAll(); openStudio("pagine");
    };
    row.querySelector("[data-menu]").onchange = (e) =>
      mutateDraft(() => p.menu = e.target.checked);
    const rename = row.querySelector("[data-rename]");
    if (rename) rename.onclick = async () => {
      const val = await confirmDialog("Titolo della pagina:", true, p.titolo);
      if (val?.trim()) { mutateDraft(() => p.titolo = val.trim()); openStudio("pagine"); }
    };
    const del = row.querySelector("[data-del-page]");
    if (del) del.onclick = async () => {
      if (cfg.pagine.length <= 1) return toast("Deve restare almeno una pagina.");
      if (!await confirmDialog("Eliminare la pagina “" + p.titolo + "”? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
      trashAdd("pagina", p.titolo, { pagina: p });
      mutateDraft(() => {
        cfg.pagine = cfg.pagine.filter((x) => x.id !== p.id);
        if (state.pageId === p.id) state.pageId = cfg.pagine[0].id;
      });
      openStudio("pagine");
    };
    pagesWrap.appendChild(row);
  }
  const blocksWrap = body.querySelector("[data-blocks]");
  (currentPage()?.blocchi || []).forEach((blk, i) => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="mono small"><strong>${i + 1}. [${escapeHtml(BLOCK_TYPES[blk.tipo] || blk.tipo)}]</strong>
      ${escapeHtml(blk.contenuto?.titolo || blk.contenuto?.etichetta || "")}
      · livello ${blockLayerValue(blk, i)}
      ${blk.bloccato ? " · bloccato" : ""}${blk.visibile === false ? " · nascosto" : ""}</span>
      <span class="row">
        <button type="button" class="icon-btn" data-gear title="Proprietà" aria-label="Proprietà elemento">${iconBtn("settings", "Opzioni")}</button>
        <button type="button" class="icon-btn" data-vis title="${blk.visibile === false ? "Mostra" : "Nascondi"}" aria-label="${blk.visibile === false ? "Mostra elemento" : "Nascondi elemento"}">${iconBtn(blk.visibile === false ? "eyeOff" : "eye", blk.visibile === false ? "Mostra" : "Nascondi")}</button>
        <button type="button" class="icon-btn icon-btn-danger" data-del title="Elimina blocco" aria-label="Elimina blocco">${iconBtn("trash", "Elimina")}</button>
      </span>`;
    row.querySelector("[data-gear]").onclick = () => {
      if (!blockEditableByMe(blk)) return toast("Permesso insufficiente per questo blocco.");
      state.selectedBlockId = blk.id; closeModal(); renderAll(); openAdvancedPanel(blk);
    };
    row.querySelector("[data-vis]").onclick = () => {
      if (!blockEditableByMe(blk)) return toast("Permesso insufficiente per questo blocco.");
      mutateDraft(() => blk.visibile = blk.visibile === false);
      openStudio("pagine");
    };
    row.querySelector("[data-del]").onclick = async () => {
      if (!blockEditableByMe(blk)) return toast("Permesso insufficiente per questo blocco.");
      if (!await confirmDialog("Eliminare questo blocco? Copia nel Cestino, annullabile con Ctrl+Z.")) return;
      trashAdd("elemento", (BLOCK_TYPES[blk.tipo] || blk.tipo) + " · " +
        (blk.contenuto?.titolo || blk.contenuto?.etichetta || "blocco"),
        { pagina_id: currentPage()?.id || "", blocco: blk });
      mutateDraft(() => {
        currentPage().blocchi = currentPage().blocchi.filter((b) => b.id !== blk.id);
      });
      openStudio("pagine");
    };
    blocksWrap.appendChild(row);
  });
  const addPage = body.querySelector("[data-add-page]");
  if (addPage) addPage.onclick = async () => {
    const val = await confirmDialog("Titolo della nuova pagina:", true, "Es. Scultura 2026");
    if (!val?.trim()) return;
    const page = { id: uid("page"), titolo: val.trim(), menu: true,
      blocchi: [emptyBlock("testo")] };
    page.blocchi[0].contenuto.titolo = val.trim();
    mutateDraft(() => { cfg.pagine.push(page); state.pageId = page.id; });
    openStudio("pagine");
  };
  const addBlock = body.querySelector("[data-add-block]");
  if (addBlock) addBlock.onclick = () => {
    const tipo = body.querySelector("[data-block-type]").value;
    const blk = emptyBlock(tipo);
    mutateDraft(() => {
      ensureLayers(currentPage());
      blk.livello = currentPage().blocchi.length + 1; /* nuovo blocco in primo piano */
      currentPage().blocchi.push(blk); state.selectedBlockId = blk.id;
    });
    openStudio("pagine");
  };
  body.querySelector("[data-drag-toggle]").onclick = () => {
    state.dragMode = !state.dragMode; renderAll(); openStudio("pagine");
  };
}
async function renderStudioVersions(body) {
  body.innerHTML = `<p class="muted small">Caricamento versioni…</p>`;
  const { data, error } = await state.sb.from("site_versions")
    .select("id,autore_email,creato").order("creato", { ascending: false }).limit(10);
  if (error) { body.innerHTML = `<p>Errore: ${escapeHtml(error.message)}</p>`; return; }
  state.versions = data || [];
  body.innerHTML = `<p class="muted small">Ultime 10 versioni pubblicate. Ripristinare copia la versione nella bozza: poi puoi pubblicarla.</p>
    <div data-list style="display:flex;flex-direction:column;gap:.5rem"></div>`;
  const list = body.querySelector("[data-list]");
  if (!state.versions.length) list.innerHTML = `<div class="empty">Nessuna versione salvata: pubblica il sito una prima volta.</div>`;
  for (const v of state.versions) {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="mono small"><strong>${escapeHtml(new Date(v.creato).toLocaleString("it-IT"))}</strong>
      · ${escapeHtml(v.autore_email || "")}</span>
      <button type="button" class="btn btn-sm btn-yellow" data-restore>Ripristina in bozza</button>`;
    row.querySelector("[data-restore]").onclick = async () => {
      if (!await confirmDialog("Copiare questa versione nella bozza? Le modifiche non pubblicate andranno perse (puoi annullare con Ctrl+Z).")) return;
      const { data: full, error: e2 } = await state.sb.from("site_versions")
        .select("config").eq("id", v.id).maybeSingle();
      if (e2 || !full) return toast("Errore: " + (e2?.message || "versione non trovata"));
      pushUndo();
      state.siteDraft = normalizeConfig(full.config);
      state.pageId = state.siteDraft.pagine[0]?.id;
      renderAll(); scheduleSaveDraft();
      toast("Versione copiata nella bozza.");
      openStudio("versioni");
    };
    list.appendChild(row);
  }
}
async function renderStudioLogs(body) {
  if (!canModerate()) {
    body.innerHTML = `<p class="muted">Registro visibile a revisori e super amministratore.</p>`;
    return;
  }
  body.innerHTML = `<p class="muted small">Caricamento registro…</p>`;
  const { data, error } = await state.sb.from("audit_logs")
    .select("*").order("creato", { ascending: false }).limit(100);
  if (error) { body.innerHTML = `<p>Errore: ${escapeHtml(error.message)}</p>`; return; }
  state.logs = data || [];
  body.innerHTML = state.logs.length
    ? state.logs.map((l) => `<div class="log-line">[${escapeHtml(new Date(l.creato).toLocaleString("it-IT"))}]
        ${escapeHtml(l.attore_email || "")} · <strong>${escapeHtml(l.azione)}</strong>:
        ${escapeHtml(l.dettaglio || "")}</div>`).join("")
    : `<div class="empty">Nessuna operazione registrata.</div>`;
}
/* Ripristino dal Cestino locale. Opere: tornano come bozza (il DB
   gratuito non permette di ricreare pubblico/autore originale da
   client: vanno ripubblicate; commenti/like non si recuperano).
   Elementi/pagine/eventi/carosello: tornano nella bozza del sito. */
async function trashRestore(entry) {
  const p = entry.payload || {};
  if (entry.tipo === "opera") {
    const contenuto = p.pubblico || p.bozza;
    if (!contenuto) throw new Error("copia opera vuota");
    const { error } = await state.sb.from("tutorials")
      .insert({ bozza: contenuto, stato: "bozza" });
    if (error) throw error;
    await loadTutorials(); renderAll();
    return "Opera ripristinata come bozza: controllala e ripubblicala.";
  }
  await loadSiteDraft();
  const cfg = state.siteDraft;
  if (entry.tipo === "elemento" && p.blocco) {
    const page = cfg.pagine.find((x) => x.id === p.pagina_id) || cfg.pagine[0];
    const blk = clone(p.blocco);
    if (page.blocchi.some((b) => b.id === blk.id)) blk.id = uid("blk");
    mutateDraft(() => { ensureLayers(page); blk.livello = page.blocchi.length + 1;
      page.blocchi.push(blk); state.pageId = page.id; state.selectedBlockId = blk.id; });
    return "Elemento ripristinato nella bozza del sito (poi Pubblica).";
  }
  if (entry.tipo === "pagina" && p.pagina) {
    const page = clone(p.pagina);
    if (cfg.pagine.some((x) => x.id === page.id)) page.id = uid("page");
    mutateDraft(() => { cfg.pagine.push(page); state.pageId = page.id; });
    return "Pagina ripristinata nella bozza del sito (poi Pubblica).";
  }
  if (entry.tipo === "evento" && p.evento) {
    cfg.eventi = Array.isArray(cfg.eventi) ? cfg.eventi : [];
    const ev = clone(p.evento);
    if (cfg.eventi.some((x) => x.id === ev.id)) ev.id = uid("evt");
    mutateDraft(() => cfg.eventi.push(ev));
    return "Evento ripristinato nella bozza del sito (poi Pubblica).";
  }
  if (entry.tipo === "carosello" && p.media) {
    cfg.carosello = Array.isArray(cfg.carosello) ? cfg.carosello : [];
    const item = clone(p.media);
    if (cfg.carosello.some((x) => x.id === item.id)) item.id = uid("car");
    mutateDraft(() => cfg.carosello.push(item));
    return "Foto ripristinata nel carosello in bozza (poi Pubblica).";
  }
  throw new Error("tipo di copia non ripristinabile: " + entry.tipo);
}
const TRASH_TYPE_LABEL = { opera: "Opera", elemento: "Elemento", pagina: "Pagina",
  evento: "Evento", carosello: "Carosello" };

/* Passaggio di consegne: il sito non deve dipendere da una sola persona.
   Qui c'è tutto per aggiungere un secondo super admin e ritrovare
   account, schema e backup. La scelta della persona resta umana. */
function renderStudioHandover(body) {
  const ref = (() => { try { return new URL(SUPABASE_URL).hostname.split(".")[0]; }
    catch (_) { return "—"; } })();
  body.innerHTML = `
    <h3 class="section-title">${icon("users")} Secondo amministratore (da fare subito)</h3>
    <div class="warn">Oggi approvazioni, revisione, GitHub e Supabase dipendono da una sola persona.
    Se quella persona si diploma, si ammala o perde l'email, nessuno può più approvare account o ripristinare il sito.
    Aggiungi un <strong>secondo super amministratore</strong> (es. un docente) e verifica che riesca a entrare.</div>
    <ol class="steps-list">
      <li>La persona si <strong>registra dal sito</strong> con la sua email e conferma l'email.</li>
      <li>Tu apri <strong>Altro → Utenti</strong>, la approvi e imposti il ruolo su <strong>super</strong>, poi Salva.</li>
      <li>La persona accede e controlla di vedere <strong>Studio, Revisione e Utenti</strong>.</li>
      <li>Condividi con lei (fuori dal sito) gli accessi a <strong>GitHub</strong> e <strong>Supabase</strong> qui sotto.</li>
    </ol>
    ${isSuper() ? `<div class="row"><button type="button" class="btn btn-yellow" data-handover-users>
      ${icon("users")}<span>Apri Utenti per aggiungere il secondo admin</span></button></div>`
      : `<p class="muted small">Solo il super amministratore può assegnare il ruolo super da Utenti.</p>`}
    <h3 class="section-title">${icon("book")} Dove sta tutto</h3>
    <table class="diff-table"><tbody>
      <tr><td><strong>Sito</strong></td><td>https://laboratoriocasorati-dotcom.github.io/Laboratorio-Casorati/</td></tr>
      <tr><td><strong>Codice</strong></td><td>GitHub: laboratoriocasorati-dotcom/Laboratorio-Casorati (branch main, GitHub Pages)</td></tr>
      <tr><td><strong>Database/media</strong></td><td>Supabase progetto <span class="mono">${escapeHtml(ref)}</span> (${escapeHtml(SUPABASE_URL)}), bucket Storage <span class="mono">media</span></td></tr>
      <tr><td><strong>Schema</strong></td><td>Nel repo: <span class="mono">supabase/schema.sql</span> — si esegue intero in Supabase → SQL Editor → Run (idempotente). Autocontrollo in Studio → Dati.</td></tr>
      <tr><td><strong>Backup</strong></td><td>Studio → Backup · Cestino → Esporta backup ora (JSON + elenco media). Conservalo fuori dal browser; prova il ripristino almeno una volta a quadrimestre.</td></tr>
      <tr><td><strong>Super admin iniziale</strong></td><td>laboratoriocasorati@gmail.com (automatico da schema)</td></tr>
      <tr><td><strong>Limiti gratuiti</strong></td><td>Supabase: circa 1 GB Storage, 5 GB egress cache/mese; progetto in pausa dopo circa 7 giorni senza attività (ripristino da dashboard entro 1 anno, dati conservati).</td></tr>
    </tbody></table>
    <h3 class="section-title">${icon("shield")} Regole da non perdere</h3>
    <ul class="steps-list">
      <li>Mai mettere la chiave <span class="mono">service_role</span> nel sito o nel repo: nel frontend sta solo la publishable key.</li>
      <li>Prima di cambiare schema: backup esportato, poi SQL Editor, poi autocontrollo in Studio → Dati.</li>
      <li>Ogni quadrimestre: esporta backup, verifica l'elenco media, fai la prova di ripristino (Backup · Cestino).</li>
      <li>Lascia una copia di questa pagina (stampa/screenshot) in un posto che la scuola ritrova.</li>
    </ul>
    <div class="row"><button type="button" class="btn btn-alt" data-handover-print>
      ${icon("printer")}<span>Stampa questa pagina</span></button></div>`;
  body.querySelector("[data-handover-users]")?.addEventListener("click", () => openUsers());
  body.querySelector("[data-handover-print]").onclick = () => window.print();
}

function renderStudioBackup(body) {
  const lastExport = Number(localStorage.getItem("laboratorio_ultimo_backup") || 0);
  const lastTxt = lastExport
    ? "Ultimo backup esportato: " + new Date(lastExport).toLocaleString("it-IT") +
      (Date.now() - lastExport > 30 * 864e5 ? " · più di 30 giorni fa, riesporta." : "")
    : "Nessun backup esportato da questo browser: esportane uno ora.";
  const trash = trashLoad();
  body.innerHTML = `
    <h3 class="section-title">${icon("save")} Backup</h3>
    <p class="muted small">Un clic scarica un JSON con configurazione del sito
    (pubblica e bozza), tutte le opere a te visibili (pubblicate e bozze)
    e il Cestino locale. Non contiene chiavi, password o dati degli utenti.
    Conservalo fuori dal browser (es. Drive/chiavetta): è la copia di
    sicurezza gratuita. ${escapeHtml(lastTxt)}</p>
    <div class="warn">Il JSON contiene testi e <strong>link</strong> ai media, non i file foto/video:
    se Supabase sparisce, senza i file restano link morti. Per questo il backup include
    l'<strong>elenco media</strong>: scaricalo e conserva i file originali fuori da Supabase.</div>
    <div class="row">
      <button type="button" class="btn btn-yellow" data-export>${icon("download")}<span>Esporta backup ora</span></button>
      <button type="button" class="btn btn-alt" data-export-media>${icon("image")}<span>Elenco media (.txt)</span></button>
      <button type="button" class="btn btn-alt" data-verify-backup>${icon("check")}<span>Verifica un backup</span></button>
      <input type="file" accept="application/json,.json" data-verify-file class="hidden" />
      ${isSuper() ? `<button type="button" class="btn btn-alt" data-import>${icon("upload")}<span>Importa sito</span></button>
      <input type="file" accept="application/json,.json" data-import-file class="hidden" />` : ""}
    </div>
    <h3 class="section-title">${icon("trash")} Cestino · solo su questo dispositivo (${trash.length})</h3>
    <div class="warn">Il Cestino e le bozze automatiche vivono <strong>solo in questo browser</strong>: non sono un backup cloud. Cambi dispositivo o svuoti la cache e spariscono. La copia vera è il backup JSON qui sopra: esportalo e conservalo fuori dal browser.</div>
    <p class="muted small">Prima di eliminare opera, elemento, pagina, evento o
    foto del carosello ne viene salvata una copia qui, in <strong>questo
    browser</strong> (max ${TRASH_MAX}, le più recenti). Da un altro dispositivo
    il Cestino è vuoto: per la sicurezza vera usa il backup qui sopra.
    Le opere ripristinate tornano come <strong>bozza</strong> da ripubblicare
    (commenti e like non si recuperano); elementi/pagine/eventi tornano
    nella bozza del sito. In modifica resta anche Annulla (Ctrl+Z).</p>
    <div data-trash-list style="display:flex;flex-direction:column;gap:.5rem"></div>
    ${trash.length ? `<div class="row"><button type="button" class="btn btn-sm btn-alt" data-trash-empty>${icon("trash")}<span>Svuota cestino</span></button></div>` : ""}
    <pre class="json" data-preview></pre>`;
  const mediaManifest = () => {
    const ref = collectReferencedMedia();
    return { generato_il: new Date().toISOString(), totale: ref.total,
      foto: ref.photos, video: ref.videos.length, urls: ref.list,
      nota: "Elenco dei file media referenziati: il JSON non contiene i file. " +
        "Conserva gli originali fuori da Supabase e usa questo elenco per ritrovarli." };
  };
  const backup = () => ({
    esportato_il: new Date().toISOString(),
    elenco_media: mediaManifest(),
    sito_pubblico: state.sitePublic,
    sito_bozza: state.siteDraft,
    opere: state.tutorials.map((t) => ({ id: t.id, stato: t.stato,
      in_evidenza: t.in_evidenza, bozza: t.bozza || null, pubblico: t.pubblico || null })),
    cestino_locale: trashLoad()
  });
  const drill = document.createElement("div");
  drill.innerHTML = `<h3 class="section-title">${icon("refresh")} Prova di ripristino (una volta a quadrimestre)</h3>
    <ol class="steps-list">
      <li>Esporta il backup qui sopra e scarica l'elenco media.</li>
      <li>Tocca <strong>Verifica un backup</strong> e scegli il JSON: deve dire pagine, opere ed elenco media coerenti.</li>
      <li>Controlla a campione 3 link media dell'elenco: devono aprirsi.</li>
      <li>Solo in emergenza: <strong>Importa sito</strong> rimette la configurazione in bozza; le opere si ricreano dal JSON e i media vanno ricaricati dagli originali.</li>
    </ol>
    <div data-verify-result></div>`;
  body.insertBefore(drill, body.querySelector("[data-preview]"));
  body.querySelector("[data-preview]").textContent =
    JSON.stringify(backup(), null, 2).slice(0, 4000) + "\n…";
  const list = body.querySelector("[data-trash-list]");
  if (!trash.length) {
    list.innerHTML = `<div class="empty">Cestino vuoto: nulla di eliminato di recente da questo browser.</div>`;
  }
  for (const entry of trash) {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `<span class="mono small">
        <span class="tag">${escapeHtml(TRASH_TYPE_LABEL[entry.tipo] || entry.tipo)}</span>
        <strong>${escapeHtml(entry.titolo)}</strong><br />
        <span class="muted">Eliminato il ${escapeHtml(new Date(entry.eliminato_il).toLocaleString("it-IT"))}${entry.da ? " · da " + escapeHtml(entry.da) : ""}</span></span>
      <span class="row">
        <button type="button" class="btn btn-sm btn-alt" data-trash-restore>${icon("refresh")}<span>Ripristina</span></button>
        <button type="button" class="icon-btn icon-btn-danger" data-trash-del title="Elimina definitivamente la copia" aria-label="Elimina definitivamente la copia">${iconBtn("trash", "Elimina")}</button>
      </span>`;
    row.querySelector("[data-trash-restore]").onclick = async (e) => {
      e.currentTarget.disabled = true;
      try {
        const msg = await trashRestore(entry);
        trashRemove(entry.id);
        toast(msg);
        openStudio("backup");
      } catch (err) {
        e.currentTarget.disabled = false;
        toast("Ripristino fallito: " + (err.message || err));
      }
    };
    row.querySelector("[data-trash-del]").onclick = async () => {
      if (!await confirmDialog("Eliminare definitivamente la copia di “" +
        entry.titolo + "”? Non sarà più ripristinabile.")) return;
      trashRemove(entry.id);
      openStudio("backup");
    };
    list.appendChild(row);
  }
  const emptyBtn = body.querySelector("[data-trash-empty]");
  if (emptyBtn) emptyBtn.onclick = async () => {
    if (!await confirmDialog("Svuotare il Cestino? Le copie non saranno più ripristinabili.")) return;
    trashSave([]);
    openStudio("backup");
  };
  body.querySelector("[data-export]").onclick = async () => {
    const blob = new Blob([JSON.stringify(backup(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "laboratorio-casorati-backup-" +
      new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try { safeSet("laboratorio_ultimo_backup", String(Date.now())); } catch (_) {}
    if (state.user) {
      await state.sb.from("audit_logs").insert({
        attore_email: state.user.email, azione: "EXPORT_BACKUP",
        dettaglio: "Backup JSON esportato manualmente"
      });
    }
    toast("Backup esportato: conservalo fuori dal browser.");
    openStudio("backup");
  };
  body.querySelector("[data-export-media]").onclick = () => {
    const man = mediaManifest();
    const txt = "Laboratorio Casorati — elenco media\nGenerato: " + man.generato_il +
      "\nTotale: " + man.totale + " (foto " + man.foto + ", video " + man.video + ")\n" +
      man.nota + "\n\n" + man.urls.join("\n") + "\n";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain" }));
    a.download = "laboratorio-casorati-media-" + new Date().toISOString().slice(0, 10) + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast("Elenco media scaricato: " + man.totale + " file.");
  };
  const verifyInput = body.querySelector("[data-verify-file]");
  body.querySelector("[data-verify-backup]").onclick = () => verifyInput.click();
  verifyInput.onchange = async () => {
    const f = verifyInput.files?.[0];
    const out = body.querySelector("[data-verify-result]");
    if (!f || !out) return;
    try {
      const parsed = JSON.parse(await f.text());
      const pagine = parsed.sito_bozza?.pagine?.length || parsed.sito_pubblico?.pagine?.length || 0;
      const opere = Array.isArray(parsed.opere) ? parsed.opere.length : 0;
      const pubblicate = Array.isArray(parsed.opere)
        ? parsed.opere.filter((o) => o.pubblico).length : 0;
      const media = parsed.elenco_media?.urls?.length ?? parsed.elenco_media?.totale ?? 0;
      const ok = pagine > 0 && Array.isArray(parsed.opere);
      out.innerHTML = `<div class="${ok ? "warn" : "warn"}">
        <strong>${ok ? "Backup leggibile ✓" : "Backup incompleto ✗"}</strong>
        Esportato: ${escapeHtml(parsed.esportato_il || "—")} · Pagine sito: ${pagine} ·
        Opere: ${opere} (${pubblicate} pubblicate) · Media in elenco: ${media}.
        ${media ? "Controlla a campione qualche link media." :
          "Nessun elenco media: riesporta con la versione attuale."}</div>`;
      toast(ok ? "Verifica backup riuscita." : "Backup incompleto: controlla il file.");
    } catch (e) {
      out.innerHTML = `<div class="warn"><strong>Verifica fallita ✗</strong> ${escapeHtml(e.message || e)}</div>`;
    }
    verifyInput.value = "";
  };
  const importBtn = body.querySelector("[data-import]");
  if (importBtn) {
    const fileInput = body.querySelector("[data-import-file]");
    importBtn.onclick = () => fileInput.click();
    fileInput.onchange = async () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const cfg = parsed.sito_bozza || parsed.sito_pubblico || parsed;
        if (!cfg || !Array.isArray(cfg.pagine) || !cfg.pagine.length) {
          throw new Error("Struttura non valida: manca pagine[]");
        }
        if (!await confirmDialog("Importare questa configurazione nella bozza del sito?")) return;
        pushUndo();
        state.siteDraft = normalizeConfig(cfg);
        state.pageId = state.siteDraft.pagine[0].id;
        renderAll(); scheduleSaveDraft();
        toast("Configurazione importata nella bozza.");
        openStudio("backup");
      } catch (e) { toast("Importazione fallita: " + e.message); }
    };
  }
}


