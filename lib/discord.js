function escapeMarkdown(value) {
  return String(value ?? "").replace(/[\\_*~|`>]/g, (character) => `\\${character}`);
}

function limitMessage(content) {
  const characters = Array.from(content);
  return characters.length <= 2000
    ? content
    : `${characters.slice(0, 1997).join("")}...`;
}

function assignmentMessage(task, event) {
  const lines = [
    event === "reassigned" ? "🔄 **Task reassigned**" : "🆕 **New task assigned**",
    "",
    `📝 **${escapeMarkdown(task.title)}**`,
    `👤 **Assigned to:** ${escapeMarkdown(task.assignedTo)}`,
    `🏷️ **Priority:** ${escapeMarkdown(task.priority)}`,
    `🧑‍💻 **Created by:** ${escapeMarkdown(task.createdBy)}`,
  ];

  if (task.tags?.length) {
    lines.push(`🏷️ **Tags:** ${task.tags.map(escapeMarkdown).join(" · ")}`);
  }

  if (task.description) {
    lines.push(`💬 **Description:** ${escapeMarkdown(task.description)}`);
  }

  return limitMessage(lines.join("\n"));
}

function commentMessage(task, comment) {
  return limitMessage([
    "💬 **New comment**",
    "",
    `📝 **Task:** ${escapeMarkdown(task.title)}`,
    `🗣️ **By:** ${escapeMarkdown(comment.author)}`,
    `✉️ ${escapeMarkdown(comment.body)}`,
  ].join("\n"));
}

async function sendDiscordMessage(content) {
  const token = process.env.DISCORD_BOT_TOKEN;
  const channelId = process.env.DISCORD_CHANNEL_ID;

  if (!token || !channelId) {
    return {
      sent: false,
      configured: false,
      error: "Add DISCORD_BOT_TOKEN and DISCORD_CHANNEL_ID to .env.local.",
    };
  }

  if (!/^\d+$/.test(channelId)) {
    return {
      sent: false,
      configured: true,
      error: "DISCORD_CHANNEL_ID must be a numeric Discord channel ID.",
    };
  }

  let response;
  try {
    response = await fetch(
      `https://discord.com/api/v10/channels/${channelId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bot ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content,
          allowed_mentions: { parse: [] },
        }),
        signal: AbortSignal.timeout(8000),
      },
    );
  } catch {
    return {
      sent: false,
      configured: true,
      error: "Discord could not be reached; the notification was not confirmed.",
    };
  }

  if (!response.ok) {
    let error = `Discord rejected the notification (HTTP ${response.status}).`;
    try {
      const result = await response.json();
      error = result.message || error;
    } catch {
      // Keep the HTTP status when Discord does not return a JSON error.
    }

    return { sent: false, configured: true, error };
  }

  return { sent: true, configured: true };
}

export function sendTaskAssignmentNotificationToDiscord(task, event) {
  return sendDiscordMessage(assignmentMessage(task, event));
}

export function sendTaskCommentNotificationToDiscord(task, comment) {
  return sendDiscordMessage(commentMessage(task, comment));
}
