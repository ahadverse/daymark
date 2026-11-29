"use client";

import { useEffect, useRef, useState } from "react";
import { STATUSES, TEAM_MEMBERS } from "../lib/constants";
import { TagIcon, initials } from "./TaskCard";

const AUTHOR_STORAGE_KEY = "daymark-comment-author";

// The server can answer with a plain-text error page (e.g. a 500), so read the
// body as text first and only parse it as JSON when it actually is JSON.
async function readJson(response, fallbackMessage) {
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new Error(data?.error || fallbackMessage);
  }
  if (!data) throw new Error(fallbackMessage);
  return data;
}

function formatCommentTime(value) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(value) {
  if (!value) return "Not set";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function TaskViewModal({ task, onClose, onEdit }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState("");
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [commentError, setCommentError] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(AUTHOR_STORAGE_KEY);
    if (saved && TEAM_MEMBERS.includes(saved)) setAuthor(saved);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadComments() {
      setCommentsLoading(true);
      setCommentsError("");
      try {
        const response = await fetch(`/api/tasks/${task._id}/comments`);
        const data = await readJson(response, "Unable to load comments. Please try again.");
        if (!cancelled) setComments(data.comments);
      } catch (error) {
        if (!cancelled) setCommentsError(error.message || "Unable to load comments.");
      } finally {
        if (!cancelled) setCommentsLoading(false);
      }
    }
    loadComments();
    return () => {
      cancelled = true;
    };
  }, [task._id]);

  async function submitComment(event) {
    event.preventDefault();
    const text = body.trim();
    if (!author) return setCommentError("Choose who is commenting.");
    if (!text) return setCommentError("Write a comment before posting.");
    if (text.length > 500) return setCommentError("Keep the comment to 500 characters or fewer.");

    setPosting(true);
    setCommentError("");
    try {
      const response = await fetch(`/api/tasks/${task._id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, body: text }),
      });
      const data = await readJson(response, "Unable to add comment. Please try again.");
      setComments((current) => [...current, data.comment]);
      setBody("");
      window.localStorage.setItem(AUTHOR_STORAGE_KEY, author);
    } catch (error) {
      setCommentError(error.message || "Unable to add comment.");
    } finally {
      setPosting(false);
    }
  }

  useEffect(() => {
    const previousFocus = document.activeElement;
    document.body.classList.add("modal-open");
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
      previousFocus?.focus?.();
    };
  }, []);

  function closeFromBackdrop(event) {
    if (event.target === event.currentTarget) onClose();
  }

  const statusLabel = STATUSES.find((s) => s.value === task.status)?.label ?? task.status;
  const priorityClass = task.priority.toLowerCase();

  return (
    <div className="modal-backdrop" onMouseDown={closeFromBackdrop}>
      <section
        className="task-modal task-view-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-view-title"
        ref={dialogRef}
      >
        <header className="modal-header">
          <div>
            <span className="modal-eyebrow">TASK DETAILS</span>
            <h2 id="task-view-title">{task.title}</h2>
            <p>Status: {statusLabel}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>

        <div className="task-view-body">
          <div className="task-view-badges">
            <span className={`priority-badge priority-${priorityClass}`}>
              <span className="priority-dot" />
              {task.priority}
            </span>
            <span className="task-view-status">{statusLabel}</span>
          </div>

          <section className="task-view-section">
            <h3 className="task-view-label">Description</h3>
            {task.description ? (
              <p className="task-view-description">{task.description}</p>
            ) : (
              <p className="task-view-description task-view-empty">No description provided.</p>
            )}
          </section>

          <section className="task-view-section">
            <h3 className="task-view-label">Tags</h3>
            {task.tags?.length ? (
              <div className="task-tags">
                {task.tags.map((tag) => (
                  <span className="task-tag" key={tag}>
                    <TagIcon tag={tag} />
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="task-view-empty">No tags.</p>
            )}
          </section>

          <section className="task-view-grid">
            <div>
              <h3 className="task-view-label">Start date</h3>
              <p>{formatDate(task.startDate)}</p>
            </div>
            <div>
              <h3 className="task-view-label">Due date</h3>
              <p>{formatDate(task.dueDate)}</p>
            </div>
            <div>
              <h3 className="task-view-label">Created</h3>
              <p>{formatDateTime(task.createdAt)}</p>
            </div>
            <div>
              <h3 className="task-view-label">Last updated</h3>
              <p>{formatDateTime(task.updatedAt)}</p>
            </div>
          </section>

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

          <section className="task-view-section task-comments" aria-labelledby="task-comments-title">
            <h3 className="task-view-label" id="task-comments-title">
              Comments {!commentsLoading && comments.length > 0 && <span>({comments.length})</span>}
            </h3>

            {commentsLoading ? (
              <p className="task-view-empty">Loading comments...</p>
            ) : commentsError ? (
              <p className="form-request-error" role="alert">{commentsError}</p>
            ) : comments.length ? (
              <ul className="comment-list">
                {comments.map((comment) => (
                  <li className="comment-item" key={comment._id}>
                    <span className="avatar avatar-created" aria-hidden="true">
                      {initials(comment.author)}
                    </span>
                    <div className="comment-copy">
                      <div className="comment-meta">
                        <span className="comment-author">{comment.author}</span>
                        <time dateTime={comment.createdAt}>{formatCommentTime(comment.createdAt)}</time>
                      </div>
                      <p className="comment-body">{comment.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="task-view-empty">No comments yet.</p>
            )}

            <form className="comment-form" onSubmit={submitComment} noValidate>
              <div className="comment-form-row">
                <select
                  aria-label="Commenting as"
                  value={author}
                  onChange={(event) => {
                    setAuthor(event.target.value);
                    setCommentError("");
                  }}
                  disabled={posting}
                >
                  <option value="">Commenting as...</option>
                  {TEAM_MEMBERS.map((member) => (
                    <option key={member} value={member}>{member}</option>
                  ))}
                </select>
              </div>
              <textarea
                aria-label="Write a comment"
                placeholder="Write a comment for your team..."
                value={body}
                maxLength={500}
                rows={2}
                disabled={posting}
                onChange={(event) => {
                  setBody(event.target.value);
                  setCommentError("");
                }}
              />
              {commentError && <p className="form-request-error" role="alert">{commentError}</p>}
              <div className="comment-form-actions">
                <span className="character-count">{body.length}/500</span>
                <button type="submit" className="button button-primary" disabled={posting}>
                  {posting && <span className="button-spinner" aria-hidden="true" />}
                  {posting ? "Posting..." : "Post comment"}
                </button>
              </div>
            </form>
          </section>
        </div>

        <footer className="modal-footer">
          <button type="button" className="button button-quiet" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => onEdit(task)}
          >
            Edit task
          </button>
        </footer>
      </section>
    </div>
  );
}
