# The Workroom

**Live Demo:** https://wyrd-workroom-assignment.netlify.app/

## Overview

The Workroom is a creative project management dashboard designed to help teams understand the current state of their work at a glance. It brings project tasks, clients, ownership, priorities, deadlines, and workflow statuses into one organized interface.

The goal is to make it easier to identify what needs attention, understand what is progressing or waiting, and see who is responsible for each task.

## Assignment Objectives

The dashboard is designed to answer three important questions:

1. **What needs attention right now?**  
   Identify blocked and overdue tasks, along with work that requires immediate attention.

2. **What is moving and what is waiting?**  
   Understand the current workflow through clear task statuses.

3. **Who owns the work and when is it due?**  
   Keep task ownership, client information, priority, and deadlines visible.

## Design Decisions

- **Clear status organization:** Tasks are organized by workflow status to make progress easier to understand.
- **Overdue work kept separate:** Overdue is treated as a deadline condition rather than a workflow status.
- **Important information prioritized:** Status summaries and key indicators appear before the detailed task list.
- **Focused task display:** The interface keeps essential information visible without overcrowding the layout.
- **Responsive presentation:** A table layout is used on larger screens, while mobile devices use a card-based layout.
- **Consistent visual language:** Dark and warm cream themes provide two distinct viewing options.

## Key Features

- Dashboard overview with task status counts.
- Separate identification of overdue tasks.
- Search across work items and relevant information.
- Filters for clients, work types, priorities, and owners.
- Combined filtering and clear-filter functionality.
- Clickable status overview for quick task filtering.
- Pagination for navigating work items.
- Responsive desktop and mobile layouts.
- Light and dark theme switching.
- Persistent theme preference.
- Empty and overloaded interface states.

## Dataset

The dashboard uses the assignment dataset containing:

- 50 work items
- 5 clients
- 7 team members

The reference date used for determining overdue work is **20 November 2026**.

## Technologies Used

- HTML5
- CSS3
- JavaScript (Vanilla)

No frontend framework or CSS framework is used.


## AI Usage

AI tools were used throughout this assignment for understanding project requirements, refining the implementation, debugging, improving functionality, and preparing documentation.

## Project Structure

```text
wyrd-frontend-assignment/
│
├── index.html
├── styles.css
├── app.js
│
├── data/
│   └── ...
│
├── docs/
│   ├── wyrd-logo.png
│   └── starting-screen.png
│
└── README.md
