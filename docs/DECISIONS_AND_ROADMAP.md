# Stories Studio — Decisions and Roadmap

## 1. Initial technical direction
Proposed stack (to be validated with a working prototype):
- React + TypeScript + Vite: application shell and shared UI.
- Konva.js: canvas, layers, selection and object manipulation.
- Canvas APIs and/or WebGL: image effects, depending on quality and performance tests.
- Web Workers: move expensive processing off the main UI thread where practical.
- IndexedDB: local projects, cached assets and offline data.
- PWA service worker: cache the app shell and selected assets for offline use.
- Capacitor: possible later iOS wrapper and native integrations.
- Telegram Mini Apps API: Telegram-specific launch and integration layer.

Important platform constraint: building/signing a native iOS app with Xcode requires macOS. The current Windows computer is suitable for developing and testing the web/PWA version, but not for running the normal Xcode iOS build process.

## 2. Architecture principles
- Keep the composition/editor engine platform-independent.
- Keep platform-specific capabilities behind adapters (photo library, share/export, haptics, Telegram bridge).
- Represent templates as JSON/data configurations describing canvas, layers, assets and styling.
- Do not hard-code each template as a separate UI implementation.
- Keep edits as project state/operations so the original source photo is preserved.
- Separate project serialization from rendering and export.
- Track asset licensing and attribution where required.

## 3. Suggested project phases

### Phase 0 — Environment and repository
- Install VS Code, Node.js LTS and Git for Windows.
- Verify node -v, npm -v and git --version.
- Create the Vite React + TypeScript project.
- Run the starter app locally.
- Connect the local project to this private GitHub repository.

### Phase 1 — UX skeleton
- Define the phone-first layout.
- Build the home screen, template selection, editor, editing panel and export screen.
- Use placeholder assets initially.

### Phase 2 — Canvas foundation
- Add the 9:16 canvas.
- Implement layers, selection, drag, scale, rotate and ordering.
- Add serialization for editable projects.

### Phase 3 — Photo editing
- Add crop and basic adjustments.
- Add undo/redo and before/after comparison.
- Validate image quality and performance on iPhone Safari.

### Phase 4 — Templates and collages
- Add data-driven template definitions.
- Implement collage layouts and free placement.
- Add frames, masks, overlays and backgrounds.

### Phase 5 — Typography and decorative assets
- Add text controls and licensed fonts.
- Add stickers, textures, tape, shapes and stamps.
- Build favorites and reusable compositions.

### Phase 6 — Local projects and export
- Store projects in IndexedDB.
- Add recovery of unfinished work.
- Export PNG/JPEG at 1080×1920.
- Test memory usage and large-photo handling.

### Phase 7 — PWA and offline
- Add app manifest and service worker.
- Cache the application shell and selected assets.
- Verify offline relaunch and editing after a successful initial load.
- Test installation flow on iPhone Safari.

### Phase 8 — Platform adaptations
- Evaluate native iOS packaging and photo-library integration when a macOS/Xcode environment is available.
- Adapt launch, safe-area and sharing behavior for Telegram Mini Apps.
- Document Telegram's network/offline limitations.

## 4. Planning estimate
An earlier rough estimate was 10–14 weeks for a regular, focused build with AI assistance. This is only a planning estimate, not a delivery commitment. Solo development, learning the toolchain, device testing and image-processing performance may extend it.

## 5. Immediate next action
Do not start feature implementation until the Windows development tools are installed and verified. Then scaffold the Vite project, run it locally, and commit the working baseline to GitHub.
