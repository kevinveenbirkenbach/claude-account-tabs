import { SIGN_IN, listAccounts, removeAccount, saveAccount } from "./accounts.js";
import { text, translate } from "./translate.js";

const form = document.querySelector("#add");
const section = document.querySelector("#accounts");
const template = document.querySelector("#account");

function card(account) {
  const { cookieStoreId, name, colorCode, address, mailbox } = account;
  const article = template.content.cloneNode(true).firstElementChild;
  const step = (key) => article.querySelector(`[data-step="${key}"]`);
  translate(article);
  article.style.setProperty("--account", colorCode);
  article.querySelector("h2").textContent = name;
  step("signIn").addEventListener("click", async () => {
    await navigator.clipboard.writeText(address);
    await browser.tabs.create({ url: SIGN_IN, cookieStoreId });
  });
  step("mail").hidden = !mailbox;
  article.querySelector("[data-hint]").textContent = text(mailbox ? "mailHint" : "linkHint");
  step("mail").addEventListener("click", () => browser.tabs.create({ url: mailbox, cookieStoreId }));
  step("remove").addEventListener("click", async () => {
    if (window.confirm(`${text("removeQuestion")} ${name}`)) await removeAccount(cookieStoreId);
  });
  return article;
}

async function show() {
  section.replaceChildren(...(await listAccounts()).map(card));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const address = form.address.value;
  form.address.value = "";
  await saveAccount(address, form.mailbox.value);
  await show();
});

browser.contextualIdentities.onRemoved.addListener(show);

await show();
