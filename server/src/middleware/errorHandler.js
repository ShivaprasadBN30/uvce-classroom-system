export function errorHandler(error, _request, response, _next) {
  if (error.code === 11000) {
    error.status = 409;
    error.message = "A record with that unique value already exists";
  } else if (error.name === "ValidationError") {
    error.status = 400;
  } else if (error.name === "CastError") {
    error.status = 400;
  }
  const requestedStatus = Number(error.status ?? error.statusCode);
  const status =
    Number.isInteger(requestedStatus) && requestedStatus >= 400 && requestedStatus <= 599
      ? requestedStatus
      : 500;
  const message =
    status >= 500 && process.env.NODE_ENV === "production"
      ? "Internal server error"
      : error.message || "Internal server error";

  if (status >= 500) {
    console.error(error);
  }

  response.status(status).json({
    error: {
      message,
    },
  });
}
