import "./style.css";
import workspace from "./workspace.html?raw";
import {
  EditorView,
  drawSelection,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  placeholder,
} from "@codemirror/view";
import { EditorState, Compartment } from "@codemirror/state";
import { history, historyKeymap, defaultKeymap } from "@codemirror/commands";
import {
  StreamLanguage,
  bracketMatching,
  HighlightStyle,
  syntaxHighlighting,
} from "@codemirror/language";
import { stexMath } from "@codemirror/legacy-modes/mode/stex";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { highlightSelectionMatches } from "@codemirror/search";
import { tags } from "@lezer/highlight";
import {
  createIcons,
  Copy,
  FolderOpen,
  Save,
  Share,
  Play,
  Plus,
  Minus,
  X,
  TextAlignStart,
  TextAlignCenter,
  TextAlignEnd,
  Maximize2,
  Minimize2,
  ChevronUp,
  ChevronDown,
  Sun,
  Moon,
  WrapText,
} from "lucide";

const root = document.querySelector<HTMLElement>("#rateq")!;
root.innerHTML = workspace;
createIcons({
  root,
  icons: {
    Copy,
    FolderOpen,
    Save,
    Share,
    Play,
    Plus,
    Minus,
    X,
    TextAlignStart,
    TextAlignCenter,
    TextAlignEnd,
    Maximize2,
    Minimize2,
    ChevronUp,
    ChevronDown,
    Sun,
    Moon,
    WrapText,
  },
});
const el = (id: string) => root.querySelector<HTMLElement>("#" + id)!;
const field = (id: string) => el(id) as HTMLInputElement;
const pressed = (id: string, on: boolean) =>
  el(id).setAttribute("aria-pressed", String(on));
const hint = "Tab to render · Esc to leave the editor";
function say(message = hint, severity: "info" | "error" | "warning" = "info") {
  const status = el("message");
  status.textContent = message;
  status.dataset.severity = severity;
}
const theme = el("workspaceTheme");
const themeKey = "rateq.theme";
function setTheme(light: boolean) {
  root.dataset.workspaceTheme = light ? "light" : "dark";
  theme.title = light
    ? "Switch RaTeQ to dark mode"
    : "Switch RaTeQ to light mode";
  theme.setAttribute("aria-label", theme.title);
}
let lightMode = false;
try {
  lightMode = localStorage.getItem(themeKey) === "light";
} catch {
  // Storage can be disabled.
}
setTheme(lightMode);
theme.onclick = () => {
  setTheme(root.dataset.workspaceTheme === "dark");
  try {
    localStorage.setItem(themeKey, root.dataset.workspaceTheme!);
  } catch {
    // Keep the selection for this page even without storage.
  }
};
const expand = el("expand");
expand.hidden = false;
expand.onclick = () => {
  const full = root.toggleAttribute("data-expanded");
  pressed("expand", full);
  expand.title = full ? "Restore site header and footer" : "Expand workspace";
  expand.setAttribute("aria-label", expand.title);
};
let format = "SVG";
const pane = el("workspace"),
  panel = el("panel"),
  result = el("result") as HTMLImageElement;
const form = el("options") as HTMLFormElement;
const worker = new Worker(new URL("./worker.ts", import.meta.url), {
  type: "module",
});
const wrapping = new Compartment();
let wrap = true,
  live = true,
  zoom = 100,
  timer = 0,
  revision = 0,
  saved = "";
let snapshot: { source: string; preview: string } | undefined;
function releaseSnapshot() {
  if (snapshot) URL.revokeObjectURL(snapshot.preview);
  snapshot = undefined;
  clearExport();
}
function svgUrl(svg: string) {
  return URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
}

let pending = false;
const compact = () => root.classList.contains("compact");
function showPreview(show: boolean) {
  pane.classList.toggle("preview", show);
  pressed("editTab", !show);
  pressed("previewTab", show);
  if (show) el("canvas").focus();
  else editor.focus();
}
new ResizeObserver(() => {
  const small = pane.clientHeight < 390;
  if (compact() !== small) {
    root.classList.toggle("compact", small);
    if (!small || editor.hasFocus) showPreview(false);
  }
}).observe(pane);
el("editTab").onclick = () => showPreview(false);
el("previewTab").onclick = () => showPreview(true);
el("canvas").onkeydown = (e) => {
  if (
    compact() &&
    e.key === "Tab" &&
    !e.shiftKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    e.preventDefault();
    showPreview(false);
  }
  if (e.key === "Escape") showPreview(false);
};
const divider = el("divider");
divider.onpointerdown = (e) => divider.setPointerCapture(e.pointerId);
divider.onpointermove = (e) => {
  if (!divider.hasPointerCapture(e.pointerId)) return;
  const bounds = pane.getBoundingClientRect();
  pane.style.setProperty(
    "--split",
    Math.max(
      25,
      Math.min(75, (100 * (e.clientY - bounds.top)) / bounds.height),
    ) + "%",
  );
};

const extensions = [
  lineNumbers(),
  drawSelection(),
  history(),
  highlightActiveLine(),
  highlightActiveLineGutter(),
  highlightSelectionMatches(),
  EditorState.allowMultipleSelections.of(true),
  EditorView.contentAttributes.of({
    "aria-label": "LaTeX source",
    spellcheck: "false",
  }),
  StreamLanguage.define(stexMath),
  bracketMatching(),
  closeBrackets(),
  placeholder("Type a LaTeX fragment…"),
  syntaxHighlighting(
    HighlightStyle.define([
      {
        tag: [
          tags.keyword,
          tags.tagName,
          tags.atom,
          tags.special(tags.variableName),
        ],
        color: "var(--accent)",
      },
      { tag: tags.comment, color: "var(--muted)", fontStyle: "italic" },
    ]),
  ),
  keymap.of([
    {
      key: "Escape",
      run: () => {
        el("wrap").focus();
        return true;
      },
    },
    {
      key: "Tab",
      run: () => {
        render(true);
        return true;
      },
    },
    ...closeBracketsKeymap,
    ...historyKeymap,
    ...defaultKeymap,
  ]),
  wrapping.of(EditorView.lineWrapping),
  EditorView.updateListener.of((update) => {
    if (update.docChanged) changed();
  }),
];
const editor = new EditorView({ parent: el("editor"), extensions });
editor.contentDOM.addEventListener("blur", () => editor.setTabFocusMode(false));
editor.focus();
say();
const source = () => editor.state.doc.toString();
el("wrap").onclick = () => {
  wrap = !wrap;
  pressed("wrap", wrap);
  editor.dispatch({
    effects: wrapping.reconfigure(wrap ? EditorView.lineWrapping : []),
  });
};

function controls() {
  const disabled = !prepared || pending || !form.checkValidity();
  for (const id of ["download", "copy"])
    (el(id) as HTMLButtonElement).disabled = disabled;
  el("status").dataset.severity =
    !pending && snapshot && snapshot.source !== source() ? "warning" : "info";
  el("status").textContent = pending
    ? "Rendering…"
    : snapshot && snapshot.source !== source()
      ? "Previous render"
      : "";
}
function changed() {
  clearTimeout(timer);
  revision++;
  pending = false;
  controls();
  say();
  if (live) timer = window.setTimeout(() => render(false), 300);
}
function mode(auto: boolean) {
  live = auto;
  el("render").hidden = live;
  el("empty").textContent = live
    ? "Start typing to preview"
    : "Press Tab or select Render to preview";
  pressed("manual", !auto);
  pressed("live", auto);
  clearTimeout(timer);
  if (live && source().trim()) render(false);
}
el("manual").onclick = () => mode(false);
el("live").onclick = () => mode(true);
el("render").onclick = () => render(true);
function render(open: boolean) {
  clearTimeout(timer);
  const text = source();
  const id = ++revision;
  pending = !!text.trim();
  controls();
  if (!pending) {
    say("Enter a formula to render.", "warning");
    return;
  }
  say();
  worker.postMessage({ id, source: text, open });
}

// Increase intrinsic resolution for apps that rasterize dropped SVGs.
// Preserve the viewBox and compensate in setZoom for the on-screen preview.
const previewScale = 4;
function previewSvg(svg: string) {
  return svg.replace(/<svg[^>]*>/, (tag) =>
    tag.replace(
      /(width|height)="([0-9.]+)pt"/g,
      (_, axis, value) => `${axis}="${Number(value) * previewScale}pt"`,
    ),
  );
}

type RenderResult = {
  id: number;
  source: string;
  open: boolean;
  svg: string;
  error?: string;
  exporting: boolean;
};
worker.onmessage = async ({
  data,
}: {
  data: RenderResult | { stem: string };
}) => {
  if ("stem" in data) {
    unnamed ??= data.stem;
    return;
  }
  if (data.exporting) return finishExport(data);
  if (data.id !== revision) return;
  let url = "";
  try {
    if (data.error) throw data.error;
    url = svgUrl(previewSvg(data.svg));
    const image = new Image();
    image.src = url;
    await image.decode();
    if (data.id !== revision) return;
    releaseSnapshot();
    snapshot = { source: data.source, preview: url };
    result.onload = () => setZoom(zoom);
    result.src = url;
    url = "";
    result.hidden = false;
    el("empty").hidden = true;
    result.alt = data.source;
    if (data.open && compact()) showPreview(true);
    refreshExport();
  } catch (error) {
    if (data.id === revision) say(String(error), "error");
  } finally {
    if (url) URL.revokeObjectURL(url);
    if (data.id === revision) {
      pending = false;
      controls();
    }
  }
};
worker.onerror = () => {
  pending = false;
  controls();
  say("Renderer unavailable. Reload the page to retry.", "error");
};
const zoomInput = field("zoom");
function setZoom(value: number) {
  zoom = Number.isFinite(value)
    ? Math.max(10, Math.min(500, Math.round(value)))
    : zoom;
  zoomInput.value = String(zoom);
  if (snapshot)
    result.style.width =
      (result.naturalWidth * zoom) / (200 * previewScale) + "px";
}
el("minus").onclick = () => setZoom(zoom - 10);
el("plus").onclick = () => setZoom(zoom + 10);
zoomInput.onfocus = () => zoomInput.select();
zoomInput.onblur = () =>
  setZoom(zoomInput.value.trim() ? Number(zoomInput.value) : zoom);
zoomInput.onkeydown = (e) => {
  if (e.key === "Escape") zoomInput.value = String(zoom);
  if (e.key === "Enter" || e.key === "Escape") zoomInput.blur();
  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    e.preventDefault();
    setZoom(zoom + (e.key === "ArrowUp" ? 10 : -10));
  }
};
const positions = ["left", "center", "right"];
for (const position of positions)
  el(position).onclick = () => {
    el("canvas").dataset.align = position;
    for (const item of positions) pressed(item, item === position);
  };
function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
let unnamed: string | undefined;
const filename = field("filename");
function stem() {
  const name = filename.value;
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name || (unnamed ??= "equation");
}
el("save").onclick = () => {
  saved = source();
  download(
    new Blob([saved], { type: "text/plain;charset=utf-8" }),
    filename.value || stem() + ".txt",
  );
  say("Source download requested");
};
async function load(file: File) {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
    if (text.includes("\0")) throw Error("Invalid source");
    if (
      source() !== saved &&
      !confirm("Discard your changes and open " + file.name + "?")
    )
      return;
    editor.setState(EditorState.create({ doc: text, extensions }));
    if (!wrap) editor.dispatch({ effects: wrapping.reconfigure([]) });
    saved = source();
    filename.value = file.name;
    filename.hidden = false;
    field("output").value = stem() + "." + format.toLowerCase();
    releaseSnapshot();
    result.removeAttribute("src");
    result.hidden = true;
    el("empty").hidden = false;
    showPreview(false);
    changed();
  } catch {
    say("Open a UTF-8 text file.", "error");
  }
}
el("open").onclick = () => field("file").click();
field("file").onchange = () => {
  const input = field("file");
  if (input.files?.length) void load(input.files[0]);
  input.value = "";
};
window.addEventListener("dragover", (e) => {
  if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
});
window.addEventListener(
  "drop",
  (e) => {
    const file = e.dataTransfer?.files[0];
    if (file) {
      e.preventDefault();
      e.stopPropagation();
      void load(file);
    }
  },
  true,
);
window.onbeforeunload = (e) => {
  if (source() !== saved) {
    e.preventDefault();
    e.returnValue = true;
  }
};
function sidebar(open: boolean) {
  panel.hidden = !open;
  refreshExport();
  el("export").setAttribute("aria-expanded", String(open));
  if (open) {
    field("output").value = stem() + "." + format.toLowerCase();
    controls();
    if (!snapshot) say("Render a formula before exporting.", "warning");
  }
}
el("export").onclick = () => sidebar(Boolean(panel.hidden));
el("close").onclick = () => sidebar(false);
const png = () => format === "PNG";
const slider = field("quality");
const scale = () => (png() ? slider.valueAsNumber : 1);
function syncResolution() {
  el("resolution").hidden = !png();
  const multiplier = scale() + "×";
  slider.setAttribute("aria-valuetext", multiplier);
  el("multiplier").textContent = multiplier;
}
const proof = el("export-image") as HTMLImageElement;
// Compare contrast against the less favorable tile in each checkerboard.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function updateCheckerboard() {
  proof.classList.toggle("transparent", field("transparent").checked);
  const color = field(field("transparent").checked ? "ink" : "paper").value;
  const value = luminance(color) + 0.05;
  const lightContrast = (luminance("#e0e0e0") + 0.05) / value;
  const darkContrast = value / (luminance("#505050") + 0.05);
  proof.parentElement!.classList.toggle(
    "dark-checks",
    darkContrast > lightContrast,
  );
}
let exportRevision = 0;
let prepared: Blob | undefined;
function clearExport() {
  exportRevision++;
  prepared = undefined;
  if (proof.src) URL.revokeObjectURL(proof.src);
  proof.removeAttribute("src");
  proof.hidden = true;
  el("dimensions").textContent = "";
  delete el("dimensions").dataset.severity;
}
function refreshExport() {
  const id = ++exportRevision;
  prepared = undefined;
  controls();
  if (panel.hidden || !snapshot || !form.checkValidity()) {
    clearExport();
    return;
  }
  delete el("dimensions").dataset.severity;
  el("dimensions").textContent = "Preparing…";
  worker.postMessage({
    exporting: true,
    id,
    source: snapshot.source,
    size: field("size").valueAsNumber,
    padding: field("padding").valueAsNumber,
    ink: field("ink").value,
  });
}
async function finishExport(data: RenderResult) {
  if (data.id !== exportRevision) return;
  let url = "";
  try {
    if (data.error) throw data.error;
    // RaTeX labels the pixel-sized viewBox dimensions in points.
    // Keep the geometry and make one SVG unit equal one CSS pixel at 1×.
    let svg = data.svg.replace(/<svg[^>]*>/, (tag) =>
      tag.replace(/(\s(?:width|height)="[0-9.]+)pt"/g, '$1px"'),
    );
    if (!field("transparent").checked) {
      const background = field("paper").value;
      svg = svg.replace(
        /<svg[^>]*>/,
        (match) =>
          match +
          '<rect width="100%" height="100%" fill="' +
          background +
          '"/>',
      );
    }
    const vector = new Blob([svg], { type: "image/svg+xml" });
    url = URL.createObjectURL(vector);
    const image = new Image();
    image.src = url;
    await image.decode();
    if (data.id !== exportRevision) return;
    const w = image.naturalWidth * scale(),
      h = image.naturalHeight * scale();
    const blob = png() ? await rasterize(image, w, h) : vector;
    if (data.id !== exportRevision) return;
    if (proof.src) URL.revokeObjectURL(proof.src);
    updateCheckerboard();
    prepared = blob;
    proof.src = URL.createObjectURL(blob);
    proof.hidden = false;
    el("dimensions").textContent = w + " × " + h + " px";
  } catch (error) {
    if (data.id === exportRevision) {
      clearExport();
      el("dimensions").dataset.severity = "error";
      el("dimensions").textContent = String(error);
    }
  } finally {
    if (url) URL.revokeObjectURL(url);
    controls();
  }
}
for (const choice of ["SVG", "PNG"]) {
  el(choice.toLowerCase()).onclick = () => {
    format = choice;
    pressed("svg", !png());
    pressed("png", png());
    field("output").value =
      field("output").value.replace(/\.(png|svg)$/i, "") +
      "." +
      format.toLowerCase();
    syncResolution();
    el("copy").title = png() ? "Copy PNG" : "Copy SVG source";
    el("copy").setAttribute("aria-label", el("copy").title);
    el("download").textContent = "Download " + format;
    refreshExport();
  };
}
function stepper(id: string, steps?: number[]) {
  const input = field(id);
  function step(up: boolean) {
    const current = input.valueAsNumber;
    if (Number.isNaN(current)) input.value = input.defaultValue;
    else if (!steps) {
      if (up) input.stepUp();
      else input.stepDown();
    } else {
      const choices = up ? steps : [...steps].reverse();
      input.valueAsNumber =
        choices.find((n) => (up ? n > current : n < current)) ??
        choices[choices.length - 1];
    }
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  el(id + "-up").onclick = () => step(true);
  el(id + "-down").onclick = () => step(false);
  input.onkeydown = (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      step(e.key === "ArrowUp");
    }
    if (e.key === "Enter") {
      e.preventDefault();
      input.blur();
    }
  };
}
stepper("size");
stepper(
  "padding",
  [0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128, 160, 192, 256],
);
form.oninput = (e) => {
  const id = (e.target as HTMLElement).id;
  if (id === "quality") syncResolution();
  field("paper").parentElement!.hidden = field("transparent").checked;

  if (id !== "output") refreshExport();
};
async function rasterize(image: HTMLImageElement, w: number, h: number) {
  if (w * h > 16000000 || Math.max(w, h) > 16384)
    throw Error("Reduce the export size or resolution.");
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(image, 0, 0, w, h);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) =>
      blob ? resolve(blob) : reject(Error("PNG encoding failed")),
    ),
  );
}
form.onsubmit = async (e) => {
  e.preventDefault();
  if (!prepared || pending) return;
  const name =
    field("output")
      .value.trim()
      .replace(/\.(png|svg)$/i, "") || stem();
  const ext = format.toLowerCase();
  try {
    download(prepared, name + "." + ext);
  } catch (error) {
    say(String(error), "error");
  }
};
el("copy").onclick = async () => {
  if (!prepared || pending) return;
  try {
    if (png())
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": prepared }),
      ]);
    else await navigator.clipboard.writeText(await prepared.text());
    say("Copied");
  } catch {
    say("Clipboard unavailable. Use Download instead.", "warning");
  }
};
controls();
