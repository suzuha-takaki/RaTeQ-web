# RaTeQ Web developer guide

See the [User Guide](../GUIDE.md) for editor behavior and the [message catalog](messages.md) for diagnostics.

## Build and preview

Use Node.js, pnpm and Rust. From the portfolio root, run `git submodule update --init apps/rateq`. The web workspace lives in `apps/rateq`. Cargo fetches the shared renderer and filename generator at the revision pinned in [wasm/Cargo.toml](../wasm/Cargo.toml). No sibling checkout is needed.

From the RaTeQ-web root, install the WebAssembly target and matching binding generator once.

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.130 --locked --root wasm/.tools
```

Install the JavaScript dependencies and build the workspace.

```sh
pnpm install --frozen-lockfile
pnpm build
```

The build compiles the Rust bridge, generates JavaScript bindings, checks TypeScript and writes the Vite assets and manifest to `dist/`. The output has no standalone HTML entry point.

From the [portfolio](https://github.com/suzuha-takaki/suzuha-takaki.github.io) root, install its dependencies and stage the assets.

```sh
pnpm install --frozen-lockfile
pnpm rateq apps/rateq/dist
pnpm dev
```

Visit `/rateq/` on the local server. After editing the app, repeat the web build and the portfolio staging command. Run `pnpm check` and `pnpm build` in the portfolio to check the Astro integration.

## Where to make changes

| Area | Entry points |
|---|---|
| Editor, keyboard handling, source files and render scheduling | [main.ts](../src/main.ts) |
| Workspace markup and responsive layout | [workspace.html](../src/workspace.html), [style.css](../src/style.css) |
| Worker requests and WebAssembly initialization | [worker.ts](../src/worker.ts) |
| Rust functions exposed to JavaScript | [lib.rs](../wasm/src/lib.rs), [Cargo.toml](../wasm/Cargo.toml) |
| Build commands and asset manifest | [package.json](../package.json), [vite.config.ts](../vite.config.ts) |
| Filename generation, layout validation and SVG rendering | `crates/rateq-core` in the RaTeQ repository |
| Page layout, navigation, theme and asset staging | `BaseLayout.astro`, `src/pages/rateq/` and `stage-rateq.mjs` in the portfolio |

## Rendering and export

- The worker calls `export_svg` for the main Preview and `render_svg` for a styled export. Both use the shared Rust renderer.
- Keep the source snapshot with the last successful preview. An edit invalidates outstanding editor requests. A failed render leaves the previous snapshot available.
- Export has its own request sequence. Changes to export settings must leave the main image, zoom and alignment intact.
- PNG export rasterizes the styled SVG through Canvas. The export preview, download and clipboard use the prepared asset.
- Revoke object URLs when replacing or discarding images. Keep equation content local.

## Manual checks

1. Render `\frac{1}{2}` with **Tab**. Edit the fraction in Manual mode. Confirm Save uses the edited text while Export uses the previous render.
2. Try an undefined command, check that Preview survives, then correct it. Switch to Live and check the 300 ms delay.
3. Open a UTF-8 file with a custom extension. Check the suggested source and export names.
4. Change the theme, zoom and alignment. Export a transparent PNG and a colored SVG. Check both downloads and verify that the main preview stays unchanged.
5. Reduce the available height until the panes become tabs. Check keyboard navigation and expand and restore the workspace.

## Portfolio deployment

Push the web commit before updating the submodule reference in the portfolio. The Pages workflow checks out that commit, builds the assets from source and stages them before Astro builds the site. To update the shared library, change the Git revision in the Rust manifest and commit the refreshed Cargo lockfile with it.
