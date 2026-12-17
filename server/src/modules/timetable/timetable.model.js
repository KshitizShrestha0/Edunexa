import mongoose from "mongoose";

const timetableSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    teacher: {
      type: String,
      trim: true,
      default: ""
    },
    day: {
      type: String,
      required: true,
      enum: [
        "Monday", "Tuesday", "Wednesday",
        "Thursday", "Friday", "Saturday", "Sunday"
      ]
    },
    startTime: {
      type: String,
      required: true
    },
    endTime: {
      type: String,
      required: true
    },
    room: {
      type: String,
      default: ""
    },
    color: {
      type: String,
      default: "#0D9488"
    }
  },
  { timestamps: true }
);

timetableSchema.index({ user: 1, day: 1, startTime: 1 });

export default mongoose.model("Timetable", timetableSchema);
