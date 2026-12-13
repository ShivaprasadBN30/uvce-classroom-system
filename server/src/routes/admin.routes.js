import { Router } from "express";
import mongoose from "mongoose";
import { authenticate, allowRoles } from "../middleware/auth.js";
import Classroom from "../models/Classroom.js";
import Occupancy from "../models/Occupancy.js";
import User from "../models/User.js";

const adminRouter = Router();
adminRouter.use(authenticate, allowRoles("admin"));

adminRouter.post("/classrooms", async (request, response, next) => {
  try {
    const { roomNumber, building, floor } = request.body || {};
    if (typeof roomNumber !== "string" || !roomNumber.trim()) {
      return response.status(400).json({ error: { message: "roomNumber is required" } });
    }
    const classroom = await Classroom.create({ roomNumber: roomNumber.trim(), building, floor });
    response.status(201).json({ classroom });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/classrooms/:id", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ error: { message: "Invalid classroom id" } });
    }
    const allowed = ["roomNumber", "building", "floor", "isActive"];
    const updates = Object.fromEntries(Object.entries(request.body || {}).filter(([key]) => allowed.includes(key)));
    if (!Object.keys(updates).length) {
      return response.status(400).json({ error: { message: "Provide roomNumber, building, floor, or isActive" } });
    }
    if (updates.isActive === false && await Occupancy.exists({ classroomId: request.params.id, active: true })) {
      return response.status(409).json({ error: { message: "Release the active occupancy before deactivating this classroom" } });
    }
    const classroom = await Classroom.findByIdAndUpdate(request.params.id, updates, { new: true, runValidators: true });
    if (!classroom) return response.status(404).json({ error: { message: "Classroom not found" } });
    response.json({ classroom });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/users", async (request, response, next) => {
  try {
    const filter = { role: { $in: ["teacher", "cr"] } };
    if (request.query.includeInactive !== "true") filter.isActive = true;
    const users = await User.find(filter).sort({ name: 1 });
    response.json({ users });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/users", async (request, response, next) => {
  try {
    const { name, email, password, role } = request.body || {};
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim()) {
      return response.status(400).json({ error: { message: "name and email are required" } });
    }
    if (!["teacher", "cr"].includes(role)) {
      return response.status(400).json({ error: { message: "role must be teacher or cr" } });
    }
    const user = new User({ name: name.trim(), email: email.trim(), role });
    user.password = password;
    await user.save();
    response.status(201).json({ user });
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/users/:id", async (request, response, next) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ error: { message: "Invalid user id" } });
    }
    const user = await User.findOne({ _id: request.params.id, role: { $in: ["teacher", "cr"] } });
    if (!user) return response.status(404).json({ error: { message: "Teacher or CR account not found" } });
    const body = request.body || {};
    if (body.name !== undefined) user.name = body.name;
    if (body.email !== undefined) user.email = body.email;
    if (body.password !== undefined) user.password = body.password;
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return response.status(400).json({ error: { message: "isActive must be a boolean" } });
      }
      if (!body.isActive && await Occupancy.exists({ occupiedBy: user.id, active: true })) {
        return response.status(409).json({ error: { message: "Release the user's active classroom before deactivating the account" } });
      }
      user.isActive = body.isActive;
    }
    await user.save();
    response.json({ user });
  } catch (error) {
    next(error);
  }
});

export default adminRouter;
