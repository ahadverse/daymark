import mongoose from "mongoose";
import { NextResponse, after } from "next/server";
import connectToDatabase from "../../../../lib/mongodb";
import { sendTaskAssignmentNotificationToDiscord } from "../../../../lib/discord";
import { sendTaskAssignmentNotification } from "../../../../lib/telegram";
import Comment from "../../../../models/Comment";
import Task from "../../../../models/Task";

export const runtime = "nodejs";

const editableFields = [
  "title",
  "description",
  "priority",
  "tags",
  "createdBy",
  "assignedTo",
  "status",
  "startDate",
  "dueDate",
];

function errorMessage(error) {
  if (error.name === "ValidationError") {
    return Object.values(error.errors)
      .map((item) => item.message)
      .join(" ");
  }

  return error.message || "Unable to process the task.";
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "The request body must be an object." },
        { status: 400 },
      );
    }

    const updates = Object.fromEntries(
      Object.entries(body).filter(([key]) => editableFields.includes(key)),
    );
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Provide at least one valid task field to update." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const reassigning = Object.hasOwn(updates, "assignedTo");
    const previousTask = reassigning
      ? await Task.findById(id).select("assignedTo").lean()
      : null;
    if (reassigning && !previousTask) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    const task = await Task.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).lean();

    if (!task) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    if (reassigning && task.assignedTo !== previousTask.assignedTo) {
      after(async () => {
        const notification = await sendTaskAssignmentNotification(task, "reassigned");
        if (!notification.sent && notification.configured) {
          console.error("Task reassigned, but Telegram notification failed:", notification.error);
        }
      });

      after(async () => {
        const notification = await sendTaskAssignmentNotificationToDiscord(task, "reassigned");
        if (!notification.sent && notification.configured) {
          console.error("Task reassigned, but Discord notification failed:", notification.error);
        }
      });
    }

    return NextResponse.json({ task });
  } catch (error) {
    if (error.name === "ValidationError" || error instanceof SyntaxError) {
      return NextResponse.json(
        { error: errorMessage(error) },
        { status: 400 },
      );
    }

    console.error("PATCH /api/tasks/[id] failed:", error);
    return NextResponse.json(
      { error: "Unable to update task. Please try again." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
    }

    await connectToDatabase();
    const { deletedCount } = await Task.deleteOne({ _id: id });
    if (!deletedCount) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }
    await Comment.deleteMany({ task: id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] failed:", error);
    return NextResponse.json(
      { error: "Unable to delete task. Please try again." },
      { status: 500 },
    );
  }
}
