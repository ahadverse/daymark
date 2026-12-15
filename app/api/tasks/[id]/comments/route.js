import mongoose from "mongoose";
import { NextResponse, after } from "next/server";
import connectToDatabase from "../../../../../lib/mongodb";
import { sendTaskCommentNotificationToDiscord } from "../../../../../lib/discord";
import { sendTaskCommentNotification } from "../../../../../lib/telegram";
import Task from "../../../../../models/Task";
import Comment from "../../../../../models/Comment";

export const runtime = "nodejs";

function validationMessage(error) {
  if (error.name === "ValidationError") {
    return Object.values(error.errors)
      .map((item) => item.message)
      .join(" ");
  }

  return error.message || "Unable to process the comment.";
}

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
    }

    await connectToDatabase();
    const comments = await Comment.find({ task: id })
      .sort({ createdAt: 1 })
      .lean();
    return NextResponse.json({ comments });
  } catch (error) {
    console.error("GET /api/tasks/[id]/comments failed:", error);
    return NextResponse.json(
      { error: "Unable to load comments. Please try again." },
      { status: 500 },
    );
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid task ID." }, { status: 400 });
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "The request body must be a comment object." },
        { status: 400 },
      );
    }

    await connectToDatabase();
    const task = await Task.findById(id).lean();
    if (!task) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }

    const comment = await Comment.create({
      task: id,
      author: body.author,
      body: typeof body.body === "string" ? body.body : "",
    });

    after(async () => {
      const notification = await sendTaskCommentNotification(task, comment);
      if (!notification.sent && notification.configured) {
        console.error("Comment saved, but Telegram notification failed:", notification.error);
      }
    });

    after(async () => {
      const notification = await sendTaskCommentNotificationToDiscord(task, comment);
      if (!notification.sent && notification.configured) {
        console.error("Comment saved, but Discord notification failed:", notification.error);
      }
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    if (error.name === "ValidationError" || error instanceof SyntaxError) {
      return NextResponse.json(
        { error: validationMessage(error) },
        { status: 400 },
      );
    }

    console.error("POST /api/tasks/[id]/comments failed:", error);
    return NextResponse.json(
      { error: "Unable to add comment. Please try again." },
      { status: 500 },
    );
  }
}
