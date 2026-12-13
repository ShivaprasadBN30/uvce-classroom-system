import mongoose from "mongoose";
import env from "./env.js";

const SAFE_ERROR_NAMES = new Set([
  "Error",
  "MongooseError",
  "MongooseServerSelectionError",
  "MongoServerError",
  "MongoNetworkError",
  "MongoParseError",
  "MongoTimeoutError",
  "MongoTopologyClosedError",
]);

const SAFE_ERROR_CODES = new Set([
  "ETIMEDOUT",
  "ETIMEOUT",
  "EAI_AGAIN",
  "ENOTFOUND",
  "ESERVFAIL",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ECONNABORTED",
]);

function getMongoConnectionDiagnostic(error) {
  const causes = [error, error?.cause, error?.reason?.cause].filter(Boolean);
  const codes = causes.map((cause) => cause.code).filter((code) => code !== undefined);
  const messages = causes
    .map((cause) => cause.message)
    .filter((message) => typeof message === "string")
    .join(" ")
    .toLowerCase();

  const errorName = SAFE_ERROR_NAMES.has(error?.name) ? error.name : "UnknownError";
  const rawCode = codes[0];
  const errorCode =
    typeof rawCode === "number" && Number.isInteger(rawCode)
      ? String(rawCode)
      : SAFE_ERROR_CODES.has(rawCode)
        ? rawCode
        : "unknown";

  if (
    codes.includes(18) ||
    causes.some((cause) => cause.codeName === "AuthenticationFailed") ||
    /authentication failed|auth failed|bad auth/.test(messages)
  ) {
    return {
      errorName,
      errorCode,
      category: "AUTHENTICATION_FAILURE",
      message: "MongoDB rejected authentication. Check the configured database user and authentication database.",
    };
  }

  if (
    codes.some((code) => ["ETIMEOUT", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "ESERVFAIL"].includes(code)) &&
    /querysrv|dns|eai_again|enotfound|eservfail/.test(messages)
  ) {
    return {
      errorName,
      errorCode,
      category: "DNS_TIMEOUT",
      message: "DNS lookup failed or timed out while resolving the MongoDB host. Check DNS and network availability.",
    };
  }

  if (
    /not whitelisted|not on.*(access list|allowlist)|ip access list|network access/.test(messages) ||
    causes.some((cause) =>
      ["ECONNREFUSED", "ECONNRESET", "EHOSTUNREACH", "ENETUNREACH", "ECONNABORTED"].includes(cause.code),
    ) ||
    error?.name === "MongooseServerSelectionError"
  ) {
    return {
      errorName,
      errorCode,
      category: "NETWORK_ACCESS",
      message: "MongoDB could not be reached. Check Atlas Network Access allowlist, firewall rules, and outbound connectivity.",
    };
  }

  return {
    errorName,
    errorCode,
    category: "CONNECTION_FAILURE",
    message: "MongoDB connection failed. Check the database host and runtime network configuration.",
  };
}

export async function connectDB() {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("MongoDB connection diagnostic:", getMongoConnectionDiagnostic(error));
    throw error;
  }
}
