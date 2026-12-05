"use strict";

const { app, BrowserWindow, dialog, Menu, screen, session } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const game = app.isPackaged ? path.join(process.resourcesPath, "game") : path.join(__dirname, "bundle");
const rootURL = pathToFileURL(game + path.sep).href;
const startPage = path.join(game, "index.html");
const modes = new Set(["window", "fullscreen", "borderless"]);
const lowEffects = `
  header::before, body > nav .grp + .grp::before { filter: none !important; }
  body > nav button .ic, .jgCard img { filter: none !important; }
  body > nav button[aria-current=page] .ic, .jgShoot { animation: none !important; }
  body > nav button, body > nav button .ic { transition: none !important; }
  .jgPan, .jgMb { box-shadow: var(--px3) !important; }
`;

function settingsPath() {
  return path.join(app.getPath("userData"), "display-settings.json");
}

function readSettings() {
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(settingsPath(), "utf8")) || {};
  } catch (error) {
    if (error.code !== "ENOENT") console.warn("No se pudieron leer los ajustes:", error.message);
  }
  return {
    mode: modes.has(saved.mode) ? saved.mode : "window",
    muted: saved.muted === true,
    lowEffects: saved.lowEffects === true,
    zoom: Number.isFinite(saved.zoom) ? Math.min(1.5, Math.max(.65, saved.zoom)) : 1,
    size: saved.size && Number.isFinite(saved.size.width) && Number.isFinite(saved.size.height)
      ? { width: saved.size.width, height: saved.size.height } : null,
  };
}

function saveSettings(settings) {
  const file = settingsPath();
  const temp = file + ".tmp";
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(temp, JSON.stringify(settings, null, 2), { mode: 0o600 });
    fs.renameSync(temp, file);
  } catch (error) {
    console.warn("No se pudieron guardar los ajustes:", error.message);
  }
}

function openGame() {
  const settings = readSettings();
  const localSession = session.fromPartition("persist:pokesoccer-offline");
  localSession.webRequest.onBeforeRequest((request, respond) => {
    const url = new URL(request.url);
    const localAsset = url.protocol === "file:" && url.href.startsWith(rootURL);
    respond({ cancel: !localAsset && !["data:", "blob:"].includes(url.protocol) });
  });
  localSession.setPermissionRequestHandler((_contents, _permission, respond) => respond(false));
  localSession.setPermissionCheckHandler(() => false);

  const display = screen.getPrimaryDisplay();
  const borderless = settings.mode === "borderless";
  const area = display.workArea;
  const minWidth = Math.min(560, area.width);
  const minHeight = Math.min(360, area.height);
  const geometry = borderless ? display.bounds : {
    width: Math.min(area.width, Math.max(minWidth, settings.size?.width ?? 1280)),
    height: Math.min(area.height, Math.max(minHeight, settings.size?.height ?? 800)),
  };
  const window = new BrowserWindow({
    title: "PokéSoccer Offline",
    ...geometry,
    show: false,
    frame: !borderless,
    fullscreen: settings.mode === "fullscreen",
    resizable: !borderless,
    minWidth,
    minHeight,
    autoHideMenuBar: true,
    backgroundColor: "#14291e",
    webPreferences: {
      session: localSession,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: true,
    },
  });
  const contents = window.webContents;
  let effectsKey;
  let effectsUpdate = Promise.resolve();
  let displaying = false;

  function applyEffects() {
    effectsUpdate = effectsUpdate.then(async () => {
      if (!displaying || contents.isDestroyed()) return;
      if (effectsKey) {
        await contents.removeInsertedCSS(effectsKey);
        effectsKey = undefined;
      }
      if (settings.lowEffects) effectsKey = await contents.insertCSS(lowEffects);
    }).catch(error => console.warn("No se pudieron aplicar los efectos:", error.message));
  }

  function adjustZoom(value) {
    settings.zoom = Math.round(Math.min(1.5, Math.max(.65, value)) * 100) / 100;
    contents.setZoomFactor(settings.zoom);
    saveSettings(settings);
  }

  function setMode(mode) {
    settings.mode = mode;
    saveSettings(settings);
    if (borderless !== (mode === "borderless")) {
      dialog.showMessageBox(window, {
        type: "info",
        message: "El cambio de bordes se aplicará al cerrar y volver a abrir PokéSoccer.",
      }).catch(console.warn);
      return;
    }
    if (!borderless) window.setFullScreen(mode === "fullscreen");
  }

  function showSettings() {
    Menu.buildFromTemplate([
      { label: "Modo ventana", type: "radio", checked: settings.mode === "window", click: () => setMode("window") },
      { label: "Pantalla completa", type: "radio", checked: settings.mode === "fullscreen", click: () => setMode("fullscreen") },
      { label: "Sin bordes", type: "radio", checked: settings.mode === "borderless", click: () => setMode("borderless") },
      { type: "separator" },
      { label: "Aumentar escala", click: () => adjustZoom(settings.zoom + .1) },
      { label: "Reducir escala", click: () => adjustZoom(settings.zoom - .1) },
      { label: "Restaurar escala", click: () => adjustZoom(1) },
      { label: "Reducir efectos gráficos", type: "checkbox", checked: settings.lowEffects,
        click: item => { settings.lowEffects = item.checked; saveSettings(settings); applyEffects(); } },
      { label: "Silenciar juego", type: "checkbox", checked: settings.muted,
        click: item => { settings.muted = item.checked; contents.setAudioMuted(item.checked); saveSettings(settings); } },
      { type: "separator" },
      { label: "Cerrar PokéSoccer", click: () => window.close() },
    ]).popup({ window });
  }

  contents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown" || input.isAutoRepeat) return;
    if (input.key === "F10") {
      event.preventDefault();
      showSettings();
    } else if (input.key === "F11") {
      event.preventDefault();
      setMode(window.isFullScreen() ? "window" : "fullscreen");
    } else if ((input.control || input.meta) && ["+", "=", "-", "0"].includes(input.key)) {
      event.preventDefault();
      adjustZoom(input.key === "0" ? 1 : settings.zoom + (input.key === "-" ? -.1 : .1));
    }
  });
  window.on("close", () => {
    if (!borderless) {
      const { width, height } = window.getNormalBounds();
      settings.size = { width, height };
    }
    saveSettings(settings);
  });
  contents.setAudioMuted(settings.muted);
  contents.on("did-finish-load", () => {
    displaying = true;
    effectsKey = undefined;
    contents.setZoomFactor(settings.zoom);
    applyEffects();
  });
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", event => event.preventDefault());
  contents.on("will-redirect", event => event.preventDefault());
  window.once("ready-to-show", () => window.show());
  window.loadFile(startPage).catch(error => {
    dialog.showErrorBox("PokéSoccer Offline", error.message);
    app.exit(1);
  });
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
    if (!fs.existsSync(startPage)) {
      dialog.showErrorBox("PokéSoccer Offline", "El paquete está incompleto. Falta index.html.");
      app.exit(1);
      return;
    }
    if (process.platform !== "darwin") Menu.setApplicationMenu(null);
    else Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }]));
    openGame();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) openGame();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
