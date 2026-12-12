# Stories Studio — Project Brief

## 1. Purpose
Stories Studio is a personal tool for designing attractive social-media Stories: photo layouts, collages, frames, filters, typography and decorative details. The goal is to make polished compositions quickly while still allowing full manual control.

## 2. Platforms and delivery strategy
Target platforms: iPhone application and Telegram Mini App.

Recommended sequence:
1. Build a shared responsive web editor.
2. Make it installable as a Progressive Web App (PWA) and validate it on iPhone Safari.
3. Add native iOS packaging/integrations when a macOS/Xcode build environment is available.
4. Adapt the shared editor to Telegram Mini Apps.

The user currently develops on Windows and has an iPhone for testing. A native iOS build with Xcode requires macOS, so the first practical route is a web app/PWA. A PWA can support offline work after the app shell and required assets have been cached; first-time loading still requires a network connection. Telegram Mini Apps should not be promised to work fully offline.

## 3. Product experience
The editor should support two workflows:
- Quick styling: choose a photo and apply a ready-made visual style/template.
- Manual editing: build a composition by arranging photos, text and graphic elements.

Visual style categories: Editorial, Film, Minimal, Scrapbook, Art and Colorful.

Initial template target: 48 templates, eight in each category. This is a target for the initial library, not a blocker for the first technical prototype.

## 4. MVP functional requirements

### 4.1 Home screen
- Create a new Story.
- Choose photos.
- Browse templates/styles.
- Open saved projects.
- Access favorites.

### 4.2 Photo editing
- Crop, scale and rotate.
- Brightness, contrast, saturation, temperature and exposure.
- Grain, blur and vignette.
- Undo/redo.
- Compare edited result with original.
- Non-destructive workflow: never overwrite the original photo.

### 4.3 Collages
- Support 1–6 photos.
- Provide 12–15 base layouts.
- Allow free positioning, scaling and rotation.
- Support rounded corners, shadows, overlays and masks.

### 4.4 Text and graphic elements
- Frames, backgrounds, stickers, paper textures, tape, lines, geometric shapes, date stamps and text.
- Text controls: font, size, color, letter spacing, alignment, opacity, shadow, position and rotation.
- Start with 8–10 fonts whose licenses permit the intended use.

### 4.5 Export and projects
- Story canvas ratio: 9:16.
- Export resolution: 1080×1920.
- PNG and JPEG export.
- Save output to the device photo library where platform permissions allow.
- Save editable projects locally.
- Restore unfinished work after closing/reopening the app.

## 5. Explicitly out of scope for MVP
- Social network or user profiles.
- Cloud synchronization.
- AI-generated designs.
- Subscriptions or paid marketplace.
- Video editing and animation.
- Collaborative editing.
- Direct publishing to Instagram.

## 6. Quality requirements
- Touch-friendly interface designed for phone screens first.
- Responsive layout for desktop development and testing.
- Smooth manipulation of canvas objects on supported iPhones.
- Clear undo/redo behavior.
- Original images remain unchanged.
- Local projects should survive app restarts.
- Exported image dimensions and aspect ratio must be correct.
- Handle large photos carefully to avoid memory and performance problems.

## 7. Acceptance criteria for the first usable MVP
A user can:
1. Open the app on an iPhone.
2. Select a photo.
3. Apply a template or create a composition manually.
4. Adjust the photo and add text/graphic elements.
5. Undo and redo edits.
6. Save the editable project locally.
7. Export a 1080×1920 PNG or JPEG.
8. Reopen a saved project and continue editing.

## 8. Budget
Initial target budget: zero. Prefer free development tools and open-source libraries. Avoid paid subscriptions and contractors during the prototype stage.

Potential future costs must be evaluated before native distribution. App Store publication generally requires Apple Developer Program membership. This is not needed to begin web/PWA development.

## 9. Current project setup
- GitHub repository: https://github.com/marinamaidon/stories-studio
- Repository visibility: private.
- Development computer: Windows.
- Test device: iPhone.
- Local setup: Visual Studio Code, Node.js LTS and Git for Windows.
- The repository is a project source-of-truth location; the local working copy will be used to run and test the app.
