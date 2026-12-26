import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const DRIVER = "http://127.0.0.1:4455";
const EXTENSION = new URL("../extension/", import.meta.url);
const ID = JSON.parse(readFileSync(new URL("manifest.json", EXTENSION))).browser_specific_settings.gecko.id;
const UUID = "3f0c1a52-6d5e-4a57-9c6b-2f1f5a7f1f10";
const PAGE = `moz-extension://${UUID}`;
const ELEMENT = "element-6066-11e4-a52e-4f735466cecf";

let driver;
let session = "";

async function call(method, path, body) {
  const answer = await fetch(`${DRIVER}${session}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "POST" ? JSON.stringify(body ?? {}) : undefined,
  });
  const { value } = await answer.json();
  if (!answer.ok) throw new Error(`${method} ${path}: ${value.error} ${value.message}`);
  return value;
}

async function until(probe) {
  const end = Date.now() + 20_000;
  let last;
  do {
    try {
      const value = await probe();
      if (value) return value;
    } catch (error) {
      last = error;
    }
    await sleep(100);
  } while (Date.now() < end);
  throw new Error("condition never became true", { cause: last });
}

async function find(selector) {
  const found = await call("POST", "/element", { using: "css selector", value: selector });
  return `/element/${found[ELEMENT]}`;
}

const click = async (selector) => call("POST", `${await find(selector)}/click`);
const type = async (selector, text) => call("POST", `${await find(selector)}/value`, { text });
const read = async (selector) => call("GET", `${await find(selector)}/text`);
const open = (page) => call("POST", "/url", { url: `${PAGE}/${page}` });

async function opensTab(action) {
  const known = await call("GET", "/window/handles");
  await action();
  const handle = await until(async () =>
    (await call("GET", "/window/handles")).find((candidate) => !known.includes(candidate)));
  await call("POST", "/window", { handle });
  const url = await until(async () => {
    const current = await call("GET", "/url");
    return current === "about:blank" ? null : current;
  });
  return { url, home: known[0] };
}

before(async () => {
  driver = spawn("geckodriver", ["--port", "4455", "--allow-system-access"], { stdio: "ignore" });
  await until(async () => (await call("GET", "/status")).ready);
  const { sessionId } = await call("POST", "/session", {
    capabilities: {
      alwaysMatch: {
        pageLoadStrategy: "none",
        "moz:firefoxOptions": {
          args: ["-headless"],
          prefs: {
            "extensions.webextensions.uuids": JSON.stringify({ [ID]: UUID }),
            "intl.locale.requested": "en-US",
            "network.proxy.type": 1,
            "network.proxy.ssl": "127.0.0.1",
            "network.proxy.ssl_port": 9,
          },
        },
      },
    },
  });
  session = `/session/${sessionId}`;
  await call("POST", "/moz/addon/install", { path: fileURLToPath(EXTENSION), temporary: true });
});

after(async () => {
  if (session) await call("DELETE", "");
  driver.kill();
});

test("an account is added, signed in and opened from the toolbar list", async () => {
  await open("setup.html");
  await until(() => read("#add h2"));
  await type("input[name=address]", "one@example.org");
  await type("input[name=mailbox]", "https://mail.example.org/");
  await click("#add button");
  await until(async () => (await read("article h2")) === "one@example.org");

  const signIn = await opensTab(() => click("[data-step=signIn]"));
  assert.equal(signIn.url, "https://claude.ai/login");
  await call("POST", "/window", { handle: signIn.home });

  const mail = await opensTab(() => click("[data-step=mail]"));
  assert.equal(mail.url, "https://mail.example.org/");
  await call("POST", "/window", { handle: mail.home });

  await open("popup.html");
  await until(async () => (await read(".account")) !== "");
  const claude = await opensTab(() => click(".account"));
  assert.equal(new URL(claude.url).origin, "https://claude.ai");
});
