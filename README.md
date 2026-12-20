# RaTeQ Web
### Your equations never leave your device.

RaTeQ Web is a browser editor for LaTeX math fragments with manual and live preview. It shares its rendering library with [RaTeQ](https://github.com/suzuha-takaki/RaTeQ).

Save the source as a text file or export the rendered equation as SVG or PNG. RaTeQ Web renders equations in your browser without sending your source or rendered images to a server.

> **Status** — Active development.
> RaTeQ Web is part of [Suzuha Takaki’s website](https://suzuha-takaki.github.io/) and has its own release cycle.

## Quick Start

Open [RaTeQ Web](https://suzuha-takaki.github.io/rateq/).

See the [User Guide](GUIDE.md) for keyboard controls, file handling and export settings.

## Environment

RaTeQ Web uses WebAssembly and a Web Worker. The website serves the editor, renderer and fonts. The app processes the equation on your device.

Clipboard access depends on browser permissions. If copying fails, use **Download SVG** or **Download PNG**.

## Acknowledgements

I'd like to thank the maintainers and contributors of:
- [RaTeX](https://github.com/erweixin/RaTeX) for math rendering
- [CodeMirror](https://codemirror.net/) for the editor
- [Lucide](https://lucide.dev/) for icons-
- [IBM Plex](https://github.com/IBM/plex) for the interface fonts.

Thanks also to the authors and contributors of the other open-source libraries RaTeQ Web depends on.

## License

RaTeQ Web is licensed under the [MIT License](LICENSE).
Third-party libraries and assets, including bundled fonts, are subject to their own licenses.

## Feedback

Bug reports and suggestions are welcome through [GitHub Issues](https://github.com/suzuha-takaki/RaTeQ-web/issues). Please add screenshot if it helps illustrate the issue.

For rendering issues, please include your browser, a minimal example you’re comfortable sharing publicly and the output you expected.