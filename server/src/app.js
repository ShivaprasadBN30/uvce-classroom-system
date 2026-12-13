import cors from "cors";
import express from "express";
import helmet from "helmet";
import env from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import healthRouter from "./routes/health.routes.js";
import authRouter from "./routes/auth.routes.js";
import classroomRouter from "./routes/classroom.routes.js";
import occupancyRouter from "./routes/occupancy.routes.js";
import adminRouter from "./routes/admin.routes.js";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json());

app.use("/api/v1/health", healthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/classrooms", classroomRouter);
app.use("/api/v1/occupancies", occupancyRouter);
app.use("/api/v1/admin", adminRouter);

app.use((_request, _response, next) => {
  const error = new Error("Route not found");
  error.status = 404;
  next(error);
});

app.use(errorHandler);

export default app;
