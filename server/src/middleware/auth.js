import jwt from "jsonwebtoken";
import env from "../config/env.js";
import User from "../models/User.js";

export async function authenticate(request, _response, next) {
  try {
    const header = request.get("authorization") || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      const error = new Error("Authentication required");
      error.status = 401;
      throw error;
    }
    if (!env.JWT_SECRET) {
      const error = new Error("Authentication is not configured");
      error.status = 503;
      throw error;
    }
    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      const error = new Error("Account is unavailable");
      error.status = 401;
      throw error;
    }
    request.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      error.status = 401;
      error.message = "Invalid or expired authentication token";
    }
    next(error);
  }
}

export function allowRoles(...roles) {
  return (request, _response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      const error = new Error("You do not have permission to perform this action");
      error.status = 403;
      return next(error);
    }
    next();
  };
}
