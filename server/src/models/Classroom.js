import mongoose from "mongoose";

const { Schema } = mongoose;

const classroomSchema = new Schema(
  {
    roomNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    building: {
      type: String,
      trim: true,
    },
    floor: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const Classroom = mongoose.model("Classroom", classroomSchema);

export default Classroom;
