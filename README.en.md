# MiraNovel

[Deutsch](README.md) | **English** | [Türkçe](README.tr.md)

MiraNovel is a desktop application for writing, planning and revising novels and other long manuscripts. Manuscripts, characters and research remain together in a local project. For optional AI features, you can configure a local or external provider.

## What you can do with MiraNovel

- **Organize your manuscript.** Arrange chapters, scenes and notes in the binder using drag and drop. Switch between the editor, corkboard and outline, or search the entire project.
- **Write with focus.** Use typewriter mode, focus view and a split editor. Track your progress with writing goals and statistics.
- **Plan characters and plot.** Maintain character and location profiles, record relationships and events in the atlas, and keep sources in the research section.
- **Revise your writing.** Use local spelling and style checking, the author's dictionary and text-to-speech. Compare earlier versions of scenes using snapshots.
- **Back up and migrate projects.** Save projects as `.miranovel` files, configure automatic backups or import an existing Scrivener project.
- **Share manuscripts.** Export to DOCX, EPUB 3, Markdown or RTF. Print preview and PDF output using Typst are available for typesetting. A dedicated export is available for beta readers.

## Getting started

Launch MiraNovel and create a project, open an existing `.miranovel` file or import a Scrivener project. Create your first chapters and scenes in the binder. Use the export preview to select which parts of the manuscript to export.

## Run from source

You need Git, Node.js (20.19+ in the 20.x series or 22.12 and later), Rust with Cargo, and the [Tauri system prerequisites for your operating system](https://v2.tauri.app/start/prerequisites/).

```bash
git clone https://github.com/MiraSystem/MiraNovel.git
cd MiraNovel
npm ci
npm run tauri dev
```

PDF exports require the Typst command-line tool. If it is not included in the package, install Typst and ensure that `typst` is in your `PATH`.

Build the desktop application with `npm run tauri build`. For a signed Windows package, configure your own code-signing certificate in the [Tauri configuration](src-tauri/tauri.conf.json).

## Development

The frontend is in [`src/`](src/) and uses React, TypeScript, Vite, Tailwind CSS and Tiptap. Desktop integration and local processing are in [`src-tauri/`](src-tauri/) and use Tauri 2, Rust and SQLite.

```bash
npm test
npm run build
cd src-tauri
cargo fmt --check
cargo clippy -- -D warnings
cargo test
```

Submit bug reports and suggestions through [GitHub Issues](https://github.com/MiraSystem/MiraNovel/issues).

## Licensing and business use

- **Free** for private, non-commercial use. If you write your own literary works independently, you may publish and sell them without purchasing a business license.
- **A one-time license fee** applies to business use, such as use in a company, publishing house or client commissions. The license terms explain exceptions for certain institutions. The business license applies per company or self-employed individual. For companies, it covers employees performing work for that company. There are no recurring subscription fees.
- **Price on request.** Request a business license quote through [GitHub Issues](https://github.com/MiraSystem/MiraNovel/issues).

The [license terms](LICENSE) apply to new MiraNovel-specific changes. Code previously published under the [MIT license](licenses/MIT.txt) may continue to be used under that license, including for business purposes. Bundled dictionaries and other third-party components are subject to their respective licenses.
