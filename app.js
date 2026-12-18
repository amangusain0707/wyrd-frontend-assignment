const $ = id => document.getElementById(id);
const STATUS = ["overdue", "blocked", "in_progress", "client_review", "todo", "done"];
const LABEL = { overdue: "Overdue", blocked: "Blocked", in_progress: "In progress", client_review: "Client review", todo: "To do", done: "Done" };
const GROUPS = [
  { name: "Pre-production", types: ["Shoot Prep", "Script", "Storyboard", "Thumbnail"] },
  { name: "Production", types: ["Offline Cut", "Online Cut", "Sound Mix"] },
  { name: "Post-production", types: ["Colour Grade", "Edit Feedback"] },
  { name: "Delivery", types: ["Final Delivery"] },
  { name: "Content", types: ["Caption Copy"] }
];
const PAGE_SIZE = 10;
const state = { today: "", source: [], items: [], people: [], clients: [], status: "all", client: "all", type: "all", priority: "all", owner: "all", search: "", page: 1, theme: "light" };
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const overdue = item => item.status !== "done" && item.due < state.today;
const statusOf = item => overdue(item) ? "overdue" : item.status;
const ownerName = initials => state.people.find(person => person.initials === initials)?.name || initials;
const dateLabel = iso => new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(new Date(`${iso}T00:00:00`));

function populateFilters() {
  $("client-links").innerHTML = state.clients.map((c, i) => `<button class="client-link" data-client="${safe(c.name)}"><i class="client-dot dot-${i}"></i>${safe(c.name)}</button>`).join("");
  $("client-filter").innerHTML = `<option value="all">All clients</option>${state.clients.map(c => `<option value="${safe(c.name)}">${safe(c.name)}</option>`).join("")}`;
  const owners = [...new Set(state.source.flatMap(item => item.owners))].sort();
  $("owner-filter").innerHTML = `<option value="all">All owners</option>${owners.map(o => `<option value="${safe(o)}">${safe(o)} · ${safe(ownerName(o))}</option>`).join("")}`;
  const types = new Set(state.source.map(item => item.type));
  $("type-filter").innerHTML = `<option value="all">All types</option>${GROUPS.map(group => { const available = group.types.filter(type => types.has(type)); return available.length ? `<optgroup label="${group.name}">${available.map(type => `<option value="${safe(type)}">${safe(type)}</option>`).join("")}</optgroup>` : ""; }).join("")}`;
}
function counts() {
  const result = Object.fromEntries(STATUS.map(key => [key, 0]));
  state.items.forEach(item => result[statusOf(item)]++);
  return result;
}
function filtered() {
  const query = state.search.trim().toLowerCase();
  return state.items.filter(item => {
    const text = [item.id, item.title, item.client, item.brand, item.type, item.status, item.priority, ...item.owners].join(" ").toLowerCase();
    return (state.status === "all" || statusOf(item) === state.status) &&
      (state.client === "all" || item.client === state.client) &&
      (state.type === "all" || item.type === state.type) &&
      (state.priority === "all" || item.priority === state.priority) &&
      (state.owner === "all" || item.owners.includes(state.owner)) && (!query || text.includes(query));
  });
}
function renderOverview() {
  const c = counts(), total = state.items.length || 1;
  STATUS.forEach(key => {
    $(`count-${key}`).textContent = c[key];
    const segmentClass = { in_progress: "progress", client_review: "review" }[key] || key;
    const segment = document.querySelector(`.seg.${segmentClass}`);
    segment.style.width = `${c[key] / total * 100}%`;
    segment.hidden = c[key] === 0;
    segment.title = `${LABEL[key]}: ${c[key]}`;
    $(`tab-${key}`).textContent = c[key];
  });
  $("tab-all").textContent = state.items.length;
  $("status-bar").setAttribute("aria-label", STATUS.map(key => `${LABEL[key]} ${c[key]}`).join(", "));
}
function ownerChips(item) { return item.owners.map(o => `<span class="owner" title="${safe(ownerName(o))}">${safe(o)}</span>`).join(""); }
function row(item) {
  const s = statusOf(item);
  return `<tr class="${item.status === "done" ? "is-done" : ""} ${s === "overdue" ? "is-overdue" : ""}"><td class="id">${safe(item.id)}</td><td class="title">${safe(item.title)}</td><td>${safe(item.client)}</td><td>${safe(item.brand)}</td><td>${safe(item.type)}</td><td><span class="pill ${s}">${LABEL[s]}</span></td><td><span class="priority ${safe(item.priority)}">${safe(item.priority)}</span></td><td><span class="owners">${ownerChips(item)}</span></td><td class="due ${s === "overdue" ? "late" : ""}">${dateLabel(item.due)}</td></tr>`;
}
function mobileCard(item) {
  const s = statusOf(item);
  return `<article class="work-card ${s === "overdue" ? "is-overdue" : ""}"><div class="card-top"><span class="id">${safe(item.id)}</span><span class="due ${s === "overdue" ? "late" : ""}">${dateLabel(item.due)}</span></div><h3>${safe(item.title)}</h3><p>${safe(item.client)} <i>·</i> ${safe(item.type)}</p><div class="card-bottom"><span class="pill ${s}">${LABEL[s]}</span><span class="priority ${safe(item.priority)}">${safe(item.priority)}</span><span class="owners">${ownerChips(item)}</span></div></article>`;
}
function renderPagination(pages) {
  if (pages <= 1) { $("pagination").innerHTML = ""; return; }
  let html = `<button data-page="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}>‹</button>`;
  for (let n = 1; n <= pages; n++) {
    if (pages > 7 && n > 2 && n < pages - 1 && Math.abs(n - state.page) > 1) { if (n === 3 || n === pages - 2) html += `<span>…</span>`; continue; }
    html += `<button data-page="${n}" class="${n === state.page ? "current" : ""}">${n}</button>`;
  }
  html += `<button data-page="${state.page + 1}" ${state.page === pages ? "disabled" : ""}>›</button>`;
  $("pagination").innerHTML = html;
}
function renderList() {
  const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  state.page = Math.min(state.page, pages);
  const start = (state.page - 1) * PAGE_SIZE, visible = list.slice(start, start + PAGE_SIZE);
  $("rows").innerHTML = visible.map(row).join("");
  $("mobile-list").innerHTML = visible.map(mobileCard).join("");
  const isEmpty = list.length === 0;
  $("empty").hidden = !isEmpty; $("table-wrap").hidden = isEmpty; $("mobile-list").hidden = isEmpty;
  $("results").textContent = isEmpty ? "Showing 0 items" : `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, list.length)} of ${list.length} items`;
  renderPagination(pages);
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("active", b.dataset.status === state.status));
  document.querySelectorAll("#legend button").forEach(b => b.classList.toggle("selected", b.dataset.status === state.status));
  document.querySelectorAll(".client-link").forEach(b => b.classList.toggle("selected", b.dataset.client === state.client));
}
function render() {
  renderOverview(); renderList();
  $("subtitle").textContent = `${state.items.length} items across ${state.clients.length} clients`;
  $("side-total").textContent = state.items.length;
}
function clearFilters() {
  Object.assign(state, { status: "all", client: "all", type: "all", priority: "all", owner: "all", search: "", page: 1 });
  $("search").value = "";
  ["client-filter", "type-filter", "priority-filter", "owner-filter"].forEach(id => $(id).value = "all");
  render();
}
function setTheme(theme) {
  state.theme = theme; document.documentElement.dataset.theme = theme;
  $("theme-toggle").setAttribute("aria-pressed", String(theme === "dark"));
  $("theme-toggle").setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#20201e" : "#f4efe5";
  try { localStorage.setItem("wyrd-theme", theme); } catch (_) {}
}
function previewItems(items) {
  const mode = new URLSearchParams(location.search).get("state");
  if (mode === "empty") return [];
  if (mode === "overloaded") return Array.from({ length: 5 }, (_, i) => items.map(item => ({ ...item, id: `${item.id}-${i + 1}` }))).flat();
  return items;
}
function events() {
  $("tabs").addEventListener("click", e => { const b = e.target.closest("[data-status]"); if (!b) return; state.status = b.dataset.status; state.page = 1; renderList(); });
  $("legend").addEventListener("click", e => { const b = e.target.closest("[data-status]"); if (!b) return; state.status = state.status === b.dataset.status ? "all" : b.dataset.status; state.page = 1; renderList(); });
  $("client-links").addEventListener("click", e => { const b = e.target.closest("[data-client]"); if (!b) return; state.client = state.client === b.dataset.client ? "all" : b.dataset.client; $("client-filter").value = state.client; state.page = 1; renderList(); });
  [["client-filter", "client"], ["type-filter", "type"], ["priority-filter", "priority"], ["owner-filter", "owner"]].forEach(([id, key]) => $(id).addEventListener("change", e => { state[key] = key === "priority" ? e.target.value.toLowerCase() : e.target.value; state.page = 1; renderList(); }));
  $("search").addEventListener("input", e => { state.search = e.target.value; state.page = 1; renderList(); });
  $("clear").addEventListener("click", clearFilters); $("empty-clear").addEventListener("click", clearFilters); $("all-work").addEventListener("click", clearFilters);
  $("pagination").addEventListener("click", e => { const b = e.target.closest("[data-page]"); if (!b || b.disabled) return; state.page = Number(b.dataset.page); renderList(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $("theme-toggle").addEventListener("click", () => setTheme(state.theme === "dark" ? "light" : "dark"));
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("search").focus(); } if (e.key === "Escape") { $("about").close?.(); closeMenu(); } });
  $("help").addEventListener("click", () => $("about").showModal()); $("close-about").addEventListener("click", () => $("about").close());
  function closeMenu() { $("sidebar").classList.remove("open"); $("scrim").classList.remove("show"); $("mobile-menu").setAttribute("aria-expanded", "false"); }
  $("mobile-menu").addEventListener("click", () => { const open = !$("sidebar").classList.contains("open"); $("sidebar").classList.toggle("open", open); $("scrim").classList.toggle("show", open); $("mobile-menu").setAttribute("aria-expanded", String(open)); });
  $("scrim").addEventListener("click", closeMenu);
}
async function init() {
  try {
    const [workRes, peopleRes] = await Promise.all([fetch("data/work-items.json"), fetch("data/people-and-clients.json")]);
    if (!workRes.ok || !peopleRes.ok) throw new Error("Could not load the assignment JSON. Start a local server from the project folder.");
    const work = await workRes.json(), directory = await peopleRes.json();
    state.today = work.today; state.source = work.items; state.items = previewItems(work.items); state.people = directory.people; state.clients = directory.clients;
    populateFilters();
    let saved = "light"; try { saved = localStorage.getItem("wyrd-theme") || "light"; } catch (_) {}
    setTheme(saved === "dark" ? "dark" : "light");
    const mode = new URLSearchParams(location.search).get("state");
    if (mode === "empty") $("data-note").textContent = "Preview: empty state";
    if (mode === "overloaded") $("data-note").textContent = "Preview: 5× dataset · 250 items";
    events(); render();
  } catch (error) {
    $("subtitle").textContent = "The dataset could not be loaded.";
    $("empty").hidden = false; $("empty").innerHTML = `<span>!</span><h2>Unable to load the dataset</h2><p>${safe(error.message)} Open this project through http://localhost:8000 rather than file://.</p>`;
    console.error(error);
  }
}
init();
