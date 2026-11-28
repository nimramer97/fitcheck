# FitCheck — Interactive Space & Furniture Planner

**Plan • Design • Fit**

FitCheck is a browser-based 2D room and furniture planning tool. Users can create a scaled room, place furniture to exact dimensions, rotate objects, and check overlaps, wall boundaries, and walkway clearances in real time.

## Features
- **Account & Guest Mode:** Sign up, log in, or continue as a guest with local browser persistence.
- **Room Creation:** Enter length and width in `ft`, `m`, `cm`, or `in` (all internal math runs in centimetres).
- **Interactive 2D Room Editor:** Drag-and-drop furniture, 90° rotation (`R`), grid snapping, zoom, undo/redo, and custom furniture dimensions.
- **Fit Analysis Engine:** Real-time boundary checking, overlap detection, configurable clearance guidelines, and occupied vs. free floor area.
- **Theme Support:** Warm beige, brown & dusty pink palette with Light and Dark modes.
- **Export:** Export room plans as PNG, print/save as PDF, or download a text measurement summary.

## Run Locally
Open `index.html` directly in any modern browser, or run the included PowerShell server on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Then open `http://localhost:8080`.
