"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PRIORITIES, STATUSES } from "../../../lib/constants";
import TaskCard from "../../../components/TaskCard";
import Toast from "../../../components/Toast";
import DeleteConfirmModal from "../../../components/DeleteConfirmModal";
import TaskModal from "../../../components/TaskModal";
import TaskViewModal from "../../../components/TaskViewModal";

const columnStyles = {
  pending: { icon: "○", color: "amber" },
  "in-progress": { icon: "◷", color: "blue" },
  done: { icon: "✓", color: "green" },
};

export default function AllTasksPage() {
  const params = useParams();
  const status = params?.status;
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [busyIds, setBusyIds] = useState(() => new Set());

  const statusObj = STATUSES.find((s) => s.value === status);

  if (!statusObj) {
    return (
      <main className="app-shell" data-theme="dark">
        <div className="page-container">
          <header className="app-header">
            <Link className="brand" href="/" aria-label="Daymark home">
              <span className="brand-mark" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </span>
              <span className="brand-name">daymark<span>.</span></span>
            </Link>
          </header>
          <div className="load-error" role="alert">
            <span className="error-mark">!</span>
            <div>
              <h2>Invalid status</h2>
              <p>The status '{status}' does not exist.</p>
              <Link href="/" className="button button-secondary">Go back to board</Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch("/api/tasks");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load tasks.");
      const statusTasks = data.tasks
        .filter((task) => task.status === status)
        .sort((first, second) => {
          const priorityDifference =
            PRIORITIES.indexOf(second.priority) - PRIORITIES.indexOf(first.priority);
          if (priorityDifference !== 0) return priorityDifference;

          if (first.dueDate && second.dueDate) {
            return new Date(first.dueDate).getTime() -
              new Date(second.dueDate).getTime();
          }
          if (first.dueDate) return -1;
          if (second.dueDate) return 1;

          return new Date(second.createdAt).getTime() -
            new Date(first.createdAt).getTime();
        });
      setTasks(statusTasks);
    } catch (error) {
      setLoadError(error.message || "Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  function setTaskBusy(id, isBusy) {
    setBusyIds((current) => {
      const next = new Set(current);
      if (isBusy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function updateTask(task, values) {
    setTaskBusy(task._id, true);
    try {
      const response = await fetch(`/api/tasks/${task._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update task.");

      setTasks((current) =>
        current.map((item) => item._id === task._id ? data.task : item),
      );
      setModalOpen(false);
      setEditingTask(null);
      showToast("Task updated.");
    } finally {
      setTaskBusy(task._id, false);
    }
  }

  async function updateStatus(task, newStatus) {
    if (task.status === newStatus || busyIds.has(task._id)) return;
    setTasks((current) => current.filter((item) => item._id !== task._id));
    showToast("Task moved.");

    try {
      const response = await fetch(`/api/tasks/${task._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update task.");
    } catch (error) {
      setTasks((current) => [task, ...current]);
      showToast(error.message || "Task could not be moved. Try again.", "error");
    }
  }

  async function deleteTask(task) {
    if (busyIds.has(task._id)) return;

    setDeleteTarget(null);
    setTasks((current) => current.filter((item) => item._id !== task._id));
    showToast("Task deleted.");

    try {
      const response = await fetch(`/api/tasks/${task._id}`, { method: "DELETE" });
      if (!response.ok && response.status !== 404) {
        const data = await response.json();
        throw new Error(data.error || "Unable to delete task.");
      }
    } catch (error) {
      setTasks((current) => [task, ...current]);
      showToast(error.message || "Task could not be deleted. Please try again.", "error");
    }
  }

  function requestDelete(task) {
    if (busyIds.has(task._id)) return;
    setDeleteTarget(task);
  }

  function cancelDelete() {
    setDeleteTarget(null);
  }

  function openEdit(task) {
    setViewingId(null);
    setEditingTask(task);
    setModalOpen(true);
  }

  const viewingTask = viewingId ? tasks.find((item) => item._id === viewingId) : null;

  const style = columnStyles[status];

  return (
    <main className="app-shell" data-theme="dark">
      <div className="page-container">
        <header className="app-header">
          <Link className="brand" href="/" aria-label="Daymark home">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">daymark<span>.</span></span>
          </Link>
          <div className="header-right">
            <Link href="/" className="button button-secondary">
              ← Back to board
            </Link>
          </div>
        </header>

        <section className="board-intro">
          <div>
            <span className="intro-eyebrow">ALL TASKS <span className="eyebrow-line" /></span>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span className="column-icon" aria-hidden="true" style={{ fontSize: "1.5em" }}>
                {style.icon}
              </span>
              <h1>{statusObj.label} Tasks</h1>
            </div>
            <p>All tasks in this status are shown below.</p>
          </div>
          <div className="board-summary">
            <span className="summary-number">{tasks.length}</span>
            <span className="summary-label">{tasks.length === 1 ? "task" : "tasks"}</span>
          </div>
        </section>

        {loadError ? (
          <div className="load-error" role="alert">
            <span className="error-mark">!</span>
            <div>
              <h2>We couldn't load your tasks</h2>
              <p>{loadError}</p>
              <button className="button button-secondary" onClick={fetchTasks}>
                Try again
              </button>
            </div>
          </div>
        ) : loading ? (
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <p>Loading tasks...</p>
          </div>
        ) : tasks.length ? (
          <div className="all-tasks-grid">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                busy={busyIds.has(task._id)}
                onStatusChange={updateStatus}
                onView={(item) => setViewingId(item._id)}
                onEdit={openEdit}
                onDelete={requestDelete}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state" style={{ textAlign: "center", padding: "3rem 2rem" }}>
            <span className="empty-icon" aria-hidden="true" style={{ fontSize: "2em" }}>
              {style.icon}
            </span>
            <p>No tasks in {statusObj.label.toLowerCase()}</p>
            <span>Tasks will show up here</span>
          </div>
        )}

        <footer className="board-footer">
          <span><span className="footer-sparkle">✳</span> Small steps make great work.</span>
          <span>Made for your team</span>
        </footer>
      </div>

      {viewingTask && (
        <TaskViewModal
          task={viewingTask}
          onClose={() => setViewingId(null)}
          onEdit={openEdit}
        />
      )}
      {modalOpen && (
        <TaskModal
          key={editingTask?._id || "create"}
          task={editingTask}
          onClose={() => {
            setModalOpen(false);
            setEditingTask(null);
          }}
          onSubmit={(values) =>
            updateTask(editingTask, values)
          }
        />
      )}
      {deleteTarget && (
        <DeleteConfirmModal
          task={deleteTarget}
          busy={false}
          onCancel={cancelDelete}
          onConfirm={() => deleteTask(deleteTarget)}
        />
      )}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </main>
  );
}
