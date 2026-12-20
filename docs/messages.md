# Messages

Look up messages by the action that triggered them. RaTeQ Web displays messages in the workspace, beside Preview or in the export panel. The browser handles file prompts and download notifications.

## Opening and saving

| Message | Meaning |
|---|---|
| `Discard your changes and open …?` | Opening another file would replace unsaved edits. Cancel to keep editing. |
| `Open a UTF-8 text file.` | The file could not be read as UTF-8 text or contains a NUL byte. Check its contents and encoding. |
| `Source download requested` | The browser received the download request. Check the browser’s downloads to confirm completion. |

## Rendering LaTeX

| Message | Meaning |
|---|---|
| `Enter a formula to render.` | The source is empty or contains only whitespace. |
| `Rendering…` | The editor is waiting for the current render. |
| `Previous render` | The source has changed since the displayed equation was rendered. |
| `Renderer unavailable. Reload the page to retry.` | The rendering worker failed. Save your source before reloading. |

RaTeX reports parsing and layout errors in the status bar. For example, an undefined command such as `\notarealcommand{x}` can produce a parse error with a source position. Correct the fragment and render again. The last successful preview remains available.

## Exporting

| Message | Meaning |
|---|---|
| `Render a formula before exporting.` | There is no successful render for this document yet. |
| `Preparing…` | The export panel is generating the selected asset. Wait for its dimensions to appear. |
| `Reduce the export size or resolution.` | The PNG would exceed 16,000,000 pixels or 16,384 pixels on either side. Reduce resolution, font size or padding. |
| `PNG encoding failed` | The browser could not encode the image. Try a smaller PNG or use SVG. |
| `Copied` | The browser copied the selected image or SVG source. |
| `Clipboard unavailable. Use Download instead.` | The clipboard operation failed. Download the file or check browser permissions. |
