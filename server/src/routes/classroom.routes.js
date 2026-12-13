import { Router } from "express";
import mongoose from "mongoose";
import Classroom from "../models/Classroom.js";
import Occupancy from "../models/Occupancy.js";

const classroomRouter = Router();

classroomRouter.get("/", async (_request, response, next) => {
  try {
    const classrooms = await Classroom.find({ isActive: true }).sort({ roomNumber: 1 }).lean();
    const active = await Occupancy.find({ active: true })
      .populate("occupiedBy", "name role")
      .lean();
    const byRoom = new Map(active.map((item) => [String(item.classroomId), item]));
    response.json({ classrooms: classrooms.map((room) => ({ ...room, occupancy: byRoom.get(String(room._id)) || null })) });
  } catch (error) {
    next(error);
  }
});

classroomRouter.get("/:id/history", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ error: { message: "Invalid classroom id" } });
    }
    const classroom = await Classroom.findById(request.params.id);
    if (!classroom) return response.status(404).json({ error: { message: "Classroom not found" } });
    const history = await Occupancy.find({ classroomId: classroom.id })
      .sort({ startedAt: -1 })
      .populate("occupiedBy", "name role")
      .populate("endedBy", "name role");
    response.json({ history });
  } catch (error) {
    next(error);
  }
});

export default classroomRouter;
