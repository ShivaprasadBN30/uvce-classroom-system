import app from "./app.js";
import { connectDB } from "./config/db.js";
import env from "./config/env.js";
import User from "./models/User.js";
import Classroom from "./models/Classroom.js";
import Occupancy from "./models/Occupancy.js";

async function startServer() {
  try {
    await connectDB();
    await Promise.all([User.init(), Classroom.init(), Occupancy.init()]);

    const server = app.listen(env.PORT, () => {
      console.log(`Server listening on port ${env.PORT}`);
    });

    server.on("error", (error) => {
      console.error("Failed to start server:", error.message);
      process.exitCode = 1;
    });
  } catch {
    // Avoid printing connection details that may contain credentials.
    console.error("Failed to connect to MongoDB. Check that MongoDB is running and MONGODB_URI is valid.");
    process.exitCode = 1;
  }
}

startServer();
