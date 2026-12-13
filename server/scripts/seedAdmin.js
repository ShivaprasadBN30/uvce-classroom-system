import mongoose from "mongoose";
import { connectDB } from "../src/config/db.js";
import User from "../src/models/User.js";
import "../src/config/env.js";

async function seedAdmin() {
  try {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password || password.length < 8) {
      console.error(
        "Set ADMIN_NAME, ADMIN_EMAIL, and an ADMIN_PASSWORD of at least 8 characters.",
      );
      process.exitCode = 1;
      return;
    }

    await connectDB();
    await User.init();

    if (await User.exists({ role: "admin" })) {
      console.log("An admin already exists; no admin was created.");
      return;
    }

    await User.create({
      name,
      email,
      password,
      role: "admin",
      isActive: true,
    });

    console.log("Admin seed completed.");
  } catch {
    console.error("Admin seed failed. Check the configuration and database connection.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmin();
