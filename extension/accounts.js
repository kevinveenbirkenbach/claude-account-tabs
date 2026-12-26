const ORIGIN = "https://claude.ai";
const START = `${ORIGIN}/code`;
const SIGNED_OUT = ["/login", "/logout"];

export const SIGN_IN = `${ORIGIN}/login`;

export function claudePage(url) {
  if (!URL.canParse(url)) return START;
  const page = new URL(url);
  const usable = page.href.startsWith(`${ORIGIN}/`) && !SIGNED_OUT.includes(page.pathname);
  return usable ? page.href : START;
}

export function accountAfter(accounts, cookieStoreId) {
  const current = accounts.findIndex((account) => account.cookieStoreId === cookieStoreId);
  return accounts[(current + 1) % accounts.length];
}

async function readDetails() {
  const { accounts = {} } = await browser.storage.local.get("accounts");
  return accounts;
}

const saveDetails = (accounts) => browser.storage.local.set({ accounts });

export async function listAccounts() {
  const details = await readDetails();
  const containers = await browser.contextualIdentities.query({});
  return containers
    .filter(({ cookieStoreId }) => cookieStoreId in details)
    .map(({ cookieStoreId, name, colorCode }) => ({
      ...details[cookieStoreId],
      cookieStoreId,
      name,
      colorCode,
    }));
}

async function createContainer(name) {
  const supported = await browser.contextualIdentities.getSupportedColors();
  const colors = supported.map(({ color }) => color).filter((color) => color !== "gray");
  const used = (await browser.contextualIdentities.query({})).map(({ color }) => color);
  const color = colors.find((candidate) => !used.includes(candidate)) ?? colors[0];
  return browser.contextualIdentities.create({ name, color, icon: "circle" });
}

export async function saveAccount(address, mailbox) {
  const known = (await listAccounts()).find((account) => account.address === address);
  const { cookieStoreId } = known ?? (await createContainer(address));
  await saveDetails({ ...(await readDetails()), [cookieStoreId]: { address, mailbox } });
}

export async function forgetAccount(cookieStoreId) {
  const { [cookieStoreId]: removed, ...others } = await readDetails();
  await saveDetails(others);
}

export async function removeAccount(cookieStoreId) {
  await browser.contextualIdentities.remove(cookieStoreId);
  await forgetAccount(cookieStoreId);
}

export async function showPageAs(account, tab) {
  await browser.tabs.create({
    url: claudePage(tab.url),
    cookieStoreId: account.cookieStoreId,
    index: tab.index + 1,
  });
}
