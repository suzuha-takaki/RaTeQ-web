#[wasm_bindgen::prelude::wasm_bindgen]
pub fn export_svg(source: &str) -> Result<Vec<u8>, String> {
    rateq_core::export_svg(source)
}

#[wasm_bindgen::prelude::wasm_bindgen]
pub fn render_svg(source: &str, size: f64, padding: f64, ink: &str) -> Result<Vec<u8>, String> {
    rateq_core::svg_with_style(source, size, padding, ink)
}

#[wasm_bindgen::prelude::wasm_bindgen]
pub fn generated_stem(seed: u32) -> String {
    rateq_core::generated_stem(seed.into())
}
