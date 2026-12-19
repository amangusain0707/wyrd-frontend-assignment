
const $ = id => document.getElementById(id);
const $$ = selector => document.querySelectorAll(selector);

const STATUS = ["blocked", "in_progress", "client_review", "todo", "done"];
const LABEL = {
  overdue: "Overdue",
  blocked: "Blocked",
  in_progress: "In progress",
  client_review: "Client review",
  todo: "To do",
  done: "Done"
};
const SEGMENTS = {
  blocked: "blocked",
  in_progress: "progress",
  client_review: "review",
  todo: "todo",
  done: "done"
};
const GROUPS = [
  ["Pre-production", ["Shoot Prep", "Script", "Storyboard", "Thumbnail"]],
  ["Production", ["Offline Cut", "Online Cut", "Sound Mix"]],
  ["Post-production", ["Colour Grade", "Edit Feedback"]],
  ["Delivery", ["Final Delivery"]],
  ["Content", ["Caption Copy"]]
];

const PAGE_SIZE = 10;

const state = {
  today: "",
  items: [],
  people: [],
  clients: [],
  status: "all",
  client: "all",
  type: "all",
  priority: "all",
  owner: "all",
  search: "",
  page: 1,
  theme: "light"
};

const escapeHTML = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const ownerName = initials =>
  state.people.find(person => person.initials === initials)?.name || initials;

const isOverdue = item =>
  item.status !== "done" && item.due && item.due < state.today;

const dateLabel = iso => {
  if (!iso) return "—";
  const date = new Date(`${iso}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? iso
    : new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "short"
      }).format(date);
};

// Filters

function populateFilters() {
  $("client-links").innerHTML = state.clients.map((client, index) => `
    <button class="client-link" data-client="${escapeHTML(client.name)}" type="button">
      <i class="client-dot dot-${index}"></i>
      ${escapeHTML(client.name)}
    </button>
  `).join("");

  $("client-filter").innerHTML = `
    <option value="all">All clients</option>
    ${state.clients.map(client => `
      <option value="${escapeHTML(client.name)}">${escapeHTML(client.name)}</option>
    `).join("")}
  `;

  const owners = [...new Set(
    state.items.flatMap(item => item.owners || [])
  )].sort();

  $("owner-filter").innerHTML = `
    <option value="all">All owners</option>
    ${owners.map(initials => `
      <option value="${escapeHTML(initials)}">
        ${escapeHTML(initials)} · ${escapeHTML(ownerName(initials))}
      </option>
    `).join("")}
  `;

  const availableTypes = new Set(state.items.map(item => item.type));

  $("type-filter").innerHTML = `
    <option value="all">All types</option>
    ${GROUPS.map(([group, types]) => {
      const options = types.filter(type => availableTypes.has(type));

      return options.length ? `
        <optgroup label="${group}">
          ${options.map(type => `
            <option value="${escapeHTML(type)}">${escapeHTML(type)}</option>
          `).join("")}
        </optgroup>
      ` : "";
    }).join("")}
  `;
}

function getCounts() {
  const counts = Object.fromEntries(STATUS.map(status => [status, 0]));
  counts.overdue = 0;

  state.items.forEach(item => {
    if (STATUS.includes(item.status)) counts[item.status]++;
    if (isOverdue(item)) counts.overdue++;
  });

  return counts;
}

function matchesSearch(item, query) {
  if (!query) return true;

  const fields = [
    item.id, item.title, item.client, item.brand,
    item.type, LABEL[item.status] || item.status,
    item.priority, item.due,
    ...(item.owners || []).flatMap(initials => [
      initials, ownerName(initials)
    ])
  ];

  return fields.join(" ").toLowerCase()
    .replaceAll("_", " ")
    .includes(query);
}

function getFilteredItems() {
  const query = state.search.trim().toLowerCase();

  return state.items.filter(item => {
    const statusMatch = state.status === "all" ||
      (state.status === "overdue"
        ? isOverdue(item)
        : item.status === state.status);

    return statusMatch &&
      (state.client === "all" || item.client === state.client) &&
      (state.type === "all" || item.type === state.type) &&
      (state.priority === "all" ||
        item.priority?.toLowerCase() === state.priority) &&
      (state.owner === "all" ||
        (item.owners || []).includes(state.owner)) &&
      matchesSearch(item, query);
  });
}

// Overview

function renderOverview() {
  const counts = getCounts();
  const total = state.items.length || 1;

  [...STATUS, "overdue"].forEach(status => {
    $(`count-${status}`).textContent = counts[status];
  });

  $("tab-all").textContent = state.items.length;

  STATUS.forEach(status => {
    const segment = document.querySelector(`.seg.${SEGMENTS[status]}`);
    if (!segment) return;

    segment.style.width = `${counts[status] / total * 100}%`;
    segment.hidden = counts[status] === 0;
    segment.title = `${LABEL[status]}: ${counts[status]}`;
  });

  $("status-bar").setAttribute(
    "aria-label",
    STATUS.map(status => `${LABEL[status]}: ${counts[status]}`).join(", ")
  );
}

// Work items

function ownerChips(item) {
  return (item.owners || []).map(initials => `
    <span class="owner" title="${escapeHTML(ownerName(initials))}">
      ${escapeHTML(initials)}
    </span>
  `).join("");
}

function statusPill(item) {
  return `<span class="pill ${escapeHTML(item.status)}">
    ${escapeHTML(LABEL[item.status] || item.status)}
  </span>`;
}

function overdueLabel(item) {
  return isOverdue(item) ? '<span class="overdue-note">Overdue</span>' : "";
}

function renderRow(item) {
  const overdue = isOverdue(item);

  return `
    <tr class="${item.status === "done" ? "is-done" : ""} ${overdue ? "is-overdue" : ""}">
      <td class="id">${escapeHTML(item.id)}</td>
      <td class="title">${escapeHTML(item.title)}</td>
      <td>${escapeHTML(item.client)}</td>
      <td>${escapeHTML(item.brand)}</td>
      <td>${escapeHTML(item.type)}</td>
      <td>${statusPill(item)}${overdueLabel(item)}</td>
      <td><span class="priority ${escapeHTML(item.priority?.toLowerCase())}">
        ${escapeHTML(item.priority)}
      </span></td>
      <td><span class="owners">${ownerChips(item)}</span></td>
      <td class="due ${overdue ? "late" : ""}">${dateLabel(item.due)}</td>
    </tr>
  `;
}

function renderCard(item) {
  const overdue = isOverdue(item);

  return `
    <article class="work-card ${overdue ? "is-overdue" : ""}">
      <div class="card-top">
        <span class="id">${escapeHTML(item.id)}</span>
        <span class="due ${overdue ? "late" : ""}">${dateLabel(item.due)}</span>
      </div>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.client)} <i>·</i> ${escapeHTML(item.type)}</p>
      <div class="card-bottom">
        ${statusPill(item)}
        ${overdueLabel(item)}
        <span class="priority ${escapeHTML(item.priority?.toLowerCase())}">
          ${escapeHTML(item.priority)}
        </span>
        <span class="owners">${ownerChips(item)}</span>
      </div>
    </article>
  `;
}

// Pagination

function renderPagination(totalPages) {
  const container = $("pagination");

  if (totalPages <= 1) {
    container.innerHTML = "";
    return;
  }

  const current = state.page;
  const pages = [];

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);

    const start = Math.max(2, current - 1);
    const end = Math.min(totalPages - 1, current + 1);

    if (start > 2) pages.push("…");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push("…");

    pages.push(totalPages);
  }

  const arrow = (page, label, symbol, disabled) => `
    <button type="button" class="page-arrow" data-page="${page}"
      aria-label="${label}" ${disabled ? "disabled" : ""}>${symbol}</button>
  `;

  container.innerHTML =
    arrow(current - 1, "Previous page", "←", current === 1) +
    pages.map(page => page === "…"
      ? '<span aria-hidden="true">…</span>'
      : `<button type="button" data-page="${page}"
          class="${page === current ? "current" : ""}"
          ${page === current ? 'aria-current="page"' : ""}
          aria-label="Page ${page}">${page}</button>`
    ).join("") +
    arrow(current + 1, "Next page", "→", current === totalPages);
}

// Rendering

function renderSelection() {
  const allSelected = state.status === "all";

  $("status-all").classList.toggle("active", allSelected);
  $("status-all").setAttribute("aria-pressed", String(allSelected));
  $("all-work").classList.toggle("active", state.client === "all");
  $$("#legend button").forEach(button => {
    const selected = button.dataset.status === state.status;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  $$(".client-link").forEach(button => {
    button.classList.toggle("selected", button.dataset.client === state.client);
  });
}

function renderList() {
  const items = getFilteredItems();
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));

  state.page = Math.min(Math.max(state.page, 1), totalPages);

  const start = (state.page - 1) * PAGE_SIZE;
  const visible = items.slice(start, start + PAGE_SIZE);
  const empty = items.length === 0;

  $("rows").innerHTML = visible.map(renderRow).join("");
  $("mobile-list").innerHTML = visible.map(renderCard).join("");

  $("empty").hidden = !empty;
  $("table-wrap").hidden = empty;
  $("mobile-list").hidden = empty;

  $("results").textContent = empty
    ? "Showing 0 items"
    : `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, items.length)} of ${items.length} items`;

  renderPagination(totalPages);
  renderSelection();
}

function render() {
  renderOverview();
  renderList();

  $("subtitle").textContent =
    `${state.items.length} items across ${state.clients.length} clients`;
  $("side-total").textContent = state.items.length;
}

function updateFilters() {
  state.page = 1;
  renderList();
}

function clearFilters() {
  Object.assign(state, {
    status: "all",
    client: "all",
    type: "all",
    priority: "all",
    owner: "all",
    search: "",
    page: 1
  });

  $("search").value = "";

  ["client", "type", "priority", "owner"].forEach(key => {
    $(`${key}-filter`).value = "all";
  });

  renderList();
}

// Theme

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;

  const dark = theme === "dark";
  const toggle = $("theme-toggle");

  toggle.setAttribute("aria-pressed", String(dark));
  toggle.setAttribute("aria-label", `Switch to ${dark ? "light" : "dark"} theme`);
  toggle.title = `Switch to ${dark ? "light" : "dark"} theme`;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#20201e" : "#f4efe5";

  try {
    localStorage.setItem("wyrd-theme", theme);
  } catch (_) {}
}

// Preview states

function getPreviewItems(items) {
  const mode = new URLSearchParams(location.search).get("state");

  if (mode === "empty") return [];

  if (mode === "overloaded") {
    return Array.from({ length: 5 }, (_, index) =>
      items.map(item => ({ ...item, id: `${item.id}-${index + 1}` }))
    ).flat();
  }

  return items;
}

// Mobile menu

function closeMenu() {
  $("sidebar").classList.remove("open");
  $("scrim").classList.remove("show");
  $("mobile-menu").setAttribute("aria-expanded", "false");
}

function toggleMenu() {
  const open = !$("sidebar").classList.contains("open");

  $("sidebar").classList.toggle("open", open);
  $("scrim").classList.toggle("show", open);
  $("mobile-menu").setAttribute("aria-expanded", String(open));
}

// Events

function bindEvents() {
  $("all-work").addEventListener("click", () => {
    clearFilters();
    closeMenu();
  });

  $("legend").addEventListener("click", event => {
    const button = event.target.closest("[data-status]");
    if (!button) return;

    state.status = state.status === button.dataset.status
      ? "all"
      : button.dataset.status;

    updateFilters();
  });

  $("client-links").addEventListener("click", event => {
    const button = event.target.closest("[data-client]");
    if (!button) return;

    state.client = state.client === button.dataset.client
      ? "all"
      : button.dataset.client;

    $("client-filter").value = state.client;
    updateFilters();
    closeMenu();
  });

  ["client", "type", "priority", "owner"].forEach(key => {
    $(`${key}-filter`).addEventListener("change", event => {
      state[key] = key === "priority"
        ? event.target.value.toLowerCase()
        : event.target.value;

      updateFilters();
    });
  });

  $("search").addEventListener("input", event => {
    state.search = event.target.value;
    updateFilters();
  });

  $("clear").addEventListener("click", clearFilters);
  $("empty-clear").addEventListener("click", clearFilters);

  $("pagination").addEventListener("click", event => {
    const button = event.target.closest("[data-page]");
    if (!button || button.disabled) return;

    const page = Number(button.dataset.page);
    const pages = Math.max(1, Math.ceil(getFilteredItems().length / PAGE_SIZE));

    if (!Number.isInteger(page) || page < 1 || page > pages) return;

    state.page = page;
    renderList();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("theme-toggle").addEventListener("click", () => {
    setTheme(state.theme === "dark" ? "light" : "dark");
  });

  $("mobile-menu").addEventListener("click", toggleMenu);
  $("scrim").addEventListener("click", closeMenu);

  $("sidebar").addEventListener("click", event => {
    if (event.target.closest(".client-link")) closeMenu();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });
}

// Initialise

async function init() {
  try {
    const responses = await Promise.all([
      fetch("data/work-items.json"),
      fetch("data/people-and-clients.json")
    ]);

    if (responses.some(response => !response.ok)) {
      throw new Error("Could not load the JSON files. Start the project using a local server.");
    }

    const [work, directory] = await Promise.all(
      responses.map(response => response.json())
    );

    if (!Array.isArray(work.items)) {
      throw new Error("The work-items dataset is missing its items array.");
    }

    state.today = work.today;
    state.items = getPreviewItems(work.items);
    state.people = directory.people || [];
    state.clients = directory.clients || [];

    populateFilters();

    let theme = "light";
    try {
      theme = localStorage.getItem("wyrd-theme") || "light";
    } catch (_) {}

    setTheme(theme === "dark" ? "dark" : "light");

    const mode = new URLSearchParams(location.search).get("state");

    if (mode === "empty" || mode === "overloaded") {
      $("data-note").textContent = mode === "empty"
        ? "Preview: empty state"
        : "Preview: 5× dataset · 250 items";

      $("data-note").hidden = false;
    }

    bindEvents();
    render();

  } catch (error) {
    $("subtitle").textContent = "The dataset could not be loaded.";
    $("empty").hidden = false;
    $("empty").innerHTML = `
      <span aria-hidden="true">!</span>
      <h2>Unable to load the dataset</h2>
      <p>${escapeHTML(error.message)} Open this project through http://localhost:8000 rather than file://.</p>
    `;
    console.error(error);
  }
}

init();
