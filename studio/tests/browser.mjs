// A small headless browser for the smoke test, with no dependency: it starts the installed Chrome or Edge
// and drives it over the DevTools protocol (Node's own WebSocket). Used where a check needs layout, focus
// or what the page fetched, which the HTML alone cannot say.
//   SITE_TEST_BROWSER=<path>   use this browser instead of the first one found
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const candidates = [
  process.env.SITE_TEST_BROWSER,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);

export const browserPath = () => candidates.find((file) => existsSync(file)) ?? null;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function launchBrowser() {
  const executable = browserPath();
  if (!executable) throw new Error("No Chrome or Edge found; set SITE_TEST_BROWSER to one.");
  const profile = mkdtempSync(path.join(tmpdir(), "site-smoke-browser-"));
  const child = spawn(
    executable,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--mute-audio",
      // WebGL 2 in a headless browser without a GPU
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  const portFile = path.join(profile, "DevToolsActivePort");
  const started = Date.now();
  while (!existsSync(portFile) || readFileSync(portFile, "utf8").split("\n").length < 2) {
    if (Date.now() - started > 20000) {
      child.kill();
      throw new Error(`The browser did not start: ${executable}`);
    }
    await wait(100);
  }
  const [port, wsPath] = readFileSync(portFile, "utf8").trim().split("\n");
  const socket = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Set();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(`${message.error.message} ${message.error.data ?? ""}`));
      else resolve(message.result);
    } else if (message.method) for (const listener of listeners) listener(message);
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });

  /** A new tab: `width` x `height`, with reduced motion and JavaScript as asked. */
  async function newPage({ width, height, reducedMotion = false, javaScript = true }) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const scripts = new Map();
    const loads = [];
    listeners.add((message) => {
      if (message.sessionId !== sessionId) return;
      if (message.method === "Network.requestWillBeSent" && message.params.type === "Script")
        scripts.set(message.params.requestId, message.params.request.url);
      if (message.method === "Page.loadEventFired") loads.splice(0).forEach((resolve) => resolve());
    });
    await call("Page.enable");
    await call("Runtime.enable");
    await call("Network.enable");
    await call("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 700,
    });
    // the light theme, whatever the system's setting: the checks read the light colours (a page done in dark,
    // lib/theme.ts, follows the system)
    await call("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" },
        { name: "prefers-color-scheme", value: "light" },
      ],
    });
    if (!javaScript) await call("Emulation.setScriptExecutionDisabled", { value: true });

    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await call("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    return {
      async goto(url) {
        const loaded = new Promise((resolve) => loads.push(resolve));
        await call("Page.navigate", { url });
        await Promise.race([loaded, wait(30000)]);
      },
      evaluate,
      /** Waits until `expression` is truthy, and returns its value. */
      async waitFor(expression, timeout = 30000) {
        const started = Date.now();
        for (;;) {
          const value = await evaluate(expression).catch(() => null);
          if (value) return value;
          if (Date.now() - started > timeout) throw new Error(`Timed out waiting for: ${expression}`);
          await wait(100);
        }
      },
      /** A real key press: Tab, Enter, Space or an arrow, with Shift if asked. */
      async press(key, { shift = false } = {}) {
        const keys = {
          Tab: { code: "Tab", keyCode: 9 },
          Enter: { code: "Enter", keyCode: 13, text: "\r" },
          " ": { code: "Space", keyCode: 32, text: " " },
          ArrowRight: { code: "ArrowRight", keyCode: 39 },
          ArrowLeft: { code: "ArrowLeft", keyCode: 37 },
        };
        const { code, keyCode, text } = keys[key];
        const base = { key, code, windowsVirtualKeyCode: keyCode, modifiers: shift ? 8 : 0 };
        await call("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", ...base, text });
        await call("Input.dispatchKeyEvent", { type: "keyUp", ...base });
      },
      /** A real mouse press and release at (x, y) in the page's CSS pixels. */
      async click(x, y) {
        const base = { x, y, button: "left", clickCount: 1 };
        await call("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
        await call("Input.dispatchMouseEvent", { type: "mousePressed", ...base });
        await call("Input.dispatchMouseEvent", { type: "mouseReleased", ...base });
      },
      /** The scripts this tab asked for, with their bodies. */
      async scriptBodies() {
        const bodies = [];
        for (const [requestId, url] of scripts) {
          const { body, base64Encoded } = await call("Network.getResponseBody", { requestId }).catch(() => ({}));
          if (body !== undefined)
            bodies.push({ url, body: base64Encoded ? Buffer.from(body, "base64").toString("utf8") : body });
        }
        return bodies;
      },
      /** Any other DevTools protocol call on this tab. */
      send: call,
      /** Calls `handler(params)` for each DevTools event of this tab with this method name. */
      on(method, handler) {
        listeners.add((message) => {
          if (message.sessionId === sessionId && message.method === method) handler(message.params);
        });
      },
      close: () => send("Target.closeTarget", { targetId }),
    };
  }

  return {
    newPage,
    async close() {
      await send("Browser.close").catch(() => {});
      socket.close();
      await new Promise((resolve) => (child.exitCode !== null ? resolve() : child.once("exit", resolve)));
      for (let attempt = 0; attempt < 10; attempt++) {
        try {
          rmSync(profile, { recursive: true, force: true });
          break;
        } catch {
          await wait(300);
        }
      }
    },
  };
}
