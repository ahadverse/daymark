"use client";

export default function Skeleton() {
  return (
    <article className="task-card skeleton-card" aria-hidden="true">
      <div className="skeleton-line skeleton-title" />
      <div className="skeleton-line skeleton-copy" />
      <div className="skeleton-line skeleton-copy short" />
      <div className="skeleton-line skeleton-pill" />
      <div className="skeleton-footer">
        <div className="skeleton-avatar" />
        <div className="skeleton-avatar" />
      </div>
    </article>
  );
}
