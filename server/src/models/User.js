import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const { Schema } = mongoose;
const SALT_ROUNDS = 12;

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: [
        /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/,
        "Password hash must be a bcrypt hash",
      ],
    },
    role: {
      type: String,
      required: true,
      enum: ["admin", "teacher", "cr"],
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, returnedObject) {
        delete returnedObject.passwordHash;
        delete returnedObject.__v;
        return returnedObject;
      },
    },
  },
);

userSchema.virtual("password").set(function setPlaintextPassword(password) {
  this.$locals.plaintextPassword = password;
});

userSchema.pre("validate", async function hashPassword() {
  const password = this.$locals.plaintextPassword;
  delete this.$locals.plaintextPassword;

  if (password === undefined) return;

  if (typeof password !== "string" || password.length < 8) {
    this.invalidate("password", "Password must be at least 8 characters long");
    return;
  }

  this.passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (typeof candidatePassword !== "string" || typeof this.passwordHash !== "string") {
    return false;
  }

  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const User = mongoose.model("User", userSchema);

export default User;
