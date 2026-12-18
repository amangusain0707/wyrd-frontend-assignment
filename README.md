
# The Workroom — Wyrd Media Labs

A redesigned work-tracking dashboard for Wyrd Media Labs.

The Workroom is designed to help someone opening the production tracker quickly understand what needs attention, what is moving, and who is responsible for the work.

The redesign focuses on clearer visual hierarchy, faster scanning, and keeping useful information accessible without making the interface feel crowded.

## The three questions

The dashboard is designed around three questions someone opening the tracker at 10 am should be able to answer in under five seconds.

1. **What needs attention right now?**

   Overdue and blocked work should be immediately visible. The status overview places these categories prominently so that work requiring attention is not buried in the full list.

2. **What is moving, and what is waiting?**

   The status overview and status filters distinguish between work that is in progress, awaiting client review, still to do, blocked, or completed.

3. **Who is responsible, and when is the work due?**

   Each work item retains its client, brand, type, assigned owners, priority, and due date so that responsibility and deadlines can be understood without opening another screen.

## Design decisions

The original tracker gave every work item similar visual importance. The redesign changes the order in which information is presented rather than removing useful information.

- **Grouped:** Work statuses are summarized in a segmented overview with counts. This makes the overall workload easier to scan.
- **Reordered:** The status overview appears before the detailed work list, bringing overdue and blocked work into view earlier.
- **Organized:** Status tabs and filters allow the list to be narrowed by status, client, work type, priority, and owner.
- **Retained:** Important information such as IDs, titles, clients, brands, types, statuses, priorities, owners, and due dates remains available in the detailed list.
- **Adapted:** The desktop table changes into a more compact card-based layout on smaller screens to keep work details readable on phones.

The intention is not to hide complexity, but to make the most important information easier to find.

## Features

- Real work-item data loaded from the supplied JSON files.
- Status overview with category counts.
- Status-based filtering.
- Client, work type, priority, and owner filters.
- Search across work information.
- Pagination for the work list.
- Responsive desktop and mobile layouts.
- Light and dark themes.
- Empty state when no work matches the current filters.

## Tech stack

Built using:

- HTML
- CSS
- Vanilla JavaScript

No frontend framework or additional package installation is required.

## Run locally

Make sure Python 3 is installed.

From the project root, run:

```bash
python3 -m http.server 8000
```

Alternatively, if Node.js is installed:

```bash
npx serve .
```

Open the application at:

http://localhost:8000

Do not open `index.html` directly using `file://`. The application fetches JSON data, and browsers restrict these requests when opening files directly.

## Data

The application uses the original assignment data:

- `data/work-items.json` — work items and the supplied reference date.
- `data/people-and-clients.json` — owner information and client-brand relationships.

The supplied data is used rather than a hard-coded dashboard mockup.

The original dataset structure has been retained.

## Responsive layouts and themes

The interface supports:

- Laptop and desktop screens.
- Mobile phone screens.
- Light theme.
- Dark theme.

The layout and presentation adapt to the available screen width while keeping the work information accessible.

## AI usage

AI tools were used as a development assistant for discussing interface ideas, reviewing design decisions, and helping refine HTML and CSS. They were also used to identify possible improvements and organize documentation.

The design direction, technology choices, implementation decisions, and final review of the work remain my responsibility.

## Project structure

```text
wyrd-frontend-assignment/
│
├── index.html
├── styles.css
├── app.js
│
├── data/
│   ├── work-items.json
│   └── people-and-clients.json
│
└── docs/
    └── wyrd-logo.png
```

---

Built as a Frontend Developer Intern assignment for Wyrd Media Labs.
