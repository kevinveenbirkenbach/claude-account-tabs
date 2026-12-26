import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import {
  accountAfter,
  claudePage,
  listAccounts,
  removeAccount,
  saveAccount,
  showPageAs,
} from "../extension/accounts.js";

let containers;
let opened;

beforeEach(() => {
  let stored = {};
  containers = [{ cookieStoreId: "personal", name: "Personal", color: "blue", colorCode: "#00f" }];
  opened = [];
  globalThis.browser = {
    storage: { local: { get: async () => stored, set: async (values) => { stored = values; } } },
    contextualIdentities: {
      query: async () => containers,
      getSupportedColors: async () => [{ color: "gray" }, { color: "blue" }, { color: "green" }],
      create: async (details) => {
        const container = { ...details, cookieStoreId: `store-${containers.length}`, colorCode: "#0f0" };
        containers.push(container);
        return container;
      },
      remove: async (id) => {
        containers = containers.filter(({ cookieStoreId }) => cookieStoreId !== id);
      },
    },
    tabs: { create: async (tab) => opened.push(tab) },
  };
});

test("the same Claude page opens in the other account", async () => {
  await saveAccount("one@example.org", "");
  const [account] = await listAccounts();
  const url = "https://claude.ai/code/session_1?x=1";
  await showPageAs(account, { url, index: 4 });
  assert.deepEqual(opened, [{ url, cookieStoreId: account.cookieStoreId, index: 5 }]);
});

test("any other page leads to the start page", () => {
  const start = claudePage(undefined);
  assert.equal(new URL(start).hostname, "claude.ai");
  [
    "about:blank",
    "https://claude.ai/login",
    "https://claude.ai/logout",
    "blob:https://claude.ai/0b0c",
    "http://claude.ai/code/a",
    "https://claude.ai.example.org/code/a",
    "javascript:alert(1)",
  ].forEach((url) => assert.equal(claudePage(url), start));
});

test("containers of the user are never listed as accounts", async () => {
  assert.deepEqual(await listAccounts(), []);
});

test("a new account avoids gray and a colour in use", async () => {
  await saveAccount("one@example.org", "");
  assert.equal(containers.at(-1).color, "green");
});

test("the same address again changes the webmail and adds nothing", async () => {
  await saveAccount("one@example.org", "");
  containers.at(-1).name = "Work";
  await saveAccount("one@example.org", "https://mail.example.org");
  const accounts = await listAccounts();
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].name, "Work");
  assert.equal(accounts[0].address, "one@example.org");
  assert.equal(accounts[0].mailbox, "https://mail.example.org");
});

test("a removed account loses its container and keeps the others", async () => {
  await saveAccount("one@example.org", "https://mail.example.org");
  await saveAccount("two@example.org", "");
  const [one, two] = await listAccounts();
  await removeAccount(one.cookieStoreId);
  assert.deepEqual(await listAccounts(), [two]);
  assert.equal(containers.some(({ cookieStoreId }) => cookieStoreId === one.cookieStoreId), false);
});

test("switching goes round and starts at the first account", () => {
  const accounts = [{ cookieStoreId: "a" }, { cookieStoreId: "b" }];
  assert.equal(accountAfter(accounts, "a"), accounts[1]);
  assert.equal(accountAfter(accounts, "b"), accounts[0]);
  assert.equal(accountAfter(accounts, "firefox-default"), accounts[0]);
  assert.equal(accountAfter([], "a"), undefined);
});
