// Module to control the application lifecycle and the native browser window.
const { app, BrowserWindow, shell, net, ipcMain, protocol, clipboard, Menu } = require("electron");
const path = require("path");
const url = require("url");
const process = require("process");
const { autoUpdater } = require("electron-updater");
const { Level } = require("level");
const log = require("electron-log");
const fs = require("fs");
const http = require("http");
const crypto = require("crypto");
const socialProviders = require("./social-providers.json");

const APP_PROTOCOL = "app";
const APP_HOST = "assets";
// Height of the native window controls overlay. Keep in sync with the drag
// region height in src/components/WindowDragRegion.tsx.
const TITLE_BAR_HEIGHT = 30;

const appURL = app.isPackaged
  ? url.format({
    pathname: `${APP_HOST}/index.html`,
    protocol: `${APP_PROTOCOL}:`,
    slashes: true,
  })
  : "http://localhost:3000";

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_PROTOCOL,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
    },
  },
]);

// Configure electron-log
log.transports.file.resolvePathFn = () => path.join(app.getPath("userData"), "amami-desktop.log");

ipcMain.handle("getBackupData", () => {
  const backupPath = path.normalize(
    path.join(app.getPath("userData"), "Local Storage", "backup_leveldb.json")
  );

  if (!fs.existsSync(backupPath)) {
    return;
  }

  const backupData = JSON.parse(fs.readFileSync(backupPath, "utf-8"));

  return backupData;
});

const SOCIAL_OAUTH_TIMEOUT = 2 * 60 * 1000;

const escapeHtml = value =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const socialOauthResponse = (message, isError = false) => `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Amami</title>
    <style>
      body { background: #0b0d12; color: #f3f4f6; font: 16px/1.5 system-ui, sans-serif;
        display: grid; min-height: 100vh; margin: 0; place-items: center; text-align: center; }
      p { max-width: 32rem; padding: 1rem; color: ${isError ? "#fca5a5" : "#d1d5db"}; }
    </style>
  </head>
  <body><p>${escapeHtml(message)}</p></body>
</html>`;

const parseSocialUserInfo = (provider, userInfo) => {
  if (provider.userInfoParser === "google") {
    return {
      userId: typeof userInfo.sub === "string" ? userInfo.sub : undefined,
      name: userInfo.name,
      email: userInfo.email,
    };
  }

  if (provider.userInfoParser === "twitter") {
    const data = userInfo.data || {};
    return {
      userId: data.id === undefined || data.id === null ? undefined : String(data.id),
      name: data.name,
      username: data.username,
    };
  }

  throw new Error(`Unsupported social provider parser: ${provider.userInfoParser}`);
};

const waitForSocialOauthCode = (server, redirectUri, expectedState) =>
  new Promise((resolve, reject) => {
    const expectedPath = new URL(redirectUri).pathname;
    const timer = setTimeout(() => reject(new Error("Social login timed out")), SOCIAL_OAUTH_TIMEOUT);

    server.on("request", (request, response) => {
      let requestUrl;
      try {
        requestUrl = new URL(request.url, redirectUri);
      } catch {
        response.writeHead(400, { "Content-Type": "text/plain" });
        response.end("Invalid request");
        return;
      }

      if (requestUrl.pathname !== expectedPath) {
        response.writeHead(404, { "Content-Type": "text/plain" });
        response.end("Not found");
        return;
      }

      const send = (status, message, isError = false) => {
        response.writeHead(status, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
        });
        response.end(socialOauthResponse(message, isError));
      };

      const fail = (message, statusMessage, isError = true) => {
        clearTimeout(timer);
        server.removeAllListeners("request");
        send(isError ? 400 : 200, statusMessage, isError);
        reject(new Error(message));
      };

      // Validate the state before acting on the response. A request with a
      // wrong state must not cancel the pending login, otherwise any local
      // process could deny the sign-in by hitting the loopback port.
      if (requestUrl.searchParams.get("state") !== expectedState) {
        send(400, "The sign-in response was invalid. Please try again.");
        return;
      }

      const error = requestUrl.searchParams.get("error");
      if (error) {
        fail(error, `Sign-in failed: ${error}. You can close this window.`);
        return;
      }

      const code = requestUrl.searchParams.get("code");
      if (!code) {
        fail("Missing OAuth code", "The sign-in response was missing a code. Please try again.");
        return;
      }

      clearTimeout(timer);
      server.removeAllListeners("request");
      send(200, "Signed in. You can close this window now.");
      resolve(code);
    });
  });

const listenOnSocialRedirectPort = async provider => {
  const redirectHost = provider.redirectHost || "127.0.0.1";
  const ports = provider.redirectPorts ?? [provider.redirectPort ?? 0];
  let lastError;

  for (const port of ports) {
    const server = http.createServer();

    try {
      await new Promise((resolve, reject) => {
        const onError = error => {
          server.removeListener("listening", onListening);
          reject(error);
        };
        const onListening = () => {
          server.removeListener("error", onError);
          resolve();
        };

        server.once("error", onError);
        server.once("listening", onListening);
        server.listen(port, redirectHost);
      });

      return server;
    } catch (error) {
      server.close(() => {});
      if (error.code !== "EADDRINUSE" && error.code !== "EACCES") {
        throw error;
      }
      lastError = error;
    }
  }

  log.error(`Could not start ${provider.label} OAuth server`, lastError);
  throw new Error(
    `${provider.label} login could not start a local server. Free one of these ports and try again: ${ports.join(", ")}.`
  );
};

const exchangeSocialCode = async (providerId, provider, { code, verifier, redirectUri }) => {
  const tokenBody = new URLSearchParams({
    client_id: provider.clientId,
    code,
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });
  // Google's desktop client requires its (non-confidential) client secret on
  // the token exchange. Public clients such as X use tokenAuth "none".
  if (
    provider.tokenAuth === "body" &&
    provider.clientSecret &&
    !provider.clientSecret.startsWith("REPLACE_WITH_")
  ) {
    tokenBody.set("client_secret", provider.clientSecret);
  }

  const tokenResponse = await fetch(provider.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: tokenBody,
  });
  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenData.access_token) {
    log.error(`Social token exchange failed for ${providerId}`, {
      status: tokenResponse.status,
      error: tokenData.error,
      errorDescription: tokenData.error_description,
    });
    throw new Error(`Could not complete ${provider.label} login.`);
  }

  const userInfoResponse = await fetch(provider.userInfoUrl, {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const userInfo = await userInfoResponse.json();
  if (!userInfoResponse.ok) {
    log.error(`Social user info failed for ${providerId}`, {
      status: userInfoResponse.status,
      error: userInfo.error,
    });
    throw new Error(`Could not read the ${provider.label} account.`);
  }

  const identity = parseSocialUserInfo(provider, userInfo);
  if (!identity.userId) {
    throw new Error(`${provider.label} did not return a stable user ID.`);
  }

  return { provider: providerId, ...identity };
};

async function socialSignIn(providerId) {
  const provider = socialProviders[providerId];
  if (!provider) {
    throw new Error(`Unknown social provider: ${providerId}`);
  }
  if (!provider.enabled) {
    throw new Error(`${provider.label} login is not enabled yet.`);
  }
  if (!provider.clientId || provider.clientId.startsWith("REPLACE_WITH_")) {
    throw new Error(`${provider.label} OAuth client ID is not configured.`);
  }

  const verifier = crypto.randomBytes(48).toString("base64url");
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  const state = crypto.randomBytes(24).toString("base64url");

  const server = await listenOnSocialRedirectPort(provider);
  const redirectHost = provider.redirectHost || "127.0.0.1";
  const port = server.address().port;
  const redirectUri = `http://${redirectHost}:${port}${provider.redirectPath ?? ""}`;

  const authorizeUrl = new URL(provider.authorizeUrl);
  authorizeUrl.search = new URLSearchParams({
    client_id: provider.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: provider.scopes.join(" "),
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    ...(providerId === "google" ? { prompt: "select_account" } : {}),
  }).toString();

  try {
    const codePromise = waitForSocialOauthCode(server, redirectUri, state);
    // Avoid an unhandled rejection if opening the browser fails before the
    // callback promise is awaited.
    codePromise.catch(() => {});
    await shell.openExternal(authorizeUrl.toString());
    const code = await codePromise;

    return await exchangeSocialCode(providerId, provider, { code, verifier, redirectUri });
  } finally {
    server.close();
  }
}

ipcMain.handle("social-sign-in", (_, providerId) => socialSignIn(providerId));

const isSocialProviderConfigured = provider =>
  provider.enabled &&
  provider.clientId &&
  !provider.clientId.startsWith("REPLACE_WITH_") &&
  (provider.tokenAuth !== "body" ||
    (provider.clientSecret && !provider.clientSecret.startsWith("REPLACE_WITH_")));

ipcMain.handle("get-social-providers", () =>
  Object.values(socialProviders)
    .filter(isSocialProviderConfigured)
    .map(provider => provider.id)
);

async function createBackupFromPrevDB() {
  const dbPath = path.normalize(path.join(app.getPath("userData"), "Local Storage", "leveldb"));
  const backupPath = path.normalize(
    path.join(app.getPath("userData"), "Local Storage", "backup_leveldb.json")
  );
  const dbBackupPath = path.normalize(
    path.join(app.getPath("userData"), "Local Storage", "leveldb_backup")
  );

  if (!fs.existsSync(dbPath)) {
    log.error("LevelDB database not found at path. Code:EM01", dbPath);
    return;
  }

  if (fs.existsSync(backupPath)) {
    log.info("Backup file already exists. Skipping migration.");
    return;
  }

  // Copy the database to not lose original data
  fs.cpSync(dbPath, dbBackupPath, { recursive: true });

  const db = new Level(dbBackupPath);

  // Retry logic for opening the database
  const maxRetries = 3;
  const retryDelay = 1000;

  const tryOpenDb = async retriesLeft => {
    try {
      log.info(`Attempting to open DB. Retries left: ${retriesLeft}`);
      await db.open();
      log.info("DB opened successfully");
      return;
    } catch (error) {
      if (retriesLeft <= 0) {
        log.error("Failed to open DB after all retries", error);
        throw error;
      }

      log.warn(`Failed to open DB. Retrying in ${retryDelay}ms...`, error);
      await new Promise(resolve => setTimeout(resolve, retryDelay));
      return tryOpenDb(retriesLeft - 1);
    }
  };

  try {
    await tryOpenDb(maxRetries);

    const storage = {};

    // Function to clean up the string (removing non-printable chars)
    function cleanString(str) {
      str = str.replace(/[\x00\x01\x17\x10\x0f]/g, "");

      return str;
    }

    const KEYS_TO_MIGRATE = ["_file://\x00\x01persist:accounts", "_file://\x00\x01persist:root"];
    const ROOT_KEYS_TO_MIGRATE = [
      "batches",
      "beacon",
      "networks",
      "contacts",
      "protocolSettings",
      "_persist",
    ];

    const extractKeys = json => {
      // if json is not a string, it's already a valid object
      if (typeof json !== "string") {
        return json;
      }

      const regexp = /"([^"]+)":("[^"\\]*(?:\\.[^"\\]*)*"|{[^}]+})/g;

      const result = {};
      const matches = json.matchAll(regexp);

      for (const [_, key, value] of matches) {
        if (ROOT_KEYS_TO_MIGRATE.includes(key)) {
          try {
            // Try to parse the value if it's a valid JSON
            result[key] = JSON.parse(value);
          } catch {
            // If parsing fails, store as raw string
            result[key] = value.replace(/^"|"$/g, "");
          }
        }
      }

      return result;
    };

    for await (const [_key, value] of db.iterator()) {
      if (KEYS_TO_MIGRATE.includes(_key)) {
        let cleanedValue = cleanString(value);

        const key = _key.includes("_file://\x00\x01persist:root")
          ? "persist:root"
          : "persist:accounts";

        try {
          storage[key] = JSON.parse(cleanedValue);
        } catch (_) {
          // Store as raw value if JSON parsing fails
          storage[key] = cleanedValue;
        }
      }
    }

    if (Object.keys(storage).length === 0) {
      log.info("No data found to migrate. Code:EM02");
      return;
    }

    const preparedStorage = {
      ...storage,
      "persist:root": extractKeys(storage["persist:root"]),
    };

    // Write preparedStorage to JSON file
    try {
      fs.writeFileSync(backupPath, JSON.stringify(preparedStorage, null, 2), "utf-8");
      log.info("Backup successfully created at:", backupPath);
    } catch (err) {
      log.error("Error during LevelDB backup creation. Code:EM2.", err);
    }
  } catch (err) {
    log.error("Error during key migration. Code:EM4.", err);
  } finally {
    db.close().catch(err => {
      log.error("Error closing the database. Code:EM5", err);
    });
  }
}

// Keep a global reference of the window object, if you don't, the window will
// be closed automatically when the JavaScript object is garbage collected.
let mainWindow;
let deeplinkURL;

// Create the native browser window.
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 1024,
    minWidth: 1200,
    minHeight: 900,
    backgroundColor: "#000000",
    show: false,
    titleBarStyle: "hidden",
    ...(process.platform !== "darwin" && {
      titleBarOverlay: {
        color: "#00000000",
        symbolColor: "#ffffff",
        height: TITLE_BAR_HEIGHT,
      },
    }),
    icon: path.join(__dirname, "icon.ico"),
    webPreferences: {
      // Set the path of an additional "preload" script that can be used to
      // communicate between node-land and browser-land.
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      sandbox: true,
      webSecurity: true,
      experimentalFeatures: false,
      spellcheck: false,
      devTools: false, // Do not change. It's important for security that devtools are disabled by default
    },
  });

  mainWindow.webContents.session.setSpellCheckerEnabled(false);

  // Auto grant device permission if served in electron container as electron is missing the chrome dialog
  // https://www.electronjs.org/docs/latest/api/session#sessetdevicepermissionhandlerhandler
  mainWindow.webContents.session.setDevicePermissionHandler(details => {
    return (
      details.deviceType === "usb" &&
      (details.origin === `${APP_PROTOCOL}://${APP_HOST}` ||
        details.origin === "http://localhost:3000")
    );
  });

  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    const contentSecurityPolicy = app.isPackaged
      ? "script-src 'self'"
      : "script-src 'self' 'unsafe-inline'";

    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [contentSecurityPolicy],
      },
    });
  });

  mainWindow.webContents.session.setPermissionCheckHandler((_, permission) => {
    switch (permission) {
      case "usb":
      case "clipboard-sanitized-write":
      case "background-sync":
      case "accessibility-events":
        return true;
      default:
        return false;
    }
  });

  mainWindow.webContents.session.setPermissionRequestHandler((_, permission, callback) => {
    switch (permission) {
      case "clipboard-sanitized-write":
      case "clipboard-read":
        callback(true);
        break;
      default:
        callback(false);
    }
  });

  mainWindow.webContents.session.webRequest.onBeforeRequest((details, callback) => {
    // Allow the Vite dev server while keeping all other plain HTTP traffic blocked.
    if (!app.isPackaged && details.url.startsWith("http://localhost:3000")) {
      return callback({});
    }
    if (details.url.startsWith("http://")) {
      return callback({ cancel: true });
    }
    callback({});
  });

  protocol.handle(APP_PROTOCOL, async req => {
    try {
      const uri = new URL(decodeURI(req.url));
      const pathname = uri.pathname === "/" ? "/index.html" : uri.pathname;
      if (
        req.url.includes("..") || // relative paths aren't allowed
        uri.protocol !== `${APP_PROTOCOL}:` || // protocol mismatch
        !pathname || // path must be defined
        uri.host !== APP_HOST // host must match
      ) {
        return new Response("Invalid request", { status: 400 });
      }

      const pathToServe = path.join(__dirname, pathname);
      const relativePath = path.relative(__dirname, pathToServe);
      if (!(relativePath && !relativePath.startsWith("..") && !path.isAbsolute(relativePath))) {
        return new Response("Invalid request", { status: 400 });
      }
      return net.fetch(url.pathToFileURL(pathToServe).href);
    } catch (e) {
      return new Response("Unexpected error in app:// protocol handler.", { status: 500 });
    }
  });

  mainWindow.loadURL(appURL);

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();

    if (deeplinkURL) {
      mainWindow.webContents.send("deeplinkURL", deeplinkURL);
      deeplinkURL = null;
    } else if (process.platform === "win32" || process.platform === "linux") {
      // Protocol handler for windows & linux
      const argv = process.argv;
      const index = argv.findIndex(arg => arg.startsWith("amami://"));
      if (index !== -1) {
        mainWindow.webContents.send("deeplinkURL", argv[index]);
      }
    }
  });

  mainWindow.webContents.setWindowOpenHandler(details => {
    if (details.url.startsWith("https://") || details.url.startsWith("mailto:")) {
      shell.openExternal(details.url);
      return { action: "deny" };
    } else {
      return { action: "allow" };
    }
  });

  // Emitted when the window is closed.
  mainWindow.on("closed", () => {
    // Dereference the window object, usually you would store windows
    // in an array if your app supports multi windows, this is the time
    // when you should delete the corresponding element.
    mainWindow = null;
  });
}

function start() {
  app.on("open-url", (_event, url) => {
    if (mainWindow) {
      mainWindow.webContents.send("deeplinkURL", url);
    } else {
      deeplinkURL = url;
    }
  });

  // Assure single instance
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  // Check for app updates, download and notify UI if update is available to be installed.
  try {
    autoUpdater.checkForUpdatesAndNotify();
  } catch (e) {
    log.error(e);
  }

  if (!app.isDefaultProtocolClient("amami")) {
    // Define custom protocol handler. Deep linking works on packaged versions of the application!
    app.setAsDefaultProtocolClient("amami");
  }

  // Quit when all windows are closed.
  app.on("window-all-closed", () => {
    // On macOS it is common for applications and their menu bar
    // to stay active until the user quits explicitly with Cmd + Q
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.on("second-instance", (_event, argv) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
      // Protocol handler for win32
      // argv: An array of the second instance's (command line / deep linked) arguments
      if (process.platform === "win32" || process.platform === "linux") {
        // Protocol handler for windows & linux
        const index = argv.findIndex(arg => arg.startsWith("amami://"));
        if (index !== -1) {
          mainWindow.webContents.send("deeplinkURL", argv[index]);
        }
      }
    } else {
      createWindow();
    }
  });

  // This method will be called when Electron has finished its initialization and
  // is ready to create the browser windows.
  // Some APIs can only be used after this event occurs.
  app.whenReady().then(async () => {
    // Execute createBackupFromPrevDB at the beginning
    try {
      await createBackupFromPrevDB();
    } catch (error) {
      log.error("Error has occured while migrating the app", error);
    }

    // Remove the default menu bar on Windows/Linux. macOS keeps its global
    // application menu so system shortcuts (Cmd+C, Cmd+V, etc.) keep working.
    if (process.platform !== "darwin") {
      Menu.setApplicationMenu(null);
    }

    createWindow();
  });

  app.on("activate", function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

  // Send event to UI when app update is ready to be installed.
  // If the update installation won't be triggered by the user, it will be applied the next time the app starts.
  autoUpdater.on("update-downloaded", event => {
    log.info(`Amami update ${event.version} downloaded and ready to be installed`, url);
    return mainWindow.webContents.send("app-update-downloaded");
  });

  // Listen to install-app-update event from UI, start update on getting the event.
  ipcMain.on("install-app-update", () => autoUpdater.quitAndInstall());

  ipcMain.on("clipboard-write", (_, text) => {
    clipboard.writeText(text);
  });

  ipcMain.on("clipboard-clear", () => {
    clipboard.clear();
  });
}

start();
