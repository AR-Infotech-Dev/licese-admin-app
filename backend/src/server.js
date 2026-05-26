require("dotenv").config();

const cors = require("cors");
const express = require("express");

const activationRequestsRouter = require("./routes/activationRequests");
const customersRouter = require("./routes/customers");
const dashboardRouter = require("./routes/dashboard");
const licensesRouter = require("./routes/licenses");
const partnersRouter = require("./routes/partners");
const { sendError } = require("./errors");
const { startEmailWatcher } = require("./services/imapWatcher");

const app = express();
const port = Number(process.env.PORT || 4000);
const corsOrigins = String(process.env.CORS_ORIGIN || "*")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const defaultDevOrigins = [
  "http://localhost:5101",
  "http://127.0.0.1:5101",
  "http://192.168.1.5:5101",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];
const isLocalhostOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin || "");
function isAllowedOrigin(origin) {
  return (
    !origin ||
    corsOrigins.includes("*") ||
    corsOrigins.includes(origin) ||
    defaultDevOrigins.includes(origin) ||
    isLocalhostOrigin(origin)
  );
}

function applyCorsHeaders(req, res, next) {
  const origin = req.headers.origin;

  if (isAllowedOrigin(origin)) {
    res.header("Access-Control-Allow-Origin", origin || "*");
    res.header("Vary", "Origin");
  }

  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    req.headers["access-control-request-headers"] || "Content-Type, Authorization"
  );
  res.header("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
}

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

app.use(applyCorsHeaders);
app.use(cors(corsOptions));
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "license-admin-backend" });
});

app.use("/api/dashboard", dashboardRouter);
app.use("/api/partners", partnersRouter);
app.use("/api/customers", customersRouter);
app.use("/api/activation-requests", activationRequestsRouter);
app.use("/api/licenses", licensesRouter);

app.use(sendError);

function startServer(customPort = port) {
  const server = app.listen(customPort, () => {
    console.log(`License admin backend running on port ${customPort}`);
    startEmailWatcher();
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.warn(`License admin backend port ${customPort} is already in use.`);
      return;
    }
    throw error;
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  startServer,
};
