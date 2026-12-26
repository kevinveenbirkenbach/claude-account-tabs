import { listAccounts, showPageAs } from "./accounts.js";
import "./translate.js";

const [tab] = await browser.tabs.query({ active: true, currentWindow: true });

function entry(account) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "account";
  button.textContent = account.name;
  button.style.setProperty("--account", account.colorCode);
  if (account.cookieStoreId === tab.cookieStoreId) button.setAttribute("aria-current", "true");
  button.addEventListener("click", async () => {
    await showPageAs(account, tab);
    window.close();
  });
  const item = document.createElement("li");
  item.append(button);
  return item;
}

async function openSetup() {
  await browser.runtime.openOptionsPage();
  window.close();
}

const accounts = await listAccounts();
document.querySelector("#accounts").append(...accounts.map(entry));
document.querySelector("#setup").addEventListener("click", openSetup);
if (accounts.length === 0) await openSetup();
