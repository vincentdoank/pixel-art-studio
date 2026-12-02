# Pixel Lab — Pixel Art Studio

A lightweight, client-side pixel-art image editor.

## Run locally
1. Extract the project folder.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox, Safari).
3. Upload a PNG, JPG, or WEBP image.
4. Adjust pixel size, output scale, color filters, and background removal.
5. Export as PNG, WEBP, or JPEG.

No build step, API key, backend, or external dependency is required.

## Features
- Pixelation with adjustable pixel size and nearest-neighbor enlargement
- Brightness, contrast, saturation, hue, gamma, opacity, and tint
- Grayscale, sepia, duotone, and invert filters
- Smart corner-color flood-fill background removal
- Manual color removal with tolerance and optional edge-connected mode
- Eyedropper color sampling
- PNG / WEBP / JPEG export
- Local browser processing; images are not uploaded

## Notes
Smart removal is color-based flood fill, not AI semantic segmentation. It works best with backgrounds that are visually distinct from the subject. For complex backgrounds, use a dedicated AI background-removal model or manually select a color region.
