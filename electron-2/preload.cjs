const { contextBridge } = require("electron");

function getArgValue(prefix) {
  const argument = process.argv.find((value) => value.startsWith(prefix));
  return argument ? argument.slice(prefix.length) : "";
}

contextBridge.exposeInMainWorld(
  "__LICENSE_ADMIN_API_BASE_URL__",
  getArgValue("--api-base-url=") || "http://localhost:4000/api"
);
