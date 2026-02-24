# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Youtub is a Firefox browser extension that filters obnoxious YouTube content such as Shorts.

## Status

Working. Extension loads in Firefox via `about:debugging`. Shorts are hidden on the homepage shelf, sidebar nav, search results, and filter chips. Survives page reload and SPA navigation.

## File Structure

```
youtub/
├── manifest.json          # MV2 manifest — storage permission, content script, browser action
├── content.js             # CSS injection + JS-based shelf hiding with MutationObserver
├── popup/
│   ├── popup.html         # Toolbar popup — checkbox to toggle Shorts hiding
│   └── popup.js           # Reads/writes browser.storage.sync on open/change
└── icons/
    ├── icon-48.png        # Red rounded-rect with white Y + strikethrough
    └── icon-96.png
```

## Architecture

- **Settings**: `browser.storage.sync` — `{ hideShorts: true }` (default on)
- **Content script**: runs at `document_start`; injects CSS for sidebar/search/feed selectors; uses a MutationObserver + per-shelf watchers to hide the homepage Shorts shelf; listens to `yt-navigate-finish` and `yt-page-data-updated` for SPA navigation; listens to `storage.onChanged` for live toggle without page reload
- **Popup**: reads storage on open, writes on checkbox change

## CSS Selectors Targeted

- `ytd-reel-item-renderer` — Shorts items in feeds/search
- `ytd-rich-item-renderer:has(ytd-reel-item-renderer)` — wrapper items
- `ytd-guide-entry-renderer a[title="Shorts"]` / `a[href="/shorts"]` — sidebar nav entry
- `yt-chip-cloud-chip-renderer[chip-style="STYLE_SHORTS"]` — search filter chip

## Homepage Shorts Shelf (JS-based)

The homepage Shorts shelf (`ytd-rich-shelf-renderer`) has no distinguishing attribute — it is identified only by the text content of its `#title-text` child. CSS cannot select by text content, so `content.js` uses:

1. A `watchShelf()` function that attaches a per-element `MutationObserver` to each `ytd-rich-shelf-renderer`, waiting for `#title-text` to be populated before hiding it if the text is "Shorts". This handles the timing gap where elements are added before their content is rendered.
2. A global `MutationObserver` that calls `watchShelf()` on any newly added `ytd-rich-shelf-renderer`.
3. Listeners for `yt-navigate-finish` and `yt-page-data-updated` that re-scan on SPA navigation.

## Loading the Extension

```
about:debugging#/runtime/this-firefox → Load Temporary Add-on → select manifest.json
```

## Planned Features

- Block specific channels via right-click context menu
- Importable blocklist (possibly fetched from a remote URL)

## Workflow Preferences

- Do not add `Co-Authored-By` lines to git commit messages

## Key Decisions

- CSS hiding (`display: none`) rather than DOM removal — safer and more performant
- MV2 (not MV3) — Firefox has better MV2 support and `browser.*` API compatibility
- `run_at: document_start` — hides Shorts before they render
- Homepage shelf hidden via JS rather than CSS — YouTube's `ytd-rich-shelf-renderer` has no attribute distinguishing Shorts from other shelves; `ytd-reel-shelf-renderer` (the old CSS selector) is stale
