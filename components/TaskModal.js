"use client";

import { useEffect, useRef, useState } from "react";
import {
  PRIORITIES,
  STATUSES,
  TASK_TAGS,
  TEAM_MEMBERS,
} from "../lib/constants";

const getToday = () => {
  const today = new Date();
  return today.toISOString().split('T')[0];
};

const initialForm = {
  title: "",
  description: "",
  priority: "Medium",
  tags: [],
  createdBy: "",
  assignedTo: "",
  status: "pending",
  startDate: "",
  dueDate: "",
};

function formatDateForInput(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function TaskModal({ task, onClose, onSubmit }) {
  const [form, setForm] = useState(() => {
    if (task) {
      return {
        title: task.title,
        description: task.description || "",
        priority: task.priority,
        tags: [...(task.tags || [])],
        createdBy: task.createdBy,
        assignedTo: task.assignedTo,
        status: task.status,
        startDate: formatDateForInput(task.startDate),
        dueDate: formatDateForInput(task.dueDate),
      };
    }
    return initialForm;
  });
  const isEditing = Boolean(task);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const submittingRef = useRef(submitting);
  onCloseRef.current = onClose;
  submittingRef.current = submitting;

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    document.body.classList.add("modal-open");
    titleRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!submittingRef.current) onCloseRef.current();
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("modal-open");
      previousFocusRef.current?.focus?.();
    };
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  function toggleTag(tag) {
    setForm((current) => ({
      ...current,
      tags: current.tags.includes(tag)
        ? current.tags.filter((item) => item !== tag)
        : [...current.tags, tag],
    }));
  }

  function validate() {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "Please enter a task title.";
    else if (form.title.trim().length > 100) {
      nextErrors.title = "Keep the title to 100 characters or fewer.";
    }
    if (form.description.length > 500) {
      nextErrors.description = "Keep the description to 500 characters or fewer.";
    }
    if (!form.createdBy) nextErrors.createdBy = "Choose who created this task.";
    if (!form.assignedTo) nextErrors.assignedTo = "Choose a team member.";

    if (form.startDate && form.dueDate) {
      const startDate = new Date(form.startDate);
      const dueDate = new Date(form.dueDate);
      if (startDate > dueDate) {
        nextErrors.dateRange = "Due date must be on or after the start date.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function submit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setRequestError("");
    try {
      const values = {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      };
      if (!isEditing) delete values.status;
      await onSubmit(values);
    } catch (error) {
      setRequestError(error.message || "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  function requestClose(event) {
    if (event.target === event.currentTarget && !submitting) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={requestClose}>
      <section
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        ref={dialogRef}
      >
        <header className="modal-header">
          <div>
            <span className="modal-eyebrow">YOUR TEAM BOARD</span>
            <h2 id="modal-title">{isEditing ? "Edit task" : "Create a task"}</h2>
            <p>{isEditing ? "Update the task details for your team." : "Give your team a clear next step."}</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>

        <form className="task-form" onSubmit={submit} noValidate>
          <div className="form-field">
            <label htmlFor="task-title">Task title <span>*</span></label>
            <input
              ref={titleRef}
              id="task-title"
              name="title"
              value={form.title}
              onChange={updateField}
              maxLength={100}
              placeholder="e.g. Plan the next product launch"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "title-error" : undefined}
            />
            {errors.title && <span className="field-error" id="title-error">{errors.title}</span>}
          </div>

          <div className="form-field">
            <div className="label-row">
              <label htmlFor="task-description">Description</label>
              <span className="character-count">{form.description.length}/500</span>
            </div>
            <textarea
              id="task-description"
              name="description"
              value={form.description}
              onChange={updateField}
              maxLength={500}
              rows={3}
              placeholder="Add a little context for your team..."
            />
            {errors.description && <span className="field-error">{errors.description}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="task-priority">Priority</label>
            <select id="task-priority" name="priority" value={form.priority} onChange={updateField}>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label>Date Range <span className="optional-note">Optional</span></label>
            <div className="date-range-inputs">
              <div>
                <label htmlFor="task-startdate" className="date-sublabel">Start date</label>
                <input
                  id="task-startdate"
                  type="date"
                  name="startDate"
                  value={form.startDate}
                  onChange={updateField}
                  min={getToday()}
                  aria-invalid={Boolean(errors.dateRange)}
                />
              </div>
              <div className="date-range-separator">→</div>
              <div>
                <label htmlFor="task-duedate" className="date-sublabel">Due date</label>
                <input
                  id="task-duedate"
                  type="date"
                  name="dueDate"
                  value={form.dueDate}
                  onChange={updateField}
                  min={getToday()}
                  aria-invalid={Boolean(errors.dateRange)}
                />
              </div>
            </div>
            {errors.dateRange && <span className="field-error">{errors.dateRange}</span>}
          </div>

          {isEditing && (
            <div className="form-field">
              <label htmlFor="task-status">Status</label>
              <select id="task-status" name="status" value={form.status} onChange={updateField}>
                {STATUSES.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
          )}

          <fieldset className="form-field tag-fieldset">
            <legend>Tags <span className="optional-note">Optional</span></legend>
            <div className="tag-picker">
              {TASK_TAGS.map((tag) => (
                <button
                  type="button"
                  className={`tag-choice ${form.tags.includes(tag) ? "tag-choice-active" : ""}`}
                  aria-pressed={form.tags.includes(tag)}
                  key={tag}
                  onClick={() => toggleTag(tag)}
                >
                  {form.tags.includes(tag) && <span aria-hidden="true">✓</span>}
                  {tag}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="form-two-columns">
            <div className="form-field">
              <label htmlFor="created-by">Created by <span>*</span></label>
              <select
                id="created-by"
                name="createdBy"
                value={form.createdBy}
                onChange={updateField}
                aria-invalid={Boolean(errors.createdBy)}
              >
                <option value="">Select a member</option>
                {TEAM_MEMBERS.map((member) => (
                  <option value={member} key={member}>{member}</option>
                ))}
              </select>
              {errors.createdBy && <span className="field-error">{errors.createdBy}</span>}
            </div>
            <div className="form-field">
              <label htmlFor="assigned-to">Assign to <span>*</span></label>
              <select
                id="assigned-to"
                name="assignedTo"
                value={form.assignedTo}
                onChange={updateField}
                aria-invalid={Boolean(errors.assignedTo)}
              >
                <option value="">Select a member</option>
                {TEAM_MEMBERS.map((member) => (
                  <option value={member} key={member}>{member}</option>
                ))}
              </select>
              {errors.assignedTo && <span className="field-error">{errors.assignedTo}</span>}
            </div>
          </div>

          {requestError && <p className="form-request-error" role="alert">{requestError}</p>}
          <footer className="modal-footer">
            <button type="button" className="button button-quiet" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="button button-primary" disabled={submitting}>
              {submitting && <span className="button-spinner" aria-hidden="true" />}
              {submitting
                ? (isEditing ? "Saving..." : "Creating...")
                : (isEditing ? "Save changes" : "Create task")}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}
