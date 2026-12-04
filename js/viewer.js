import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";
import {
  loadSeminars,
  findSeminar,
  formatDate,
  youtubeEmbedUrl,
} from "./seminars.js";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";

const params = new URLSearchParams(window.location.search);
const slug = params.get("id");

const statusEl = document.getElementById("seminar-status");
const article = document.getElementById("seminar");
const titleEl = document.getElementById("seminar-title");
const coauthorsEl = document.getElementById("seminar-coauthors");

const shell = document.getElementById("viewer-shell");
const stage = document.getElementById("viewer-stage");
const canvas = document.getElementById("viewer-canvas");
const loadingEl = document.getElementById("viewer-loading");
const pageIndicator = document.getElementById("page-indicator");
const btnPrev = document.getElementById("btn-prev");
const btnNext = document.getElementById("btn-next");
const hitPrev = document.getElementById("hit-prev");
const hitNext = document.getElementById("hit-next");
const btnFullscreen = document.getElementById("btn-fullscreen");

const sectionInfo = document.getElementById("section-info");
const infoList = document.getElementById("info-list");
const sectionAbstract = document.getElementById("section-abstract");
const abstractText = document.getElementById("abstract-text");
const sectionPhotos = document.getElementById("section-photos");
const photoGrid = document.getElementById("photo-grid");
const sectionVideo = document.getElementById("section-video");
const videoEmbed = document.getElementById("video-embed");
const videoLink = document.getElementById("video-link");

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCounter = document.getElementById("lightbox-counter");
const lightboxPrev = document.getElementById("lightbox-prev");
const lightboxNext = document.getElementById("lightbox-next");
const lightboxClose = document.getElementById("lightbox-close");

let lightboxPhotos = [];
let lightboxIndex = 0;
let lightboxAlt = "";

let pdfDoc = null;
let pageNum = 1;
let rendering = false;
let pendingPage = null;

function setStatus(message, isError = false) {
  if (!message) {
    statusEl.hidden = true;
    statusEl.textContent = "";
    return;
  }
  statusEl.hidden = false;
  statusEl.textContent = message;
  statusEl.classList.toggle("status-msg--error", isError);
}

function show(el, on = true) {
  el.classList.toggle("hidden", !on);
}

function addInfoRow(label, value) {
  if (!value) return;
  const li = document.createElement("li");
  const row = document.createElement("div");
  row.className = "meta-row";
  const lab = document.createElement("span");
  lab.className = "meta-label";
  lab.textContent = label;
  const val = document.createElement("span");
  val.className = "meta-value";
  val.textContent = value;
  row.append(lab, val);
  li.appendChild(row);
  infoList.appendChild(li);
}

function renderMeta(seminar) {
  document.title = `${seminar.title} | Matteo Cavalleri`;
  titleEl.textContent = seminar.title;

  const coauthors = formatPeople(seminar.coauthors);
  if (coauthors) {
    coauthorsEl.textContent = `with ${coauthors}`;
    show(coauthorsEl, true);
  }

  infoList.replaceChildren();
  addInfoRow("Date", formatDate(seminar.date));
  addInfoRow("Time", seminar.time);
  addInfoRow("Location", seminar.location);
  addInfoRow("Host", seminar.host);
  show(sectionInfo, infoList.children.length > 0);

  if (seminar.abstract && String(seminar.abstract).trim()) {
    abstractText.textContent = seminar.abstract;
    show(sectionAbstract, true);
  }

  const photos = Array.isArray(seminar.photos) ? seminar.photos.filter(Boolean) : [];
  if (photos.length) {
    lightboxPhotos = photos;
    lightboxAlt = `Photo from ${seminar.title}`;
    photoGrid.replaceChildren(
      ...photos.map((src, i) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "photo-btn";
        btn.setAttribute("aria-label", `Enlarge photo ${i + 1} of ${photos.length}`);
        btn.addEventListener("click", () => openLightbox(i));
        const img = document.createElement("img");
        img.src = src;
        img.alt = lightboxAlt;
        img.loading = "lazy";
        btn.appendChild(img);
        li.appendChild(btn);
        return li;
      })
    );
    show(sectionPhotos, true);
  }

  const embed = youtubeEmbedUrl(seminar.youtube);
  if (embed) {
    const iframe = document.createElement("iframe");
    iframe.src = embed;
    iframe.title = `Video: ${seminar.title}`;
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.loading = "lazy";
    videoEmbed.replaceChildren(iframe);
    show(videoEmbed, true);
    show(sectionVideo, true);
  } else if (isHttpUrl(seminar.youtube)) {
    const a = document.createElement("a");
    a.href = seminar.youtube;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = new URL(seminar.youtube).hostname;
    videoLink.replaceChildren("For video go to ", a);
    show(videoLink, true);
    show(sectionVideo, true);
  }
}

function formatPeople(value) {
  const names = (Array.isArray(value) ? value : [value])
    .map((n) => (typeof n === "string" ? n.trim() : ""))
    .filter(Boolean);
  if (!names.length) return "";
  return new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(names);
}

function showLightboxPhoto(index) {
  const total = lightboxPhotos.length;
  lightboxIndex = (index + total) % total;
  lightboxImg.src = lightboxPhotos[lightboxIndex];
  lightboxImg.alt = lightboxAlt;
  lightboxCounter.textContent = `${lightboxIndex + 1} / ${total}`;
  const multiple = total > 1;
  show(lightboxPrev, multiple);
  show(lightboxNext, multiple);
  show(lightboxCounter, multiple);
}

function openLightbox(index) {
  showLightboxPhoto(index);
  lightbox.showModal();
}

function wireLightbox() {
  lightboxPrev.addEventListener("click", () => showLightboxPhoto(lightboxIndex - 1));
  lightboxNext.addEventListener("click", () => showLightboxPhoto(lightboxIndex + 1));
  lightboxClose.addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) lightbox.close();
  });
}

function isHttpUrl(value) {
  if (!value) return false;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function updateControls() {
  const total = pdfDoc ? pdfDoc.numPages : 0;
  pageIndicator.textContent = total ? `${pageNum} / ${total}` : "— / —";
  btnPrev.disabled = !pdfDoc || pageNum <= 1;
  btnNext.disabled = !pdfDoc || pageNum >= total;
  hitPrev.disabled = btnPrev.disabled;
  hitNext.disabled = btnNext.disabled;
}

async function renderPage(num) {
  if (!pdfDoc) return;
  rendering = true;
  loadingEl.hidden = false;

  try {
    const page = await pdfDoc.getPage(num);
    const containerWidth = stage.clientWidth || 800;
    const unscaled = page.getViewport({ scale: 1 });
    const scale = Math.min(containerWidth / unscaled.width, 2.5);
    const viewport = page.getViewport({ scale: scale * (window.devicePixelRatio || 1) });
    const displayWidth = unscaled.width * scale;
    const displayHeight = unscaled.height * scale;

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = `${displayWidth}px`;
    canvas.style.height = `${displayHeight}px`;

    const ctx = canvas.getContext("2d", { alpha: false });
    await page.render({ canvasContext: ctx, viewport }).promise;
    pageNum = num;
    updateControls();
  } finally {
    rendering = false;
    loadingEl.hidden = true;
    if (pendingPage !== null) {
      const next = pendingPage;
      pendingPage = null;
      renderPage(next);
    }
  }
}

function queuePage(num) {
  if (!pdfDoc) return;
  const clamped = Math.max(1, Math.min(num, pdfDoc.numPages));
  if (rendering) {
    pendingPage = clamped;
    return;
  }
  renderPage(clamped);
}

function goPrev() {
  if (pageNum > 1) queuePage(pageNum - 1);
}

function goNext() {
  if (pdfDoc && pageNum < pdfDoc.numPages) queuePage(pageNum + 1);
}

async function openPdf(path) {
  loadingEl.hidden = false;
  loadingEl.textContent = "Loading slides…";
  pdfDoc = await pdfjsLib.getDocument({ url: path }).promise;
  pageNum = 1;
  updateControls();
  await renderPage(1);
}

function hardenAgainstDownload() {
  // Discourage casual save / open-as actions on the rendered slide.
  stage.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("dragstart", (e) => e.preventDefault());
}

function wireControls() {
  btnPrev.addEventListener("click", goPrev);
  btnNext.addEventListener("click", goNext);
  hitPrev.addEventListener("click", goPrev);
  hitNext.addEventListener("click", goNext);

  btnFullscreen.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await shell.requestFullscreen();
        btnFullscreen.textContent = "Exit full";
      } else {
        await document.exitFullscreen();
        btnFullscreen.textContent = "Fullscreen";
      }
    } catch {
      /* fullscreen may be blocked */
    }
  });

  document.addEventListener("fullscreenchange", () => {
    btnFullscreen.textContent = document.fullscreenElement
      ? "Exit full"
      : "Fullscreen";
    // Re-fit slide after layout change
    if (pdfDoc) queuePage(pageNum);
  });

  window.addEventListener("keydown", (e) => {
    if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    if (lightbox.open) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        showLightboxPhoto(lightboxIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        showLightboxPhoto(lightboxIndex + 1);
      }
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault();
      goNext();
    } else if (e.key === "Home") {
      e.preventDefault();
      queuePage(1);
    } else if (e.key === "End" && pdfDoc) {
      e.preventDefault();
      queuePage(pdfDoc.numPages);
    }
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (pdfDoc) queuePage(pageNum);
    }, 150);
  });
}

async function main() {
  if (!slug) {
    setStatus("Missing seminar id. Open a deck from the landing page.", true);
    return;
  }

  setStatus("Loading seminar…");
  wireControls();
  wireLightbox();
  hardenAgainstDownload();

  try {
    const seminars = await loadSeminars();
    const seminar = findSeminar(seminars, slug);
    if (!seminar) {
      setStatus(`Seminar not found: ${slug}`, true);
      return;
    }

    renderMeta(seminar);
    show(article, true);
    setStatus("");

    if (!seminar.pdf) {
      loadingEl.textContent = "No PDF on file for this seminar.";
      return;
    }

    await openPdf(seminar.pdf);
  } catch (err) {
    setStatus(err.message || "Failed to load seminar", true);
    loadingEl.textContent = "Could not load slides.";
  }
}

main();
