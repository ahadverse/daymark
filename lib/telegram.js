function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const PRIORITY_ICONS = {
  Low: "⚪",
  Medium: "🔵",
  High: "🟠",
  Urgent: "🔴",
};

const TAG_ICONS = {
  Bug: "🐞",
  Feature: "✨",
  Design: "🎨",
  Improvement: "📈",
  Research: "🔎",
  Docs: "📄",
};

function assignmentMessage(task, event) {
  const heading = event === "reassigned"
    ? "🔄 <b>Task reassigned</b>"
    : "🆕 <b>New task assigned</b>";
  const lines = [
    heading,
    "",
    `📝 <b>${escapeHtml(task.title)}</b>`,
    `👤 <b>Assigned to:</b> ${escapeHtml(task.assignedTo)}`,
    `${PRIORITY_ICONS[task.priority] || "🏷️"} <b>Priority:</b> ${escapeHtml(task.priority)}`,
    `🧑‍💻 <b>Created by:</b> ${escapeHtml(task.createdBy)}`,
  ];

  if (task.tags?.length) {
    const tags = task.tags
      .map((tag) => `${TAG_ICONS[tag] || "🏷️"} ${escapeHtml(tag)}`)
      .join(" · ");
    lines.push(`🏷️ <b>Tags:</b> ${tags}`);
  }

  if (task.description) {
    lines.push(`💬 <b>Description:</b> ${escapeHtml(task.description)}`);
  }

  return lines.join("\n");
}

export async function sendTaskAssignmentNotification(task, event) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return {
      sent: false,
      configured: false,
      error: "Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to .env.local.",
    };
  }

  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: assignmentMessage(task, event),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return {
      sent: false,
      configured: true,
      error: "Telegram could not be reached; the task was saved, but its notification was not confirmed.",
    };
  }

  let result;
  try {
    result = await response.json();
  } catch {
    return {
      sent: false,
      configured: true,
      error: "Telegram returned an unreadable response; notification delivery was not confirmed.",
    };
  }

  if (!response.ok || !result.ok) {
    return {
      sent: false,
      configured: true,
      error: result.description || "Telegram rejected the notification.",
    };
  }

  return { sent: true, configured: true };
}

function commentMessage(task, comment) {
  return [
    "💬 <b>New comment</b>",
    "",
    `📝 <b>Task:</b> ${escapeHtml(task.title)}`,
    `🗣️ <b>By:</b> ${escapeHtml(comment.author)}`,
    `✉️ ${escapeHtml(comment.body)}`,
  ].join("\n");
}

export async function sendTaskCommentNotification(task, comment) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return {
      sent: false,
      configured: false,
      error: "Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to .env.local.",
    };
  }

  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: commentMessage(task, comment),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return {
      sent: false,
      configured: true,
      error: "Telegram could not be reached; the comment was saved, but its notification was not confirmed.",
    };
  }

  let result;
  try {
    result = await response.json();
  } catch {
    return {
      sent: false,
      configured: true,
      error: "Telegram returned an unreadable response; notification delivery was not confirmed.",
    };
  }

  if (!response.ok || !result.ok) {
    return {
      sent: false,
      configured: true,
      error: result.description || "Telegram rejected the notification.",
    };
  }

  return { sent: true, configured: true };
}
