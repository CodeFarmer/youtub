const STYLE_ID = "youtub-styles";
const HIDDEN_ATTR = "data-youtub-hidden";
const WATCHING_ATTR = "data-youtub-watching";

const SHORTS_CSS = `
  /* Shorts items in search results and feeds */
  ytd-reel-item-renderer { display: none !important; }
  ytd-rich-item-renderer:has(ytd-reel-item-renderer) { display: none !important; }

  /* Shorts entry in left sidebar nav */
  ytd-guide-entry-renderer a[title="Shorts"],
  ytd-guide-entry-renderer a[href="/shorts"] { display: none !important; }

  /* Shorts chip/tab in search filter bar */
  yt-chip-cloud-chip-renderer[chip-style="STYLE_SHORTS"] { display: none !important; }
`;

let currentHideShorts = true;

function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = SHORTS_CSS;
  (document.head || document.documentElement).appendChild(style);
}

function removeStyles() {
  const style = document.getElementById(STYLE_ID);
  if (style) style.remove();
}

function isShortsShelf(el) {
  const titleEl = el.querySelector("#title-text");
  return titleEl && titleEl.textContent.trim() === "Shorts";
}

function hideShelf(el) {
  el.removeAttribute(WATCHING_ATTR);
  el.setAttribute(HIDDEN_ATTR, "");
  el.style.setProperty("display", "none", "important");
}

function showShelf(el) {
  el.removeAttribute(HIDDEN_ATTR);
  el.style.removeProperty("display");
}

// Watch a shelf until its title is populated, then hide if it's Shorts.
function watchShelf(el) {
  if (el.hasAttribute(HIDDEN_ATTR) || el.hasAttribute(WATCHING_ATTR)) return;

  if (isShortsShelf(el)) {
    hideShelf(el);
    return;
  }

  el.setAttribute(WATCHING_ATTR, "");
  const w = new MutationObserver(() => {
    if (isShortsShelf(el)) {
      w.disconnect();
      hideShelf(el);
    }
  });
  w.observe(el, { childList: true, subtree: true, characterData: true });
}

function applyShelfHiding() {
  document.querySelectorAll("ytd-rich-shelf-renderer").forEach(watchShelf);
}

function removeShelfHiding() {
  document.querySelectorAll(`ytd-rich-shelf-renderer[${HIDDEN_ATTR}]`).forEach(showShelf);
  document.querySelectorAll(`ytd-rich-shelf-renderer[${WATCHING_ATTR}]`).forEach(el => {
    el.removeAttribute(WATCHING_ATTR);
  });
}

let observer = null;

function startObserver() {
  if (observer) return;
  observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.tagName === "YTD-RICH-SHELF-RENDERER") {
          watchShelf(node);
        }
        node.querySelectorAll("ytd-rich-shelf-renderer").forEach(watchShelf);
      }
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

function stopObserver() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
}

document.addEventListener("yt-navigate-finish", () => {
  if (currentHideShorts) applyShelfHiding();
});

document.addEventListener("yt-page-data-updated", () => {
  if (currentHideShorts) applyShelfHiding();
});

function applySettings(settings) {
  currentHideShorts = settings.hideShorts !== false;
  if (currentHideShorts) {
    injectStyles();
    applyShelfHiding();
    startObserver();
  } else {
    removeStyles();
    removeShelfHiding();
    stopObserver();
  }
}

browser.storage.sync.get({ hideShorts: true }).then(applySettings);

browser.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync") return;
  if ("hideShorts" in changes) {
    applySettings({ hideShorts: changes.hideShorts.newValue });
  }
});
