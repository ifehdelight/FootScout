# FootScout

A mobile-first soccer player discovery app built with vanilla HTML, CSS, and JavaScript.

## Features

- Live player search through TheSportsDB
- Popular player discovery
- Soccer-only result filtering
- Player detail profiles
- Favorites persisted with `localStorage`
- Loading, empty, and error states
- Responsive mobile and desktop layout
- Keyboard and screen-reader friendly controls

## Run locally

Serve the repository from a local static server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Tech stack

- HTML5
- Modern CSS
- Vanilla JavaScript
- [TheSportsDB API](https://www.thesportsdb.com/api.php)

## API limits

The public free tier is suitable for development but may have request limits. Basic player search fields and profile information are used only; advanced statistics require a paid API provider.
