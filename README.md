# Stories Studio

Personal visual story editor for creating polished 9:16 social-media stories.

## Project status
Planning and setup. The GitHub repository is connected and being prepared. No application implementation has been committed yet.

## Product direction
Build one reusable story editor core, starting as a responsive web app/PWA. Later adapt it for iPhone, with reliable offline editing, and Telegram Mini App, respecting its network and storage limitations. The first release is a focused personal editor, not a full Canva/Picsart replacement.

## MVP scope
- Home screen, template/style library, editor, projects and favorites.
- Six visual directions: Editorial, Film, Minimal, Scrapbook, Art and Colorful.
- Initial target: 48 templates, eight per direction.
- Photo adjustments and crop/transform tools.
- Collages using 1–6 photos and 12–15 base layouts.
- Text, frames, stickers, textures, shapes and decorative overlays.
- Undo/redo and non-destructive editing.
- Export at 1080×1920 (9:16) as PNG/JPEG.
- Local editable project storage and recovery of unfinished work.

See [docs/STYLE_GUIDE.md](docs/STYLE_GUIDE.md) for shared interface, spacing, frame, and color-picker rules. See docs/PROJECT_BRIEF.md for requirements and docs/DECISIONS_AND_ROADMAP.md for implementation choices.

## Initial development setup
Windows requirements: Node.js LTS, Git for Windows and Visual Studio Code.

Planned initial stack: React + TypeScript + Vite; Konva.js for canvas, layers and interactive objects; IndexedDB for local project storage; Web Workers for heavier image-processing tasks where useful; PWA support for installability and offline use after initial resource caching.

The exact stack will be validated during the first prototype, especially on iPhone Safari.

## Development principles
1. Keep the editor core separate from iOS and Telegram integrations.
2. Store templates as data/configuration, not hard-coded screen layouts.
3. Preserve original photos; edits should be non-destructive.
4. Prioritize a usable, fast MVP over a large feature list.
5. Keep initial development budget at zero by using free tools and suitable open-source libraries.
