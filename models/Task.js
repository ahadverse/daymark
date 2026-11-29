import mongoose from "mongoose";
import {
  PRIORITIES,
  STATUSES,
  TASK_TAGS,
  TEAM_MEMBERS,
} from "../lib/constants";

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required."],
      trim: true,
      maxlength: [100, "Title must be 100 characters or fewer."],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description must be 500 characters or fewer."],
      default: "",
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      required: [true, "Priority is required."],
      default: "Medium",
    },
    tags: {
      type: [{ type: String, enum: TASK_TAGS }],
      default: [],
      validate: {
        validator: (tags) => new Set(tags).size === tags.length,
        message: "Tags cannot contain duplicates.",
      },
    },
    createdBy: {
      type: String,
      enum: TEAM_MEMBERS,
      required: [true, "Created by is required."],
    },
    assignedTo: {
      type: String,
      enum: TEAM_MEMBERS,
      required: [true, "Assigned to is required."],
    },
    status: {
      type: String,
      enum: STATUSES.map(({ value }) => value),
      default: "pending",
      required: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

export default mongoose.models.Task || mongoose.model("Task", taskSchema);
