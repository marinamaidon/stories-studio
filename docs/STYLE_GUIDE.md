# Stories Studio — Style Guide

This document defines the shared visual and interaction rules for the Stories Studio editor. New controls and features should follow these rules instead of introducing one-off styling.

## 1. Visual direction

- Overall direction: calm editorial, warm neutral, minimal and image-focused.
- The interface should support the story being created, not compete with it.
- Use the existing palette and typography as the source of truth. Do not introduce a new accent color or font for an isolated control.
- Prefer clear labels and restrained borders over decorative effects.

## 2. Core color palette

Use these existing interface colors consistently:

| Purpose | Color |
| --- | --- |
| Main text | `#292521` |
| Primary control / dark surface | `#39332e` |
| Secondary text | `#827a72` |
| Muted accent | `#9a8170` |
| Warm border | `#ded5cb` |
| Light divider | `#eee7df` |
| Main page background | `#f8f5f0` |
| Panel background | `#fffdfa` |
| Canvas background | `#eee9e2` |

If a new semantic color is needed, add it here first and reuse it everywhere.

## 3. Typography

- Interface text: Manrope.
- Editorial headings and prominent display titles: Playfair Display.
- Control labels: compact, readable, and sentence case.
- Use the same font size and weight for controls that serve the same purpose.
- Avoid all-caps labels unless they are short, secondary eyebrow text.

## 4. Spacing and alignment

Use a consistent spacing scale based on multiples of 4 px:

| Use | Spacing |
| --- | ---: |
| Tight gap inside a control | 4–8 px |
| Gap between related controls | 8–12 px |
| Gap between settings groups | 16–20 px |
| Panel inner padding | 16–26 px |
| Large section separation | 24–32 px |

Rules:
- Align labels, fields, sliders, and buttons to the same left edge within a settings section.
- Keep the same vertical gap between equivalent controls in every section.
- Do not let labels touch buttons, sliders, or color fields.
- On narrow screens, wrap controls instead of shrinking text until it becomes difficult to read.

## 5. Story canvas and photo separation

- The story canvas always keeps the 9:16 ratio.
- Photo boundaries must be visually understandable in Grid, Stack, and Free layouts.
- Gaps between photos must be intentional, consistent, and clearly distinguishable from frame borders.
- Photo number labels must remain readable and use the same position and style for every photo.
- The selected photo may have an additional selected state, but selection styling must not be confused with the photo's actual frame.

## 6. Frame controls and frame behavior

All frame modes use the same frame-style selector and the same option order:

1. No frame
2. Classic
3. Double
4. Rounded
5. Polaroid

Frame application modes are:

- **Overall** — one frame around the full story composition.
- **Individual to all** — the same frame is applied to every photo.
- **Individual** — the frame is applied only to the selected photo.

The mode changes the area of application, not the layout or position of photos.

### Overall frame inset

- The overall frame must not sit flush against the canvas edge or photos.
- Provide a visible, adjustable inner inset between the outer frame and the photo composition.
- The inset must be preserved in the editor preview and in the exported image.
- The inset should scale proportionally with the 9:16 export so the exported composition matches the preview.
- The inset is a spacing setting, not a second photo gap.

### Double frame

- A double frame has two independently configurable colors: outer line and inner line.
- Both colors must have separate labels and separate color controls.
- Preview both colors immediately while the palette is being explored.
- Do not silently substitute a hard-coded color for either line.

### Polaroid

- Keep the characteristic larger bottom margin.
- Any Polaroid proportion variant must behave consistently in preview and export.

## 7. Color picker interaction

All color pickers follow one shared interaction pattern:

1. Opening the picker shows the current saved color.
2. Hovering or previewing a candidate color updates the live preview only.
3. Preview changes are temporary and must not overwrite the saved value.
4. **OK** applies and saves the draft color, then closes the picker.
5. Closing with the X discards the draft and restores the saved color. There is no separate Cancel button.
6. Keep the picker compact: show a small color trigger in the settings panel and open the palette only on demand.
7. Show the HEX value inside the palette so it can be copied and pasted into another color field.
8. Validate HEX input before enabling OK.

Use the same panel layout, button placement, close behavior, and spacing for frame colors, text color, and text outline color.

## 8. Controls and states

- Equivalent controls must look and behave alike throughout the editor.
- Primary actions use the existing dark neutral button style.
- Secondary actions use a light surface and a warm border.
- Selected options use the established dark filled state.
- Disabled controls must look disabled and must not respond to interaction.
- Every interactive control needs a visible focus state for keyboard navigation.
- Button labels should describe the action, not the implementation.

## 9. Preview and export consistency

- The editor preview and PNG export must use the same frame geometry, colors, spacing, and photo order.
- Temporary color-picker previews must never be exported.
- Changing frame mode must not move, reorder, resize, or recrop photos.
- When a visual feature is changed, check both the editor preview and exported 1080×1920 result.

## 10. Adding or changing UI

Before merging a UI change, check:

- Does it reuse existing colors, typography, and spacing?
- Does the same control look and behave the same in every relevant section?
- Are labels and boundaries clear when several photos are loaded?
- Does the preview match the exported result?
- Does closing a temporary panel with the X leave saved settings unchanged?
- Does the layout remain usable on a narrow screen?

If a new design rule is needed, update this document and then apply it consistently across the app.
