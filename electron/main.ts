// electron/main.ts - Electron main process with single-instance lock and database init
if (typeof (globalThis as any).__dirname === 'undefined') {
  (globalThis as any).__dirname = process.cwd();
  (globalThis as any).__filename = process.cwd();
}

import { app, BrowserWindow, shell, session, ipcMain, dialog, protocol, net } from 'electron';
import path from 'path';
import fs from 'fs';
import { pathToFileURL } from 'url';
import log from 'electron-log';
import { buildApplicationMenu, type AppMenuState } from './menu';

// Register zia-media:// as a privileged scheme before app.ready so local product images load offline in dev & prod
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'zia-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

// In development, store userData and logs in workspace directory for isolation and portability
if (!app.isPackaged) {
  const localUserData = path.join(process.cwd(), '.user_data');
  if (!fs.existsSync(localUserData)) {
    try { fs.mkdirSync(localUserData, { recursive: true }); } catch {}
  }
  try {
    app.setPath('userData', localUserData);
    log.transports.file.resolvePathFn = () => path.join(localUserData, 'main.log');
  } catch {}
  // Avoid corrupted Chromium HTTP cache blocking Vite dev server modules
  app.commandLine.appendSwitch('disable-http-cache');
}

import { initDatabase, getDataDirectory } from './db/database';
import { registerIpcHandlers } from './ipc/handlers';

// Configure electron logging
log.transports.file.level = 'info';
log.info('[App] Starting Store POS desktop application...');

// Crash logs for uncaught exceptions
process.on('uncaughtException', (err) => {
  log.error('[App Crash] Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason) => {
  log.error('[App Crash] Unhandled Rejection:', reason);
});

let mainWindow: BrowserWindow | null = null;

// Window state file path
function getWindowStatePath(): string {
  const baseDir = app.isPackaged ? app.getPath('userData') : process.cwd();
  return path.join(baseDir, 'window-state.json');
}

interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
  isMaximized?: boolean;
}

function loadWindowState(): WindowState {
  const defaultState: WindowState = { width: 1366, height: 800 };
  try {
    const filePath = getWindowStatePath();
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      return { ...defaultState, ...data };
    }
  } catch (err) {
    log.warn('[App] Could not load window state, using default:', err);
  }
  return defaultState;
}

function saveWindowState(win: BrowserWindow) {
  try {
    const isMaximized = win.isMaximized();
    const bounds = win.getBounds();
    const state: WindowState = {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      isMaximized,
    };
    fs.writeFileSync(getWindowStatePath(), JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    log.warn('[App] Could not save window state:', err);
  }
}

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  log.warn('[App] Another instance is already running. Quitting.');
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      // 1. Initialize SQLite Database & Migrations
      log.info('[App] Initializing SQLite database...');
      await initDatabase();

      // 1b. Register offline local media protocol zia-media://products/<filename> -> data/images/products/<filename>
      protocol.handle('zia-media', (request) => {
        try {
          const parsed = new URL(request.url);
          const hostSegment = decodeURIComponent(parsed.hostname || '');
          const pathSegment = decodeURIComponent(parsed.pathname || '').replace(/^\/+/, '');
          const imagesRoot = path.resolve(getDataDirectory(), 'images');
          const requestedPath = path.resolve(imagesRoot, hostSegment, pathSegment);
          // Prevent directory traversal outside data/images/
          if (!requestedPath.startsWith(imagesRoot) || !fs.existsSync(requestedPath)) {
            return new Response('Not Found', { status: 404 });
          }
          return net.fetch(pathToFileURL(requestedPath).href);
        } catch {
          return new Response('Bad Request', { status: 400 });
        }
      });

      // 2. Register IPC handlers
      log.info('[App] Registering IPC handlers...');
      registerIpcHandlers();

      // 3. Security: Set Content Security Policy (allows Vite HMR and local scanner server in dev)
      session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
        const isDev = !app.isPackaged || Boolean(process.env.VITE_DEV_SERVER_URL);
        const csp = isDev
          ? "default-src 'self' http://localhost:* http://127.0.0.1:*; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: http://localhost:*; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data: file: http://localhost:* http://127.0.0.1:*; img-src 'self' zia-media: data: https: blob:; connect-src 'self' ws: http://localhost:* http://127.0.0.1:* https:;"
          : "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data: file:; img-src 'self' zia-media: data: https: blob:; connect-src 'self' http://localhost:* http://127.0.0.1:* https:;";
        callback({
          responseHeaders: {
            ...details.responseHeaders,
            'Content-Security-Policy': [csp],
          },
        });
      });

      // 4. Create Main Window
      createWindow();

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
      });
    } catch (err: any) {
      log.error('[App] Fatal error during initialization:', err);
      log.error('[App] Stack:', err?.stack);
      log.error('[App] Error code:', err?.code);
      // Show a dialog before quitting so the user can see the error
      const { dialog } = await import('electron');
      dialog.showErrorBox('Startup Error', `Failed to initialize: ${err?.message || err}\n\nCheck logs at: ${require('path').join(require('os').homedir(), 'AppData', 'Roaming', 'store-desktop-app', 'logs', 'main.log')}`);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}

function getAppIconPath(): string {
  const candidates = [
    path.join(__dirname, '../public/logo.jpg'),
    path.join(__dirname, '../../public/logo.jpg'),
    path.join(process.cwd(), 'public/logo.jpg'),
    path.join(process.cwd(), 'logo.jpg'),
    path.join(process.cwd(), 'src/assets/logo.jpg'),
    path.join((process as any).resourcesPath || '', 'logo.jpg'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return path.join(process.cwd(), 'logo.jpg');
}

function getPreloadPath(): string {
  const candidates = [
    path.join(__dirname, 'preload.cjs'),
    path.join(__dirname, 'dist-electron', 'preload.cjs'),
    path.join(process.cwd(), 'dist-electron', 'preload.cjs'),
    path.join(app.getAppPath(), 'dist-electron', 'preload.cjs'),
    path.join(__dirname, 'preload.js'),
    path.join(__dirname, 'dist-electron', 'preload.js'),
    path.join(process.cwd(), 'dist-electron', 'preload.js'),
    path.join(app.getAppPath(), 'dist-electron', 'preload.js'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.join(process.cwd(), 'dist-electron', 'preload.cjs');
}

function createWindow() {
  const windowState = loadWindowState();
  const appIcon = getAppIconPath();
  const preloadPath = getPreloadPath();
  log.info('[App] Preload script path:', preloadPath);

  mainWindow = new BrowserWindow({
    x: windowState.x,
    y: windowState.y,
    width: windowState.width,
    height: windowState.height,
    minWidth: 1024,
    minHeight: 650,
    title: 'Zia Store Malakand - POS & ERP',
    icon: appIcon,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false,
    backgroundColor: '#04070f',
    autoHideMenuBar: true,
  });

  // Build native fallback menu (hidden by default; custom React VS Code menu bar is rendered in-app)
  buildApplicationMenu(mainWindow);

  // Sync dynamic menu state (i18n, theme, density, RBAC) from renderer
  ipcMain.removeHandler('menu:syncState');
  ipcMain.handle('menu:syncState', (_ev, partialState: Partial<AppMenuState>) => {
    buildApplicationMenu(mainWindow, partialState);
    return { ok: true };
  });

  // Native Electron window commands triggered from custom React DesktopMenuBar
  ipcMain.removeHandler('menu:windowCommand');
  ipcMain.handle('menu:windowCommand', (_ev, command: string) => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false };
    switch (command) {
      case 'reload':
        mainWindow.webContents.reload();
        break;
      case 'zoomIn':
        mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() + 0.5);
        break;
      case 'zoomOut':
        mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() - 0.5);
        break;
      case 'resetZoom':
        mainWindow.webContents.setZoomLevel(0);
        break;
      case 'toggleFullscreen':
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
        break;
      case 'toggleDevTools':
        mainWindow.webContents.toggleDevTools();
        break;
      case 'about':
        dialog.showMessageBox(mainWindow, {
          type: 'info',
          title: 'Zia Store Malakand — POS & ERP',
          message: 'ZIA STORE MALAKAND — Enterprise Retail & Wholesale Management System',
          detail: `Version: ${app.getVersion()}\nOffline-First SQLite + Cloud Sync\nPowered by WAQAS SOFTWARE HOUSE`,
          buttons: ['OK'],
        });
        break;
      case 'quit':
        app.quit();
        break;
      default:
        return { ok: false };
    }
    return { ok: true };
  });

  if (windowState.isMaximized) {
    mainWindow.maximize();
  }

  // Save window state on move/resize/close
  mainWindow.on('resize', () => mainWindow && saveWindowState(mainWindow));
  mainWindow.on('move', () => mainWindow && saveWindowState(mainWindow));
  mainWindow.on('close', () => mainWindow && saveWindowState(mainWindow));

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  // Fallback to guarantee window visibility even if ready-to-show is delayed
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
      mainWindow.focus();
    }
  }, 1500);

  // Capture renderer console messages and load failures to main log
  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (level >= 2) {
      log.warn(`[Renderer Console] ${message} (${sourceId}:${line})`);
    }
  });
  // Load URL or File with automatic IPv4 retry & built dist/index.html fallback (prevents blank white screen)
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  const distIndexPath = path.join(__dirname, '../dist/index.html');
  let devRetries = 0;

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    log.error(`[Renderer] Failed to load ${validatedURL}: ${errorDescription} (${errorCode})`);
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (devServerUrl && devRetries < 3) {
      devRetries += 1;
      const ipv4Url = devServerUrl.replace('://localhost', '://127.0.0.1');
      log.info(`[Renderer] Retrying dev server (${devRetries}/3): ${ipv4Url}`);
      setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.loadURL(ipv4Url).catch(() => {});
        }
      }, 800);
    } else if (fs.existsSync(distIndexPath) && validatedURL.startsWith('http')) {
      log.warn(`[Renderer] Dev server unreachable; falling back to local bundle: ${distIndexPath}`);
      mainWindow.loadFile(distIndexPath).catch(() => {});
    }
  });

  // Block external navigation & window opening
  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    const allowedOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173']);
    if (!allowedOrigins.has(parsedUrl.origin) && parsedUrl.protocol !== 'file:') {
      event.preventDefault();
    }
  });

  if (devServerUrl) {
    const targetUrl = devServerUrl.replace('://localhost', '://127.0.0.1');
    mainWindow.loadURL(targetUrl);
  } else {
    mainWindow.loadFile(distIndexPath);
  }
}
