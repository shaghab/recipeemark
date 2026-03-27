document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("bookmark-form");
  const statusMsg = document.getElementById("status-msg");
  const pageTitleEl = document.getElementById("page-title");
  const pageUrlEl = document.getElementById("page-url");
  const recipeNameInput = document.getElementById("recipe-name");
  const viewBookmarksLink = document.getElementById("view-bookmarks");

  // Load current tab info
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    pageTitleEl.textContent = tab.title || "Untitled";
    pageUrlEl.textContent = tab.url || "";
    recipeNameInput.value = tab.title || "";
  }

  // Open bookmarks page
  viewBookmarksLink.addEventListener("click", (e) => {
    e.preventDefault();
    browser.tabs.create({ url: browser.runtime.getURL("bookmarks/bookmarks.html") });
    window.close();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const recipeType = getFieldValue("recipe-type", "recipe-type-custom");
    const cuisine = getFieldValue("cuisine", "cuisine-custom");

    const bookmark = {
      id: Date.now().toString(),
      name: recipeNameInput.value.trim(),
      url: tab ? tab.url : "",
      type: recipeType,
      time: parseFloat(document.getElementById("recipe-time").value) || null,
      ingredientCount: parseInt(document.getElementById("ingredient-count").value) || null,
      cuisine: cuisine,
      notes: document.getElementById("notes").value.trim(),
      savedAt: new Date().toISOString()
    };

    if (!bookmark.name) {
      showStatus("Please enter a recipe name.", "error");
      return;
    }

    try {
      const result = await browser.storage.local.get("recipeBookmarks");
      const bookmarks = result.recipeBookmarks || [];
      bookmarks.unshift(bookmark);
      await browser.storage.local.set({ recipeBookmarks: bookmarks });
      showStatus("Recipe bookmarked!", "success");
      setTimeout(() => window.close(), 1200);
    } catch (err) {
      showStatus("Failed to save. Please try again.", "error");
    }
  });

  function getFieldValue(selectId, customId) {
    const select = document.getElementById(selectId);
    const custom = document.getElementById(customId);
    const customVal = custom.value.trim();
    if (customVal) return customVal;
    return select.value || "";
  }

  function showStatus(msg, type) {
    statusMsg.textContent = msg;
    statusMsg.className = `status ${type}`;
  }
});
