let allBookmarks = [];
let pendingDeleteId = null;

const grid = document.getElementById("bookmarks-grid");
const emptyState = document.getElementById("empty-state");
const countBadge = document.getElementById("count-badge");
const searchInput = document.getElementById("search");
const filterType = document.getElementById("filter-type");
const filterCuisine = document.getElementById("filter-cuisine");
const sortBy = document.getElementById("sort-by");
const confirmModal = document.getElementById("confirm-modal");
const confirmDeleteBtn = document.getElementById("confirm-delete");
const cancelDeleteBtn = document.getElementById("cancel-delete");

async function loadBookmarks() {
  const result = await browser.storage.local.get("recipeBookmarks");
  allBookmarks = result.recipeBookmarks || [];
  render();
}

function getFiltered() {
  const query = searchInput.value.toLowerCase().trim();
  const type = filterType.value.toLowerCase();
  const cuisine = filterCuisine.value.toLowerCase();
  const sort = sortBy.value;

  let list = allBookmarks.filter((b) => {
    const matchesSearch =
      !query ||
      b.name.toLowerCase().includes(query) ||
      (b.notes && b.notes.toLowerCase().includes(query)) ||
      (b.type && b.type.toLowerCase().includes(query)) ||
      (b.cuisine && b.cuisine.toLowerCase().includes(query));
    const matchesType = !type || (b.type && b.type.toLowerCase() === type);
    const matchesCuisine = !cuisine || (b.cuisine && b.cuisine.toLowerCase() === cuisine);
    return matchesSearch && matchesType && matchesCuisine;
  });

  list = [...list].sort((a, b) => {
    switch (sort) {
      case "oldest":
        return new Date(a.savedAt) - new Date(b.savedAt);
      case "name":
        return a.name.localeCompare(b.name);
      case "time-asc":
        return (a.time ?? Infinity) - (b.time ?? Infinity);
      case "time-desc":
        return (b.time ?? -1) - (a.time ?? -1);
      case "ingredients-asc":
        return (a.ingredientCount ?? Infinity) - (b.ingredientCount ?? Infinity);
      case "ingredients-desc":
        return (b.ingredientCount ?? -1) - (a.ingredientCount ?? -1);
      default: // newest
        return new Date(b.savedAt) - new Date(a.savedAt);
    }
  });

  return list;
}

function formatTime(hours) {
  if (!hours) return null;
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric", month: "short", day: "numeric"
  });
}

function createCard(bookmark) {
  const card = document.createElement("div");
  card.className = "recipe-card";

  const timeStr = formatTime(bookmark.time);
  const hasNotes = bookmark.notes && bookmark.notes.trim();

  card.innerHTML = `
    <div class="card-header">
      <div class="card-title">
        ${bookmark.url
          ? `<a href="${escapeHtml(bookmark.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(bookmark.name)}</a>`
          : escapeHtml(bookmark.name)
        }
      </div>
      <button class="delete-btn" data-id="${bookmark.id}" title="Delete bookmark">&#x2715;</button>
    </div>
    <div class="card-tags">
      ${bookmark.type ? `<span class="tag tag-type">${escapeHtml(bookmark.type)}</span>` : ""}
      ${bookmark.cuisine ? `<span class="tag tag-cuisine">${escapeHtml(bookmark.cuisine)}</span>` : ""}
    </div>
    <div class="card-meta">
      ${timeStr ? `<span class="meta-item"><span class="meta-icon">&#8987;</span>${timeStr}</span>` : ""}
      ${bookmark.ingredientCount ? `<span class="meta-item"><span class="meta-icon">&#127858;</span>${bookmark.ingredientCount} ingredients</span>` : ""}
    </div>
    ${hasNotes ? `<div class="card-notes">${escapeHtml(bookmark.notes)}</div>` : ""}
    <div class="card-date">Saved ${formatDate(bookmark.savedAt)}</div>
  `;

  card.querySelector(".delete-btn").addEventListener("click", () => {
    pendingDeleteId = bookmark.id;
    confirmModal.classList.remove("hidden");
  });

  return card;
}

function render() {
  const filtered = getFiltered();
  countBadge.textContent = `${allBookmarks.length} recipe${allBookmarks.length !== 1 ? "s" : ""}`;
  grid.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }
  emptyState.classList.add("hidden");

  filtered.forEach((b) => grid.appendChild(createCard(b)));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Filters / sorting
searchInput.addEventListener("input", render);
filterType.addEventListener("change", render);
filterCuisine.addEventListener("change", render);
sortBy.addEventListener("change", render);

// Delete confirmation
confirmDeleteBtn.addEventListener("click", async () => {
  if (!pendingDeleteId) return;
  allBookmarks = allBookmarks.filter((b) => b.id !== pendingDeleteId);
  await browser.storage.local.set({ recipeBookmarks: allBookmarks });
  pendingDeleteId = null;
  confirmModal.classList.add("hidden");
  render();
});

cancelDeleteBtn.addEventListener("click", () => {
  pendingDeleteId = null;
  confirmModal.classList.add("hidden");
});

// Listen for storage changes from other tabs
browser.storage.onChanged.addListener((changes) => {
  if (changes.recipeBookmarks) {
    allBookmarks = changes.recipeBookmarks.newValue || [];
    render();
  }
});

loadBookmarks();
