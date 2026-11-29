"use client";

import { STATUSES, TASK_TAGS } from "../lib/constants";

const TAG_ICON_CONTENT = {
  Bug: (
    <>
      <path d="M10 7V5.8a2 2 0 0 1 4 0V7m-2-1.2-2-2m4 2 2-2M8 10H5m10 0h3m-10 4H5m10 0h3" />
      <path d="M8 8.5A3.5 3.5 0 0 1 11.5 7h1A3.5 3.5 0 0 1 16 10.5v4a4 4 0 0 1-8 0v-4Z" />
    </>
  ),
  Feature: (
    <>
      <path d="m10 2.5 1.8 5.7 5.7 1.8-5.7 1.8-1.8 5.7-1.8-5.7-5.7-1.8 5.7-1.8L10 2.5Z" />
      <path d="m16.5 2 .6 1.9L19 4.5l-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z" />
    </>
  ),
  Design: (
    <>
      <path d="m4 14.8-.8 3 3-.8L17 6.2 13.8 3 4 12.8v2Z" />
      <path d="m11.8 5 3.2 3.2" />
    </>
  ),
  Improvement: (
    <>
      <path d="m3.5 14.5 4-4 3 2 5.8-6" />
      <path d="M11.5 6.5h4.8v4.8" />
    </>
  ),
  Research: (
    <>
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="m12.5 12.5 4.5 4.5" />
    </>
  ),
  Docs: (
    <>
      <path d="M6 2.8h5.5L16 7v10.2H6V2.8Z" />
      <path d="M11.5 2.8V7H16M8.5 10h5m-5 3h5" />
    </>
  ),
};

export function TagIcon({ tag }) {
  return (
    <svg className="task-tag-icon" viewBox="0 0 20 20" aria-hidden="true">
      {TAG_ICON_CONTENT[tag]}
    </svg>
  );
}

export function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatDateRange(startDate, dueDate) {
  if (!startDate && !dueDate) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (dueDate) {
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const daysUntil = Math.ceil((due - today) / (1000 * 60 * 60 * 24));

    let dueText = "";
    let isOverdue = false;

    if (daysUntil < 0) {
      dueText = `${Math.abs(daysUntil)} days overdue`;
      isOverdue = true;
    } else if (daysUntil === 0) {
      dueText = "Due today";
    } else if (daysUntil === 1) {
      dueText = "Due tomorrow";
    } else if (daysUntil <= 7) {
      dueText = `Due in ${daysUntil} days`;
    } else {
      dueText = `Due ${due.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    }

    if (startDate) {
      const start = new Date(startDate);
      const startText = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return { text: `${startText} → ${dueText}`, isOverdue, daysUntil };
    }

    return { text: dueText, isOverdue, daysUntil };
  }

  if (startDate) {
    const start = new Date(startDate);
    return { text: `From ${start.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`, isOverdue: false };
  }

  return null;
}

export default function TaskCard({
  task,
  busy,
  onStatusChange,
  onView,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
}) {
  function startDrag(event) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", task._id);
    onDragStart(task._id);
  }

  return (
    <article
      className={`task-card priority-card-${task.priority.toLowerCase()} ${busy ? "task-busy" : ""}`}
      draggable={!busy && Boolean(onDragStart)}
      onDragStart={onDragStart ? startDrag : undefined}
      onDragEnd={onDragEnd}
      aria-label={task.title}
    >
      {busy && <span className="card-spinner" aria-label="Saving task" />}
      <div className="card-topline">
        <span className={`priority-badge priority-${task.priority.toLowerCase()}`}>
          <span className="priority-dot" />
          {task.priority}
        </span>
        <div className="card-actions">
          <button
            type="button"
            className="view-button"
            aria-label={`View ${task.title}`}
            disabled={busy}
            onClick={() => onView?.(task)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2.5 10s2.7-4.8 7.5-4.8S17.5 10 17.5 10s-2.7 4.8-7.5 4.8S2.5 10 2.5 10Z" />
              <circle cx="10" cy="10" r="2.2" />
            </svg>
          </button>
          <button
            type="button"
            className="edit-button"
            aria-label={`Edit ${task.title}`}
            disabled={busy}
            onClick={() => onEdit(task)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="m12.8 4.2 3 3M4 16l3.2-.7L16.3 6.2a1.8 1.8 0 0 0-2.5-2.5L4.7 12.8 4 16Z" />
            </svg>
          </button>
          <button
            type="button"
            className="delete-button"
            aria-label={`Delete ${task.title}`}
            disabled={busy}
            onClick={() => onDelete(task)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4.5 6h11M8 6V4.5h4V6m2.5 0-.6 9.5H6.1L5.5 6m2.8 2.2v5m3.4-5v5" />
            </svg>
          </button>
        </div>
      </div>
      <h3 className="task-title">{task.title}</h3>
      {task.description ? (
        <p className="task-description">{task.description}</p>
      ) : (
        <p className="task-description task-description-empty">No description</p>
      )}
      {task.tags?.length > 0 && (
        <div
          className={`task-tags ${task.tags.length === TASK_TAGS.length ? "task-tags-all" : ""}`}
          aria-label="Task tags"
        >
          {task.tags.map((tag) => (
            <span className="task-tag" key={tag}>
              <TagIcon tag={tag} />
              {tag}
            </span>
          ))}
        </div>
      )}
      {(task.startDate || task.dueDate) && (
        <div className="task-date-container">
          <div className={`task-due-date ${formatDateRange(task.startDate, task.dueDate)?.isOverdue ? "due-overdue" : ""}`}>
            📅 {formatDateRange(task.startDate, task.dueDate)?.text}
          </div>
          {formatDateRange(task.startDate, task.dueDate)?.daysUntil !== undefined && (
            <span className={`pending-days ${formatDateRange(task.startDate, task.dueDate)?.isOverdue ? "pending-overdue" : ""}`}>
              {formatDateRange(task.startDate, task.dueDate)?.daysUntil > 0
                ? `${formatDateRange(task.startDate, task.dueDate)?.daysUntil}d`
                : "0d"}
            </span>
          )}
        </div>
      )}
      <div className="task-people">
        <div className="person">
          <span className="avatar avatar-created" aria-hidden="true">
            {initials(task.createdBy)}
          </span>
          <span className="person-copy">
            <span className="person-label">Created by</span>
            <span className="person-name">{task.createdBy}</span>
          </span>
        </div>
        <div className="person">
          <span className="avatar avatar-assigned" aria-hidden="true">
            {initials(task.assignedTo)}
          </span>
          <span className="person-copy">
            <span className="person-label">Assigned to</span>
            <span className="person-name">{task.assignedTo}</span>
          </span>
        </div>
      </div>
      <div className="card-status-row">
        <label className="status-label" htmlFor={`status-${task._id}`}>Move to</label>
        <select
          id={`status-${task._id}`}
          className="status-select"
          value={task.status}
          disabled={busy}
          onChange={(event) => onStatusChange(task, event.target.value)}
        >
          {STATUSES.map((status) => (
            <option value={status.value} key={status.value}>{status.label}</option>
          ))}
        </select>
      </div>
    </article>
  );
}
