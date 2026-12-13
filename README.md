# Bento 01 · Security

A security bento grid. The hero card shows threats (bug, virus, injection, attack icons)
built from red particles. They fly toward the edge firewall and disintegrate on contact
with its shield, while a green pulse carries clean traffic on to the "Secure" badge.

## Run locally

```bash
npm run dev
```

Then open http://localhost:5173.

No dependencies: plain HTML, CSS and a canvas particle system in `main.js`.

## Files

- `index.html`: bento grid markup
- `styles.css`: card, browser mock and layout styles
- `main.js`: particle threats, dissolve physics, shield/impact feedback, live counters
- `server.js`: tiny static server used by `npm run dev`
