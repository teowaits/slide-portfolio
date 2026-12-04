import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";
import { loadSeminars, formatDate } from "./seminars.js";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";

const grid = document.getElementById("deck-grid");
const statusEl = document.getElementById("deck-status");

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

function metaLine(seminar) {
  const bits = [];
  const date = formatDate(seminar.date);
  if (date) bits.push(date);
  if (seminar.location) bits.push(seminar.location);
  return bits.join(" · ");
}

function createCard(seminar) {
  const li = document.createElement("li");
  const a = document.createElement("a");
  a.className = "deck-card";
  a.href = `seminar.html?id=${encodeURIComponent(seminar.slug)}`;

  const thumb = document.createElement("div");
  thumb.className = "deck-thumb";
  thumb.dataset.pdf = seminar.pdf || "";
  thumb.dataset.thumbnail = seminar.thumbnail || "";

  if (seminar.thumbnail) {
    const img = document.createElement("img");
    img.src = seminar.thumbnail;
    img.alt = "";
    img.loading = "lazy";
    thumb.appendChild(img);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "deck-thumb-placeholder";
    placeholder.textContent = "Loading preview…";
    thumb.appendChild(placeholder);
  }

  const body = document.createElement("div");
  body.className = "deck-body";

  const title = document.createElement("h2");
  title.className = "deck-title";
  title.textContent = seminar.title;

  body.appendChild(title);

  const meta = metaLine(seminar);
  if (meta) {
    const p = document.createElement("p");
    p.className = "deck-meta";
    p.textContent = meta;
    body.appendChild(p);
  }

  a.appendChild(thumb);
  a.appendChild(body);
  li.appendChild(a);
  return li;
}

async function renderPdfThumb(thumbEl) {
  const existing = thumbEl.dataset.thumbnail;
  if (existing) return;

  const pdfPath = thumbEl.dataset.pdf;
  if (!pdfPath) {
    thumbEl.querySelector(".deck-thumb-placeholder").textContent = "No PDF";
    return;
  }

  try {
    const doc = await pdfjsLib.getDocument({
      url: pdfPath,
      disableAutoFetch: true,
      disableStream: false,
    }).promise;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const targetWidth = Math.min(480, thumbEl.clientWidth || 320);
    const scale = targetWidth / base.width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d", { alpha: false });
    await page.render({ canvasContext: ctx, viewport }).promise;

    thumbEl.replaceChildren(canvas);
    doc.destroy();
  } catch {
    const placeholder = thumbEl.querySelector(".deck-thumb-placeholder");
    if (placeholder) placeholder.textContent = "Preview unavailable";
  }
}

function observeThumbs() {
  const thumbs = [...document.querySelectorAll(".deck-thumb")];
  if (!("IntersectionObserver" in window)) {
    thumbs.forEach((t) => renderPdfThumb(t));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        renderPdfThumb(entry.target);
      }
    },
    { rootMargin: "120px" }
  );

  thumbs.forEach((t) => io.observe(t));
}

async function main() {
  setStatus("Loading decks…");
  try {
    const seminars = await loadSeminars();
    grid.replaceChildren(...seminars.map(createCard));
    setStatus("");
    observeThumbs();
  } catch (err) {
    setStatus(err.message || "Failed to load seminars", true);
  }
}

main();
