import { Router } from "express";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";

const authRouter = Router();

authRouter.post("/login", async (request, response, next) => {
  try {
    const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
    const password = request.body?.password;
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !user.isActive || !(await user.comparePassword(password))) {
      return response.status(401).json({ error: { message: "Invalid email or password" } });
    }
    if (!env.JWT_SECRET) {
      return response.status(503).json({ error: { message: "Authentication is not configured" } });
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "8h" });
    response.json({ token, user });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", authenticate, (request, response) => {
  response.json({ user: request.user });
});

export default authRouter;
