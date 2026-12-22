# User Guide

## UI

RaTeQ Web starts with an empty Editor, **Live** rendering and **Wrap** enabled.

When the Editor and Preview are visible together, drag the divider to resize them. If there is too little vertical space for both, use the **Editor** and **Preview** tabs. The expand button at the bottom right hides the website header and footer. Press it again to restore them.

## Open source file

Choose **Open** or drop a text file onto the workspace. RaTeQ Web accepts UTF-8 with or without a byte order mark, including ASCII. Any filename extension is valid. Files containing NUL bytes are rejected.

Enter a LaTeX math fragment directly, without a document preamble. Opening another file replaces the current source and clears the previous preview. If you have unsaved edits, you can cancel before replacing them.

## Edit / Preview

### Keyboard

| Key | Where | Action |
|---|---|---|
| Enter | Editor | Insert a newline |
| Tab | Editor | Render immediately and open Preview if the panes are separate tabs |
| Esc | Editor | Move keyboard focus to Wrap |
| Tab | Focused equation in tabbed view | Return to the Editor |
| Enter / Esc | Zoom field | Apply the new percentage / cancel the edit |

**Wrap** displays long lines across multiple rows without adding line breaks to the source.

### Rendering

- **Manual** keeps the previous result visible while you edit. Press **Tab** or select **Render** to update it.
- **Live** renders 300 ms after the last edit. The Render button is hidden. **Tab** still renders immediately.

A failed render leaves the last successful result available. **Previous render** means the displayed equation came from different source text. Check the [message catalog](docs/messages.md) if a render fails.

### Preview controls

Use the alignment buttons to place the equation on the left, in the center or on the right. The **−** and **+** buttons change zoom by 10 percentage points. You can also enter a value from 10% to 500%.

Zoom, alignment and the website theme affect only the main Preview. The export panel has a separate preview of the file you will receive.

## Save source file / Export PNG/SVG

**Save** downloads the current editor text. **Export** uses the last successful render. For example, if you render `x^2` and then type `x^3` in Manual mode, Save writes `x^3` and Export still produces `x^2`. Render again to update the export.

### Default filenames

| Source | Save | SVG | PNG |
|---|---|---|---|
| New, with example generated name | `silver-fox.txt` | `silver-fox.svg` | `silver-fox.png` |
| Opened as `notes.math` | `notes.math` | `notes.svg` | `notes.png` |

For an opened file, edit its name next to **Open** to change the suggested source filename. The browser handles the download location and duplicate names. Save requests a download and does not write back to the original file.

### Export settings

Select **Export** in Preview. The export preview at the bottom of the panel shows the result and its dimensions.

| Setting | Default | Options |
|---|---|---|
| Format | SVG | SVG or PNG |
| Font size | 32 px | 1–1024 px |
| Padding | 8 px | 0–256 px |
| Equation color | Black | Choose the default foreground color |
| Transparent | On | Turn off to choose a background color |
| Resolution | 2× | PNG only, 1× through 64× in whole steps |

Font size arrows change the value by 1 px. Padding arrows cycle through preset values. You can also type an integer directly. PNG exports are limited to 16 million pixels total and 16,384 pixels per side. At 2×, PNG doubles both dimensions of the 1× image.

Choose **Download SVG** or **Download PNG** to save the file. The copy button copies SVG source as text or PNG as an image.

SVG embeds outlines for supported math glyphs. Some text outside the bundled fonts can depend on fonts installed on the viewing device. Use PNG when the appearance of that text must remain fixed.

## Leaving the page

Save any source you want to keep before closing or reloading the page. RaTeQ Web does not restore an editing session after reload.
