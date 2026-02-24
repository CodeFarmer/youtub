const checkbox = document.getElementById("hide-shorts");

browser.storage.sync.get({ hideShorts: true }).then(({ hideShorts }) => {
  checkbox.checked = hideShorts;
});

checkbox.addEventListener("change", () => {
  browser.storage.sync.set({ hideShorts: checkbox.checked });
});
