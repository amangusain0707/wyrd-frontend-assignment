
const $ = id => document.getElementById(id);

const STATUS = [
  "blocked",
  "in_progress",
  "client_review",
  "todo",
  "done"
];

const LABEL = {
  overdue: "Overdue",
  blocked: "Blocked",
  in_progress: "In progress",
  client_review: "Client review",
  todo: "To do",
  done: "Done"
};

const GROUPS = [
  {
    name: "Pre-production",
    types: ["Shoot Prep", "Script", "Storyboard", "Thumbnail"]
  },
  {
    name: "Production",
    types: ["Offline Cut", "Online Cut", "Sound Mix"]
  },
  {
    name: "Post-production",
    types: ["Colour Grade", "Edit Feedback"]
  },
  {
    name: "Delivery",
    types: ["Final Delivery"]
  },
  {
    name: "Content",
    types: ["Caption Copy"]
  }
];

const PAGE_SIZE = 10;

const state = {
  today: "",
  source: [],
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

const safe = value =>
  String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);

// Overdue is a deadline condition, not a workflow status.
const isOverdue = item =>
  item.status !== "done" &&
  Boolean(item.due) &&
  item.due < state.today;

const ownerName = initials =>
  state.people.find(person => person.initials === initials)?.name || initials;

const dateLabel = iso => {
  if (!iso) return "—";

  const date = new Date(`${iso}T00:00:00`);

  if (Number.isNaN(date.getTime())) return iso;

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short"
  }).format(date);
};

function populateFilters() {
  $("client-links").innerHTML = state.clients.map((client, index) => `
    <button
      class="client-link"
      data-client="${safe(client.name)}"
      type="button"
    >
      <i class="client-dot dot-${index}"></i>
      ${safe(client.name)}
    </button>
  `).join("");

  $("client-filter").innerHTML = `
    <option value="all">All clients</option>
    ${state.clients.map(client => `
      <option value="${safe(client.name)}">
        ${safe(client.name)}
      </option>
    `).join("")}
  `;

  const owners = [
    ...new Set(state.source.flatMap(item => item.owners || []))
  ].sort();

  $("owner-filter").innerHTML = `
    <option value="all">All owners</option>
    ${owners.map(initials => `
      <option value="${safe(initials)}">
        ${safe(initials)} · ${safe(ownerName(initials))}
      </option>
    `).join("")}
  `;

  const availableTypes = new Set(
    state.source.map(item => item.type)
  );

  $("type-filter").innerHTML = `
    <option value="all">All types</option>
    ${GROUPS.map(group => {
      const types = group.types.filter(type =>
        availableTypes.has(type)
      );

      return types.length
        ? `
          <optgroup label="${group.name}">
            ${types.map(type => `
              <option value="${safe(type)}">
                ${safe(type)}
              </option>
            `).join("")}
          </optgroup>
        `
        : "";
    }).join("")}
  `;
}

// Count actual workflow statuses independently.
function counts() {
  const result = Object.fromEntries(
    STATUS.map(status => [status, 0])
  );

  let overdueCount = 0;

  state.items.forEach(item => {
    if (Object.hasOwn(result, item.status)) {
      result[item.status]++;
    }

    if (isOverdue(item)) {
      overdueCount++;
    }
  });

  result.overdue = overdueCount;

  return result;
}

function filtered() {
  const query = state.search.trim().toLowerCase();

  return state.items.filter(item => {
    const searchableText = [
      item.id,
      item.title,
      item.client,
      item.brand,
      item.type,
      item.status,
      item.priority,
      ...(item.owners || [])
    ].join(" ").toLowerCase();

    const matchesStatus =
      state.status === "all" ||
      (
        state.status === "overdue"
          ? isOverdue(item)
          : item.status === state.status
      );

    return (
      matchesStatus &&
      (state.client === "all" || item.client === state.client) &&
      (state.type === "all" || item.type === state.type) &&
      (
        state.priority === "all" ||
        item.priority.toLowerCase() === state.priority
      ) &&
      (
        state.owner === "all" ||
        (item.owners || []).includes(state.owner)
      ) &&
      (!query || searchableText.includes(query))
    );
  });
}

function renderOverview() {
  const c = counts();
  const total = state.items.length || 1;

  // Update all six legend and tab counts.
  [...STATUS, "overdue"].forEach(status => {
    $(`count-${status}`).textContent = c[status];
    $(`tab-${status}`).textContent = c[status];
  });

  $("tab-all").textContent = state.items.length;

  // Only the five actual workflow statuses contribute to the bar.
  const segmentClasses = {
    blocked: "blocked",
    in_progress: "progress",
    client_review: "review",
    todo: "todo",
    done: "done"
  };

  STATUS.forEach(status => {
    const segment = document.querySelector(
      `.seg.${segmentClasses[status]}`
    );

    if (!segment) return;

    segment.style.width = `${c[status] / total * 100}%`;
    segment.hidden = c[status] === 0;
    segment.title = `${LABEL[status]}: ${c[status]}`;
  });

  $("status-bar").setAttribute(
    "aria-label",
    STATUS.map(status =>
      `${LABEL[status]} ${c[status]}`
    ).join(", ")
  );
}

function ownerChips(item) {
  return (item.owners || []).map(initials => `
    <span
      class="owner"
      title="${safe(ownerName(initials))}"
    >
      ${safe(initials)}
    </span>
  `).join("");
}

function row(item) {
  const overdue = isOverdue(item);

  return `
    <tr class="
      ${item.status === "done" ? "is-done" : ""}
      ${overdue ? "is-overdue" : ""}
    ">
      <td class="id">${safe(item.id)}</td>

      <td class="title">${safe(item.title)}</td>

      <td>${safe(item.client)}</td>

      <td>${safe(item.brand)}</td>

      <td>${safe(item.type)}</td>

      <td>
        <span class="pill ${safe(item.status)}">
          ${LABEL[item.status] || safe(item.status)}
        </span>

        ${overdue
          ? '<span class="overdue-note">Overdue</span>'
          : ""}
      </td>

      <td>
        <span class="priority ${safe(item.priority.toLowerCase())}">
          ${safe(item.priority)}
        </span>
      </td>

      <td>
        <span class="owners">
          ${ownerChips(item)}
        </span>
      </td>

      <td class="due ${overdue ? "late" : ""}">
        ${dateLabel(item.due)}
      </td>
    </tr>
  `;
}

function mobileCard(item) {
  const overdue = isOverdue(item);

  return `
    <article class="work-card ${overdue ? "is-overdue" : ""}">

      <div class="card-top">
        <span class="id">${safe(item.id)}</span>

        <span class="due ${overdue ? "late" : ""}">
          ${dateLabel(item.due)}
        </span>
      </div>

      <h3>${safe(item.title)}</h3>

      <p>
        ${safe(item.client)}
        <i>·</i>
        ${safe(item.type)}
      </p>

      <div class="card-bottom">

        <span class="pill ${safe(item.status)}">
          ${LABEL[item.status] || safe(item.status)}
        </span>

        ${overdue
          ? '<span class="overdue-note">Overdue</span>'
          : ""}

        <span class="priority ${safe(item.priority.toLowerCase())}">
          ${safe(item.priority)}
        </span>

        <span class="owners">
          ${ownerChips(item)}
        </span>

      </div>
    </article>
  `;
}

function renderPagination(pages) {
  const container = $("pagination");

  if (pages <= 1) {
    container.innerHTML = "";
    return;
  }

  const current = state.page;

  let html = `
    <button
      type="button"
      class="page-arrow"
      data-page="${current - 1}"
      aria-label="Previous page"
      title="Previous page"
      ${current === 1 ? "disabled" : ""}
    >←</button>
  `;

  const pageNumbers = [];

  if (pages <= 7) {
    for (let number = 1; number <= pages; number++) {
      pageNumbers.push(number);
    }
  } else {
    pageNumbers.push(1);

    const start = Math.max(2, current - 1);
    const end = Math.min(pages - 1, current + 1);

    if (start > 2) pageNumbers.push("…");

    for (let number = start; number <= end; number++) {
      pageNumbers.push(number);
    }

    if (end < pages - 1) pageNumbers.push("…");

    pageNumbers.push(pages);
  }

  pageNumbers.forEach(number => {
    if (number === "…") {
      html += `<span aria-hidden="true">…</span>`;
      return;
    }

    html += `
      <button
        type="button"
        data-page="${number}"
        class="${number === current ? "current" : ""}"
        ${number === current ? 'aria-current="page"' : ""}
        aria-label="Page ${number}"
      >${number}</button>
    `;
  });

  html += `
    <button
      type="button"
      class="page-arrow"
      data-page="${current + 1}"
      aria-label="Next page"
      title="Next page"
      ${current === pages ? "disabled" : ""}
    >→</button>
  `;

  container.innerHTML = html;
}

function renderList() {
  const list = filtered();

  const pages = Math.max(
    1,
    Math.ceil(list.length / PAGE_SIZE)
  );

  state.page = Math.max(
    1,
    Math.min(state.page, pages)
  );

  const start = (state.page - 1) * PAGE_SIZE;

  const visible = list.slice(
    start,
    start + PAGE_SIZE
  );

  $("rows").innerHTML = visible.map(row).join("");

  $("mobile-list").innerHTML =
    visible.map(mobileCard).join("");

  const empty = list.length === 0;

  $("empty").hidden = !empty;
  $("table-wrap").hidden = empty;
  $("mobile-list").hidden = empty;

  $("results").textContent = empty
    ? "Showing 0 items"
    : `Showing ${start + 1}–${Math.min(
        start + PAGE_SIZE,
        list.length
      )} of ${list.length} items`;

  renderPagination(pages);

  document.querySelectorAll(".tabs button").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.status === state.status
    );
  });

  document.querySelectorAll("#legend button").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.status === state.status
    );
  });

  document.querySelectorAll(".client-link").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.client === state.client
    );
  });
}

function render() {
  renderOverview();
  renderList();

  $("subtitle").textContent =
    `${state.items.length} items across ${state.clients.length} clients`;

  $("side-total").textContent = state.items.length;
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

  [
    "client-filter",
    "type-filter",
    "priority-filter",
    "owner-filter"
  ].forEach(id => {
    $(id).value = "all";
  });

  render();
}

function setTheme(theme) {
  state.theme = theme;

  document.documentElement.dataset.theme = theme;

  $("theme-toggle").setAttribute(
    "aria-pressed",
    String(theme === "dark")
  );

  $("theme-toggle").setAttribute(
    "aria-label",
    theme === "dark"
      ? "Switch to light theme"
      : "Switch to dark theme"
  );

  $("theme-toggle").title =
    theme === "dark"
      ? "Switch to light theme"
      : "Switch to dark theme";

  const themeColor = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (themeColor) {
    themeColor.content =
      theme === "dark" ? "#20201e" : "#f4efe5";
  }

  try {
    localStorage.setItem("wyrd-theme", theme);
  } catch (_) {}
}

function previewItems(items) {
  const mode = new URLSearchParams(
    location.search
  ).get("state");

  if (mode === "empty") return [];

  if (mode === "overloaded") {
    return Array.from(
      { length: 5 },
      (_, index) => items.map(item => ({
        ...item,
        id: `${item.id}-${index + 1}`
      }))
    ).flat();
  }

  return items;
}

function events() {
  $("tabs").addEventListener("click", event => {
    const button = event.target.closest("[data-status]");

    if (!button) return;

    state.status = button.dataset.status;
    state.page = 1;

    renderList();
  });

  $("legend").addEventListener("click", event => {
    const button = event.target.closest("[data-status]");

    if (!button) return;

    state.status =
      state.status === button.dataset.status
        ? "all"
        : button.dataset.status;

    state.page = 1;

    renderList();
  });

  $("client-links").addEventListener("click", event => {
    const button = event.target.closest("[data-client]");

    if (!button) return;

    state.client =
      state.client === button.dataset.client
        ? "all"
        : button.dataset.client;

    $("client-filter").value = state.client;

    state.page = 1;

    renderList();
  });

  [
    ["client-filter", "client"],
    ["type-filter", "type"],
    ["priority-filter", "priority"],
    ["owner-filter", "owner"]
  ].forEach(([id, key]) => {
    $(id).addEventListener("change", event => {
      state[key] = key === "priority"
        ? event.target.value.toLowerCase()
        : event.target.value;

      state.page = 1;

      renderList();
    });
  });

  $("search").addEventListener("input", event => {
    state.search = event.target.value;
    state.page = 1;

    renderList();
  });

  $("clear").addEventListener("click", clearFilters);
  $("empty-clear").addEventListener("click", clearFilters);
  $("all-work").addEventListener("click", clearFilters);

  $("pagination").addEventListener("click", event => {
    const button = event.target.closest("[data-page]");

    if (!button || button.disabled) return;

    const nextPage = Number(button.dataset.page);

    const pages = Math.max(
      1,
      Math.ceil(filtered().length / PAGE_SIZE)
    );

    if (
      !Number.isInteger(nextPage) ||
      nextPage < 1 ||
      nextPage > pages
    ) return;

    state.page = nextPage;

    renderList();

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });

  $("theme-toggle").addEventListener("click", () => {
    setTheme(
      state.theme === "dark" ? "light" : "dark"
    );
  });

  function closeMenu() {
    $("sidebar").classList.remove("open");
    $("scrim").classList.remove("show");

    $("mobile-menu").setAttribute(
      "aria-expanded",
      "false"
    );
  }

  $("mobile-menu").addEventListener("click", () => {
    const open = !$("sidebar").classList.contains("open");

    $("sidebar").classList.toggle("open", open);
    $("scrim").classList.toggle("show", open);

    $("mobile-menu").setAttribute(
      "aria-expanded",
      String(open)
    );
  });

  $("scrim").addEventListener("click", closeMenu);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });
}

async function init() {
  try {
    const [workResponse, peopleResponse] = await Promise.all([
      fetch("data/work-items.json"),
      fetch("data/people-and-clients.json")
    ]);

    if (!workResponse.ok || !peopleResponse.ok) {
      throw new Error(
        "Could not load the assignment JSON. Start a local server from the project folder."
      );
    }

    const work = await workResponse.json();
    const directory = await peopleResponse.json();

    if (!Array.isArray(work.items)) {
      throw new Error("The work-items dataset is missing its items array.");
    }

    state.today = work.today;
    state.source = work.items;
    state.items = previewItems(work.items);
    state.people = directory.people || [];
    state.clients = directory.clients || [];

    populateFilters();

    let savedTheme = "light";

    try {
      savedTheme =
        localStorage.getItem("wyrd-theme") || "light";
    } catch (_) {}

    setTheme(
      savedTheme === "dark" ? "dark" : "light"
    );

    const mode = new URLSearchParams(
      location.search
    ).get("state");

    if (mode === "empty") {
      $("data-note").textContent = "Preview: empty state";
      $("data-note").hidden = false;
    }

    if (mode === "overloaded") {
      $("data-note").textContent =
        "Preview: 5× dataset · 250 items";
      $("data-note").hidden = false;
    }

    events();
    render();

  } catch (error) {
    $("subtitle").textContent =
      "The dataset could not be loaded.";

    $("empty").hidden = false;

    $("empty").innerHTML = `
      <span>!</span>
      <h2>Unable to load the dataset</h2>
      <p>
        ${safe(error.message)}
        Open this project through http://localhost:8000 rather than file://.
      </p>
    `;

    console.error(error);
  }
}

init();
