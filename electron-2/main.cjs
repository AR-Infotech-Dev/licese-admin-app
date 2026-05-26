const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const isDev = !app.isPackaged;
let mainWindow;
let splashWindow;
let backendServer;

function writeLog(message, error) {
  try {
    const logPath = path.join(app.getPath("userData"), "main.log");
    const detail = error?.stack || error?.message || "";
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.appendFileSync(logPath, `[${new Date().toISOString()}] ${message}${detail ? `\n${detail}` : ""}\n`);
  } catch {
    // Ignore logging failures during early app startup.
  }
}

function readEnvFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return {};

  const env = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...valueParts] = trimmed.split("=");
    env[key.trim()] = valueParts.join("=").trim().replace(/^["']|["']$/g, "");
  }
  return env;
}

function getRuntimeConfig() {
  const possibleEnvPaths = [
    path.join(__dirname, ".env"),
    path.join(__dirname, "../.env"),
    path.join(process.resourcesPath || "", ".env"),
    path.join(app.getPath("userData"), ".env"),
    path.join(path.dirname(app.getPath("exe")), ".env"),
  ];
  const envPath = possibleEnvPaths.find((candidate) => candidate && fs.existsSync(candidate));
  const env = {
    ...process.env,
    ...readEnvFile(envPath),
  };

  return {
    apiBaseUrl: env.API_BASE_URL || env.VITE_API_BASE_URL || "http://localhost:4000/api",
    backendPort: Number(env.BACKEND_PORT || env.PORT || 4101),
  };
}

function getBackendBasePath() {
  return isDev
    ? path.resolve(__dirname, "../backend")
    : path.join(process.resourcesPath, "backend");
}

function configureBundledBackend(runtimeConfig) {
  const backendBasePath = getBackendBasePath();
  const backendEnv = readEnvFile(path.join(backendBasePath, ".env"));
  const electronEnv = readEnvFile(
    [
      path.join(__dirname, ".env"),
      path.join(process.resourcesPath || "", ".env"),
      path.join(app.getPath("userData"), ".env"),
      path.join(path.dirname(app.getPath("exe")), ".env"),
    ].find((candidate) => candidate && fs.existsSync(candidate))
  );

  Object.assign(process.env, backendEnv, electronEnv, {
    PORT: String(runtimeConfig.backendPort),
    CORS_ORIGIN: "*",
  });

  if (!process.env.PRIVATE_KEY_PATH) {
    const packagedKeyPath = path.join(process.resourcesPath || "", "keys", "private.pem");
    process.env.PRIVATE_KEY_PATH = isDev ? "keys/private.pem" : packagedKeyPath;
  }
}

function startBundledBackend(runtimeConfig) {
  if (backendServer) return;

  configureBundledBackend(runtimeConfig);

  const backendEntry = path.join(getBackendBasePath(), "src", "server.js");
  if (!fs.existsSync(backendEntry)) {
    writeLog(`Bundled backend not found: ${backendEntry}`);
    return;
  }

  try {
    const backend = require(backendEntry);
    backendServer = backend.startServer(runtimeConfig.backendPort);
  } catch (error) {
    writeLog("Unable to start bundled backend", error);
    console.error("Unable to start bundled backend", error);
  }
}

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 520,
    height: 320,
    frame: false,
    resizable: false,
    show: false,
    backgroundColor: "#0f172a",
  });

  splashWindow.loadFile(path.join(__dirname, "splash.html"));
  splashWindow.once("ready-to-show", () => splashWindow.show());
}

function createMainWindow() {
  const runtimeConfig = getRuntimeConfig();
  startBundledBackend(runtimeConfig);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    backgroundColor: "#f4f7fb",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      additionalArguments: [`--api-base-url=${runtimeConfig.apiBaseUrl}`],
    },
  });

  if (isDev) {
    mainWindow.loadURL("http://localhost:5101");
  } else {
    mainWindow.loadFile(path.join(process.resourcesPath, "frontend/dist/index.html"));
  }

  mainWindow.once("ready-to-show", () => {
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
    mainWindow.show();
  });
}

app.whenReady().then(() => {
  createSplashWindow();
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (backendServer) {
    backendServer.close();
    backendServer = null;
  }
  if (process.platform !== "darwin") app.quit();
});
