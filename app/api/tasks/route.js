import { NextResponse, after } from "next/server";
import connectToDatabase from "../../../lib/mongodb";
import { sendTaskAssignmentNotificationToDiscord } from "../../../lib/discord";
import { sendTaskAssignmentNotification } from "../../../lib/telegram";
import Task from "../../../models/Task";

export const runtime = "nodejs";

function validationMessage(error) {
  if (error.name === "ValidationError") {
    return Object.values(error.errors)
      .map((item) => item.message)
      .join(" ");
  }

  return error.message || "Unable to process the task.";
}

export async function GET() {
  try {
    await connectToDatabase();
    const tasks = await Task.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ tasks });
  } catch (error) {
    console.error("GET /api/tasks failed:", error);
    return NextResponse.json(
      { error: "Unable to load tasks. Check the database connection and try again." },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "The request body must be a task object." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const task = await Task.create({
      title: body.title,
      description: body.description,
      priority: body.priority,
      tags: body.tags,
      createdBy: body.createdBy,
      assignedTo: body.assignedTo,
      startDate: body.startDate,
      dueDate: body.dueDate,
    });

    after(async () => {
      const notification = await sendTaskAssignmentNotification(task, "created");
      if (!notification.sent && notification.configured) {
        console.error("Task created, but Telegram notification failed:", notification.error);
      }
    });

    after(async () => {
      const notification = await sendTaskAssignmentNotificationToDiscord(task, "created");
      if (!notification.sent && notification.configured) {
        console.error("Task created, but Discord notification failed:", notification.error);
      }
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    if (error.name === "ValidationError" || error instanceof SyntaxError) {
      return NextResponse.json(
        { error: validationMessage(error) },
        { status: 400 },
      );
    }

    console.error("POST /api/tasks failed:", error);
    return NextResponse.json(
      { error: "Unable to create task. Please try again." },
      { status: 500 },
    );
  }
}
