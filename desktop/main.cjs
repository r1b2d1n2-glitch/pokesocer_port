"use strict";

const { app, BrowserWindow, dialog, session } = require("electron");
const { existsSync } = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const game = app.isPackaged ? path.join(process.resourcesPath, "game") : path.join(__dirname, "bundle");
const rootURL = pathToFileURL(game + path.sep).href;
const startPage = path.join(game, "index.html");

function openGame() {
  const localSession = session.fromPartition("persist:pokesoccer-offline");
  // The included client runs locally and cannot contact external services.
  localSession.webRequest.onBeforeRequest((request, respond) => {
    const url = new URL(request.url);
    const localAsset = url.protocol === "file:" && url.href.startsWith(rootURL);
    respond({ cancel: !localAsset && !["data:", "blob:"].includes(url.protocol) });
  });
  localSession.setPermissionRequestHandler((_contents, _permission, respond) => respond(false));
  localSession.setPermissionCheckHandler(() => false);

  const window = new BrowserWindow({
    title: "PokéSoccer Offline",
    width: 1280,
    height: 800,
    minWidth: 720,
    minHeight: 540,
    autoHideMenuBar: true,
    backgroundColor: "#14291e",
    webPreferences: {
      session: localSession,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", event => event.preventDefault());
  window.webContents.on("will-redirect", event => event.preventDefault());
  window.loadFile(startPage).catch(error => {
    dialog.showErrorBox("PokéSoccer Offline", error.message);
    app.exit(1);
  });
  return window;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [window] = BrowserWindow.getAllWindows();
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.whenReady().then(() => {
    if (!existsSync(startPage)) {
      dialog.showErrorBox("PokéSoccer Offline", "El paquete está incompleto. Falta index.html.");
      app.exit(1);
      return;
    }
    openGame();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) openGame();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
