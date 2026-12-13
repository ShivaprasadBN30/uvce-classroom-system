import { Router } from "express";
import mongoose from "mongoose";
import { authenticate, allowRoles } from "../middleware/auth.js";
import Classroom from "../models/Classroom.js";
import Occupancy from "../models/Occupancy.js";

const occupancyRouter = Router();
occupancyRouter.use(authenticate);

occupancyRouter.post("/", allowRoles("teacher", "cr"), async (request, response, next) => {
  try {
    const { classroomId, subject, branch, expectedEndAt } = request.body || {};
    if (!mongoose.isValidObjectId(classroomId)) {
      return response.status(400).json({ error: { message: "A valid classroomId is required" } });
    }
    if (typeof subject !== "string" || !subject.trim() || typeof branch !== "string" || !branch.trim()) {
      return response.status(400).json({ error: { message: "Subject and branch are required" } });
    }
    const endTime = new Date(expectedEndAt);
    if (!expectedEndAt || Number.isNaN(endTime.getTime()) || endTime <= new Date()) {
      return response.status(400).json({ error: { message: "expectedEndAt must be a future date and time" } });
    }
    const classroom = await Classroom.findOne({ _id: classroomId, isActive: true });
    if (!classroom) return response.status(404).json({ error: { message: "Active classroom not found" } });
    const occupancy = await Occupancy.create({
      classroomId: classroom.id,
      occupiedBy: request.user.id,
      occupantRole: request.user.role,
      subject: subject.trim(),
      branch: branch.trim(),
      expectedEndAt: endTime,
    });
    response.status(201).json({ occupancy });
  } catch (error) {
    next(error);
  }
});

occupancyRouter.patch("/:id/release", allowRoles("teacher", "cr", "admin"), async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ error: { message: "Invalid occupancy id" } });
    }
    const filter = { _id: request.params.id, active: true };
    if (request.user.role !== "admin") filter.occupiedBy = request.user.id;

    const occupancy = await Occupancy.findOneAndUpdate(
      filter,
      { $set: { active: false, endedAt: new Date(), endedBy: request.user.id } },
      { new: true, runValidators: true },
    );
    if (!occupancy) {
      const exists = await Occupancy.exists({ _id: request.params.id, active: true });
      const error = new Error(exists ? "Only the person occupying this classroom can release it" : "Active occupancy not found");
      error.status = exists ? 403 : 404;
      throw error;
    }
    response.json({ occupancy });
  } catch (error) {
    next(error);
  }
});

export default occupancyRouter;
