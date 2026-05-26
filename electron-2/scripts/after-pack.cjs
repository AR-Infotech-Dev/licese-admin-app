const fs = require("fs");
const path = require("path");

function copyRecursive(source, target) {
  if (!fs.existsSync(source)) return;

  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(target, { recursive: true });
    for (const entry of fs.readdirSync(source)) {
      copyRecursive(path.join(source, entry), path.join(target, entry));
    }
    return;
  }

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

module.exports = async function afterPack(context) {
  const projectRoot = path.resolve(context.packager.projectDir, "..");
  const backendModules = path.join(projectRoot, "backend", "node_modules");
  const packagedBackend = path.join(context.appOutDir, "resources", "backend");
  const packagedModules = path.join(packagedBackend, "node_modules");

  if (!fs.existsSync(backendModules)) {
    throw new Error(`Backend node_modules not found at ${backendModules}. Run npm install in backend before building.`);
  }

  if (!fs.existsSync(packagedBackend)) {
    throw new Error(`Packaged backend not found at ${packagedBackend}. Check electron-builder extraResources.`);
  }

  if (!fs.existsSync(packagedModules)) {
    copyRecursive(backendModules, packagedModules);
  }
};
