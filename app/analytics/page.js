"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PRIORITIES, STATUSES, TEAM_MEMBERS } from "../../lib/constants";

export default function AnalyticsPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTasks() {
      try {
        const response = await fetch("/api/tasks");
        const data = await response.json();
        if (response.ok) {
          setTasks(data.tasks);
        }
      } finally {
        setLoading(false);
      }
    }
    fetchTasks();
  }, []);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === "done").length;
  const completionRate = totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100);

  const tasksByStatus = STATUSES.reduce((acc, status) => {
    acc[status.value] = tasks.filter((t) => t.status === status.value).length;
    return acc;
  }, {});

  const tasksByPriority = PRIORITIES.reduce((acc, priority) => {
    acc[priority] = tasks.filter((t) => t.priority === priority).length;
    return acc;
  }, {});

  const tasksByAssignee = TEAM_MEMBERS.map((member) => ({
    name: member,
    total: tasks.filter((t) => t.assignedTo === member).length,
    done: tasks.filter((t) => t.assignedTo === member && t.status === "done").length,
  }));

  const overdueTasks = tasks.filter((t) => {
    if (!t.dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(t.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate < today && t.status !== "done";
  }).length;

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
            <span className="intro-eyebrow">INSIGHTS <span className="eyebrow-line" /></span>
            <h1>Team Analytics</h1>
            <p>Get a quick overview of your team's progress and workload.</p>
          </div>
        </section>

        {loading ? (
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <p>Loading analytics...</p>
          </div>
        ) : (
          <div className="analytics-container">
            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-value">{totalTasks}</div>
                <div className="metric-label">Total Tasks</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{doneTasks}</div>
                <div className="metric-label">Completed</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{completionRate}%</div>
                <div className="metric-label">Completion Rate</div>
              </div>
              <div className="metric-card">
                <div className="metric-value" style={{ color: overdueTasks > 0 ? "#c5514b" : "#52765a" }}>
                  {overdueTasks}
                </div>
                <div className="metric-label">Overdue Tasks</div>
              </div>
            </div>

            <div className="analytics-grid">
              <div className="analytics-card">
                <h2 className="card-title">Tasks by Status</h2>
                <div className="status-breakdown">
                  {STATUSES.map((status) => (
                    <div key={status.value} className="breakdown-row">
                      <span className="breakdown-label">{status.label}</span>
                      <div className="breakdown-bar">
                        <div
                          className={`breakdown-fill fill-${status.value}`}
                          style={{
                            width: `${
                              totalTasks === 0
                                ? 0
                                : (tasksByStatus[status.value] / totalTasks) * 100
                            }%`,
                          }}
                        />
                      </div>
                      <span className="breakdown-count">{tasksByStatus[status.value]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="analytics-card">
                <h2 className="card-title">Tasks by Priority</h2>
                <div className="priority-breakdown">
                  {PRIORITIES.map((priority) => (
                    <div key={priority} className="priority-row">
                      <span className="priority-label">{priority}</span>
                      <span className="priority-count">{tasksByPriority[priority]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="analytics-card full-width">
              <h2 className="card-title">Team Workload</h2>
              <div className="workload-table">
                <div className="table-header">
                  <span>Team Member</span>
                  <span>Assigned</span>
                  <span>Completed</span>
                  <span>Progress</span>
                </div>
                {tasksByAssignee.map((member) => (
                  <div key={member.name} className="table-row">
                    <span className="member-name">{member.name}</span>
                    <span className="member-count">{member.total}</span>
                    <span className="member-count">{member.done}</span>
                    <div className="member-progress">
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${
                              member.total === 0 ? 0 : (member.done / member.total) * 100
                            }%`,
                          }}
                        />
                      </div>
                      <span className="progress-text">
                        {member.total === 0 ? "—" : `${Math.round((member.done / member.total) * 100)}%`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <footer className="board-footer">
          <span><span className="footer-sparkle">✳</span> Small steps make great work.</span>
          <span>Made for your team</span>
        </footer>
      </div>
    </main>
  );
}
