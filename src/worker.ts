import init, {
  export_svg,
  render_svg,
  generated_stem,
} from "../wasm/pkg/app.js";
const ready = init().then(() => {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  self.postMessage({ stem: generated_stem(seed) });
});
self.onmessage = async ({ data }) => {
  const { source, size, padding, ink, exporting } = data;
  try {
    await ready;
    const bytes = exporting
      ? render_svg(source, size, padding, ink)
      : export_svg(source);
    self.postMessage({ ...data, svg: new TextDecoder().decode(bytes) });
  } catch (error) {
    self.postMessage({ ...data, error: String(error) });
  }
};
