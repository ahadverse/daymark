import mongoose from "mongoose";
import { TEAM_MEMBERS } from "../lib/constants";

const commentSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true,
      index: true,
    },
    author: {
      type: String,
      enum: TEAM_MEMBERS,
      required: [true, "Author is required."],
    },
    body: {
      type: String,
      trim: true,
      required: [true, "Comment cannot be empty."],
      maxlength: [500, "Comment must be 500 characters or fewer."],
    },
  },
  { timestamps: true },
);

export default mongoose.models.Comment || mongoose.model("Comment", commentSchema);
