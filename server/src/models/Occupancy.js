import mongoose from "mongoose";

const { Schema } = mongoose;

const occupancySchema = new Schema(
  {
    classroomId: {
      type: Schema.Types.ObjectId,
      ref: "Classroom",
      required: true,
    },
    occupiedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    occupantRole: {
      type: String,
      required: true,
      enum: ["teacher", "cr"],
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
    expectedEndAt: {
      type: Date,
      required: true,
      validate: {
        validator(value) {
          return value instanceof Date && value.getTime() > Date.now();
        },
        message: "Expected end time must be in the future",
      },
    },
    active: {
      type: Boolean,
      default: true,
    },
    endedAt: {
      type: Date,
    },
    endedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  },
);

occupancySchema.index(
  { classroomId: 1 },
  {
    unique: true,
    partialFilterExpression: { active: true },
    name: "one_active_occupancy_per_classroom",
  },
);

occupancySchema.index(
  { occupiedBy: 1 },
  {
    unique: true,
    partialFilterExpression: { active: true, occupantRole: "cr" },
    name: "one_active_occupancy_per_cr",
  },
);

const Occupancy = mongoose.model("Occupancy", occupancySchema);

export default Occupancy;
