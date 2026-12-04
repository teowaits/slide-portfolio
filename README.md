# Seminars (v1)

Standalone static site for Matteo Cavalleri’s seminar decks. Styled like [matteo.cavalleri.eu](https://matteo.cavalleri.eu/). Intended to sit later inside a broader personal portfolio.

## Local preview

Serve the project root over HTTP (required for ES modules and PDF.js):

```bash
python3 -m http.server 8080
```

Open [http://localhost:8080](http://localhost:8080).

## Pages

| Path | Purpose |
|------|---------|
| `index.html` | Deck landing |
| `seminar.html?id=<slug>` | Slide viewer + abstract / info / photos / video |
| `data/seminars.json` | Catalog (single source of truth) |
| `PDF/` | Slide decks (PDF) |

There is **no download button**. Slides are rendered with PDF.js; the UI does not link to the raw PDF. (Determined users can still recover files via network inspection—this is not DRM.)

## Adding or updating content (private)

**There is no public upload UI.** Only people with write access to this repository can change content.

1. Drop the PDF into `PDF/`.
2. Add or edit an entry in `data/seminars.json`:

```json
{
  "slug": "my-new-seminar",
  "title": "My New Seminar",
  "pdf": "PDF/My_New_Seminar.pdf",
  "date": "2026-03-15",
  "time": "14:00",
  "location": "Room 101, Example University",
  "host": "Example Society",
  "abstract": "One or two paragraphs…",
  "youtube": "https://www.youtube.com/watch?v=XXXXXXXXXXX",
  "photos": ["assets/photos/my-new-seminar/01.jpg"],
  "thumbnail": ""
}
```

3. Optional: put photos under `assets/photos/<slug>/` and list paths in `photos`.
4. Optional: set `thumbnail` to a static image path; otherwise the landing page renders page 1 of the PDF.
5. Commit and deploy. Keep the repo **private**, or restrict who can push.

Empty strings and empty `photos` arrays hide those sections on the seminar page.

### Field notes

- `slug` — URL id for `seminar.html?id=…` (unique, kebab-case).
- `youtube` — YouTube watch, short, or embed URLs are embedded as a player. Any other `http(s)` link (e.g. a university streaming page) is shown as “For video go to <link>”.
- `date` — `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`.
- `coauthors` — a string (`"A and B"`) or a list (`["A", "B"]`); shown as “with …” under the seminar title. Leave `""` or `[]` to hide.
- `location` — shown next to the date on the landing page cards.
- `photos` — any number of paths; shown as a grid on the seminar page, click to enlarge.

## Deploy notes

PDFs in this folder are large (~230 MB total). Fine for private hosting. For GitHub Pages, consider compressing decks or Git LFS before publishing.

## License

- **Code** (`*.html`, `css/`, `js/`): MIT. See [`LICENSE`](LICENSE).
- **Slides** (`PDF/`): © Matteo Cavalleri, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Wiley retains all rights to its name and logo; third-party images and event photos are excluded. See [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md).
