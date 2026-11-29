"use client";

import Link from "next/link";
import TaskCard from "./TaskCard";
import Skeleton from "./Skeleton";

const columnStyles = {
  pending: { icon: "○", color: "amber" },
  "in-progress": { icon: "◷", color: "blue" },
  done: { icon: "✓", color: "green" },
};

const statusLabels = {
  pending: "Pending",
  "in-progress": "In Progress",
  done: "Done",
};

export default function Column({
  status,
  label,
  tasks,
  loading,
  dragging,
  onDragOver,
  onDragLeave,
  onDrop,
  onStatusChange,
  onView,
  onEdit,
  onDelete,
  onCardDragStart,
  onCardDragEnd,
  busyIds,
}) {
  const style = columnStyles[status];
  const displayedTasks = tasks.slice(0, 5);
  const hasMoreTasks = tasks.length > 5;

  return (
    <section
      className={`board-column column-${style.color} ${dragging ? "column-dragging" : ""}`}
      aria-label={`${label} tasks`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={(event) => onDrop(event, status)}
    >
      <header className="column-header">
        <div className="column-title-wrap">
          <span className="column-icon" aria-hidden="true">{style.icon}</span>
          <h2>{label}</h2>
        </div>
        <span className="task-count" aria-label={`${tasks.length} tasks`}>
          {tasks.length}
        </span>
      </header>
      <div className="column-content">
        {loading ? (
          <>
            <Skeleton />
            <Skeleton />
          </>
        ) : tasks.length ? (
          <>
            {displayedTasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                busy={busyIds.has(task._id)}
                onStatusChange={onStatusChange}
                onView={onView}
                onEdit={onEdit}
                onDelete={onDelete}
                onDragStart={onCardDragStart}
                onDragEnd={onCardDragEnd}
              />
            ))}
            {hasMoreTasks && (
              <Link
                href={`/tasks/${status}`}
                className="view-all-link"
              >
                View all {statusLabels[status]} →
              </Link>
            )}
          </>
        ) : (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">{style.icon}</span>
            <p>No tasks here yet</p>
            <span>Tasks will show up here</span>
          </div>
        )}
      </div>
    </section>
  );
}
