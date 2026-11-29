"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { PRIORITIES, STATUSES, TASK_TAGS, TEAM_MEMBERS } from "../lib/constants";
import Column from "./Column";
import DeleteConfirmModal from "./DeleteConfirmModal";
import TaskModal from "./TaskModal";
import TaskViewModal from "./TaskViewModal";
import Toast from "./Toast";

export default function TaskBoard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [draggingId, setDraggingId] = useState("");
  const [dragTarget, setDragTarget] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    priority: "",
    assignee: "",
    tags: [],
  });
  const [showFilters, setShowFilters] = useState(false);
  const audioContextRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => () => {
    const audioContext = audioContextRef.current;
    if (audioContext && audioContext.state !== "closed") {
      audioContext.close().catch((error) => {
        console.warn("Could not close the task move sound context:", error);
      });
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch("/api/tasks");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load tasks.");
      setTasks(data.tasks);
    } catch (error) {
      setLoadError(error.message || "Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const tasksByStatus = useMemo(
    () => Object.fromEntries(
      STATUSES.map(({ value }) => [
        value,
        tasks
          .filter((task) => task.status === value)
          .filter((task) => {
            const matchesSearch = searchQuery === "" ||
              task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
              task.description.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesPriority = !filters.priority || task.priority === filters.priority;
            const matchesAssignee = !filters.assignee || task.assignedTo === filters.assignee;
            const matchesTags = filters.tags.length === 0 ||
              filters.tags.some((tag) => task.tags.includes(tag));

            return matchesSearch && matchesPriority && matchesAssignee && matchesTags;
          })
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
          }),
      ]),
    ),
    [tasks, searchQuery, filters],
  );

  async function createTask(values) {
    const tempId = `temp-${Date.now()}`;
    const now = new Date().toISOString();
    setTasks((current) => [
      { ...values, _id: tempId, status: "pending", createdAt: now, updatedAt: now },
      ...current,
    ]);
    setTaskBusy(tempId, true);
    setModalOpen(false);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to create task.");

      setTasks((current) =>
        current.map((item) => item._id === tempId ? data.task : item),
      );
      showToast("Task created and added to Pending.");
    } catch (error) {
      setTasks((current) => current.filter((item) => item._id !== tempId));
      showToast(error.message || "Task could not be created. Please try again.", "error");
    } finally {
      setTaskBusy(tempId, false);
    }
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

  function openEdit(task) {
    setViewingId(null);
    setEditingTask(task);
    setModalOpen(true);
  }

  const viewingTask = viewingId ? tasks.find((item) => item._id === viewingId) : null;

  function setTaskBusy(id, isBusy) {
    setBusyIds((current) => {
      const next = new Set(current);
      if (isBusy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function prepareDropSound() {
    if (typeof window === "undefined") return null;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return null;

    try {
      if (!audioContextRef.current || audioContextRef.current.state === "closed") {
        audioContextRef.current = new AudioContextConstructor();
      }

      const audioContext = audioContextRef.current;
      if (audioContext.state === "suspended") {
        audioContext.resume().catch((error) => {
          console.warn("Could not resume the task move sound:", error);
        });
      }
      return audioContext;
    } catch (error) {
      console.warn("Could not initialize the task move sound:", error);
      return null;
    }
  }

  function playDropSound(audioContext) {
    if (!audioContext || audioContext.state !== "running") return;

    try {
      const startAt = audioContext.currentTime;
      [659.25, 880].forEach((frequency, index) => {
        const noteStart = startAt + index * 0.075;
        const oscillator = audioContext.createOscillator();
        const volume = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, noteStart);
        volume.gain.setValueAtTime(0.0001, noteStart);
        volume.gain.exponentialRampToValueAtTime(index === 0 ? 0.045 : 0.035, noteStart + 0.015);
        volume.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.22);
        oscillator.connect(volume);
        volume.connect(audioContext.destination);
        oscillator.start(noteStart);
        oscillator.stop(noteStart + 0.23);
      });
    } catch (error) {
      console.warn("Could not play the task move sound:", error);
    }
  }

  async function updateStatus(task, status, { soundContext = null } = {}) {
    if (task.status === status || busyIds.has(task._id)) return;
    const previousStatus = task.status;
    setTaskBusy(task._id, true);
    setTasks((current) =>
      current.map((item) => item._id === task._id ? { ...item, status } : item),
    );

    try {
      const response = await fetch(`/api/tasks/${task._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update task.");
      setTasks((current) =>
        current.map((item) => item._id === task._id ? data.task : item),
      );
      if (soundContext) playDropSound(soundContext);
    } catch (error) {
      setTasks((current) =>
        current.map((item) =>
          item._id === task._id ? { ...item, status: previousStatus } : item,
        ),
      );
      showToast(error.message || "Task could not be moved. Try again.", "error");
    } finally {
      setTaskBusy(task._id, false);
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

  function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }

  function handleDrop(event, status) {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain") || draggingId;
    const task = tasks.find((item) => item._id === id);
    setDraggingId("");
    setDragTarget("");
    if (task && task.status !== status && !busyIds.has(task._id)) {
      updateStatus(task, status, { soundContext: prepareDropSound() });
    }
  }

  return (
    <main className="app-shell" data-theme="dark">
      <div className="page-container">
        <header className="app-header">
          <a className="brand" href="/" aria-label="Daymark home">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">daymark<span>.</span></span>
          </a>
          <div className="header-search">
            <input
              type="text"
              className="search-input"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search tasks"
            />
            {searchQuery && (
              <button
                className="search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <div className="header-right">
            <button
              className={`button ${showFilters ? "button-active" : "button-secondary"}`}
              onClick={() => setShowFilters(!showFilters)}
              aria-label="Toggle filters"
              title="Filter tasks"
            >
              ⚙ Filter
            </button>
            <a href="/analytics" className="button button-secondary" title="View analytics">
              📊 Analytics
            </a>
            <span className="team-presence">
              <span className="presence-dot" />
              Team workspace
            </span>
            <button className="button button-primary create-button" onClick={() => setModalOpen(true)}>
              <span className="plus-icon" aria-hidden="true">+</span>
              Create task
            </button>
          </div>
        </header>

        {showFilters && (
          <div className="filter-panel">
            <div className="filter-section">
              <h3 className="filter-title">Filter by Priority</h3>
              <div className="filter-options">
                <button
                  className={`filter-option ${!filters.priority ? "filter-option-active" : ""}`}
                  onClick={() => setFilters((f) => ({ ...f, priority: "" }))}
                >
                  All
                </button>
                {PRIORITIES.map((priority) => (
                  <button
                    key={priority}
                    className={`filter-option ${filters.priority === priority ? "filter-option-active" : ""}`}
                    onClick={() => setFilters((f) => ({ ...f, priority: priority === filters.priority ? "" : priority }))}
                  >
                    {priority}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-section">
              <h3 className="filter-title">Filter by Assignee</h3>
              <div className="filter-options">
                <button
                  className={`filter-option ${!filters.assignee ? "filter-option-active" : ""}`}
                  onClick={() => setFilters((f) => ({ ...f, assignee: "" }))}
                >
                  All
                </button>
                {TEAM_MEMBERS.map((member) => (
                  <button
                    key={member}
                    className={`filter-option ${filters.assignee === member ? "filter-option-active" : ""}`}
                    onClick={() => setFilters((f) => ({ ...f, assignee: member === filters.assignee ? "" : member }))}
                  >
                    {member}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-section">
              <h3 className="filter-title">Filter by Tags</h3>
              <div className="filter-tags">
                {TASK_TAGS.map((tag) => (
                  <button
                    key={tag}
                    className={`filter-tag ${filters.tags.includes(tag) ? "filter-tag-active" : ""}`}
                    onClick={() => setFilters((f) => ({
                      ...f,
                      tags: f.tags.includes(tag)
                        ? f.tags.filter((t) => t !== tag)
                        : [...f.tags, tag],
                    }))}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <button
              className="button button-quiet"
              onClick={() => {
                setSearchQuery("");
                setFilters({ priority: "", assignee: "", tags: [] });
                setShowFilters(false);
              }}
            >
              Clear all filters
            </button>
          </div>
        )}

        <section className="board-intro">
          <div>
            <span className="intro-eyebrow">YOUR WORKSPACE <span className="eyebrow-line" /></span>
            <h1>Good work, <span>in motion.</span></h1>
            <p>A little clarity goes a long way. Here’s what the team is working on.</p>
          </div>
          <div className="board-summary">
            <span className="summary-number">{tasks.length}</span>
            <span className="summary-label">total {tasks.length === 1 ? "task" : "tasks"}</span>
          </div>
        </section>

        {loadError ? (
          <div className="load-error" role="alert">
            <span className="error-mark">!</span>
            <div>
              <h2>We couldn’t load your board</h2>
              <p>{loadError}</p>
              <button className="button button-secondary" onClick={fetchTasks}>Try again</button>
            </div>
          </div>
        ) : (
          <div className="board-grid">
            {STATUSES.map(({ value, label }) => (
              <Column
                key={value}
                status={value}
                label={label}
                tasks={tasksByStatus[value]}
                loading={loading}
                dragging={dragTarget === value && Boolean(draggingId)}
                onDragOver={(event) => {
                  handleDragOver(event);
                  setDragTarget(value);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setDragTarget("");
                }}
                onDrop={handleDrop}
                onCardDragStart={(id) => setDraggingId(id)}
                onCardDragEnd={() => {
                  setDraggingId("");
                  setDragTarget("");
                }}
                onStatusChange={updateStatus}
                onView={(task) => setViewingId(task._id)}
                onEdit={openEdit}
                onDelete={requestDelete}
                busyIds={busyIds}
              />
            ))}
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
            editingTask ? updateTask(editingTask, values) : createTask(values)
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
