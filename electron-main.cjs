const { app, BrowserWindow } = require('electron');
const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');

let serverProc = null;

function isServerUp() {
  return new Promise((resolve) => {
    const req = http.get('http://127.0.0.1:4000/api/branches', (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(800, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function startBackend() {
  const serverEntry = path.join(__dirname, 'dist-server', 'server.cjs');
  serverProc = spawn(process.execPath, [serverEntry], {
    cwd: app.getPath('userData'),
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:1010@localhost:5432/cgr_pos',
      PORT: process.env.PORT || '4000',
      HOST: '0.0.0.0',
      STATIC_DIR: path.join(__dirname, 'dist'),
    },
    stdio: 'ignore',
  });
}

async function waitForServer(retries = 30) {
  for (let i = 0; i < retries; i++) {
    if (await isServerUp()) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 390,
    minHeight: 600,
    title: 'CGR GROUPS POS',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadURL('http://127.0.0.1:4000');
}

app.whenReady().then(async () => {
  if (!(await isServerUp())) {
    startBackend();
    await waitForServer();
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (serverProc) serverProc.kill();
  if (process.platform !== 'darwin') app.quit();
});
