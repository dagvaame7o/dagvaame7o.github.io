import { getDocument, GlobalWorkerOptions } from "./vendor/pdf.min.mjs";

GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", import.meta.url).href;

const selector = document.getElementById("page");
const controls = document.getElementById("controls");
const contents = document.getElementById("contents");
const chapterLinks = [...contents.querySelectorAll("a[data-page]")];
const canvas = document.getElementById("book-page");
const pdf = document.getElementById("pdf-link");
const paper = document.getElementById("paper");
const prev = document.getElementById("prev");
const next = document.getElementById("next");
const zoom = document.getElementById("zoom");
const status = document.getElementById("status");
const pageNumbers = [...selector.options].map((option) => Number(option.value));
const firstPage = pageNumbers[0];
const lastPage = pageNumbers[pageNumbers.length - 1];
const compact = window.matchMedia("(max-width: 760px)");
const pdfPath = "./wooldridge-chapter-20-mn.pdf";
let currentPage = firstPage;
let revision = 0;
let frame = 0;
let task;
let rendered;

const book = getDocument({ url: pdfPath }).promise;

function reportProblem() {
  status.textContent = "Хуудас ачаалагдсангүй. Дээрх PDF холбоосоор уншина уу.";
}

async function renderPage() {
  const pageNumber = currentPage;
  const enlarged = zoom.getAttribute("aria-pressed") === "true";
  const width = enlarged ? Math.max(680, paper.clientWidth * 1.35) : Math.min(780, paper.clientWidth);
  const key = `${pageNumber}:${Math.round(width)}`;
  if (key === rendered) return;

  const request = ++revision;
  task?.cancel();
  status.textContent = `${pageNumber}-р талыг ачаалж байна…`;
  try {
    const document = await book;
    const page = await document.getPage(pageNumber - firstPage + 1);
    if (request !== revision) return;

    const scale = width / page.getViewport({ scale: 1 }).width * Math.min(2, window.devicePixelRatio || 1);
    const viewport = page.getViewport({ scale });
    const view = window.document.createElement("canvas");
    view.width = Math.ceil(viewport.width);
    view.height = Math.ceil(viewport.height);
    task = page.render({ canvas: view, viewport });
    await task.promise;
    if (request !== revision) return;

    canvas.width = view.width;
    canvas.height = view.height;
    canvas.getContext("2d").drawImage(view, 0, 0);
    canvas.hidden = false;
    canvas.setAttribute("aria-label", `Монгол орчуулгын ${pageNumber}-р тал`);
    rendered = key;
    status.textContent = `${pageNumber}-р тал · ${pageNumber - firstPage + 1}/${pageNumbers.length}`;
  } catch (error) {
    if (request === revision && error.name !== "RenderingCancelledException") reportProblem();
  }
}

function scheduleRender() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(renderPage);
}

function readHash() {
  const match = /^#p(\d+)$/.exec(window.location.hash);
  const page = match ? Number(match[1]) : firstPage;
  currentPage = pageNumbers.includes(page) ? page : firstPage;
  selector.value = String(currentPage);
  pdf.href = `${pdfPath}#page=${currentPage - firstPage + 1}`;
  prev.disabled = currentPage === firstPage;
  next.disabled = currentPage === lastPage;
  paper.scrollLeft = 0;

  const active = chapterLinks.reduce(
    (link, candidate) => Number(candidate.dataset.page) <= currentPage ? candidate : link,
    chapterLinks[0],
  );
  for (const link of chapterLinks) {
    if (link === active) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  scheduleRender();
}

function openPage(page) {
  if (pageNumbers.includes(page)) window.location.hash = `p${page}`;
}

contents.open = !compact.matches;
compact.addEventListener("change", (event) => { contents.open = !event.matches; });
for (const link of chapterLinks) {
  link.addEventListener("click", () => { if (compact.matches) contents.open = false; });
}
selector.addEventListener("change", () => openPage(Number(selector.value)));
prev.addEventListener("click", () => openPage(currentPage - 1));
next.addEventListener("click", () => openPage(currentPage + 1));
zoom.addEventListener("click", () => {
  const enlarged = paper.classList.toggle("is-zoomed");
  zoom.setAttribute("aria-pressed", String(enlarged));
  zoom.textContent = enlarged ? "Хэмжээнд тааруулах" : "Томруулах";
  scheduleRender();
});
window.addEventListener("hashchange", readHash);
let observedWidth = paper.clientWidth;
new ResizeObserver(() => {
  if (paper.clientWidth === observedWidth) return;
  observedWidth = paper.clientWidth;
  scheduleRender();
}).observe(paper);
controls.hidden = false;
readHash();
