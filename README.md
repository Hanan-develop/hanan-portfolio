# Abdul Hanan — Portfolio v2

Clean, light and minimal portfolio. Plain HTML, CSS and JavaScript (no jQuery needed), hosted on GitHub Pages.

## Files
- `index.html` — all page content (also the fallback when the Google Sheet can't be reached)
- `CSS/style.css` — design (light + dark theme)
- `JS/main.js` — menu, theme, filters, counters, command palette (Ctrl K), shortcuts (?), Konami easter egg, WhatsApp popup, contact form
- `JS/portfolio.js` — loads content from the Google Sheet admin
- `JS/tracker.js` — visitor tracking (unchanged)

## Google Sheet
- Settings, Skills, Services, Achievements, What's New and Testimonials from the Sheet replace the HTML content.
- Projects are merged by title: Sheet values win, projects only in the HTML stay.
- Section visibility (`section_*` = on/off) works as before.
