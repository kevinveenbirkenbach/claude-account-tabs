import { accountAfter, forgetAccount, listAccounts, showPageAs } from "./accounts.js";

browser.commands.onCommand.addListener(async (command, tab) => {
  const account = accountAfter(await listAccounts(), tab.cookieStoreId);
  if (account && account.cookieStoreId !== tab.cookieStoreId) await showPageAs(account, tab);
  else await browser.runtime.openOptionsPage();
});

browser.contextualIdentities.onRemoved.addListener(({ contextualIdentity }) =>
  forgetAccount(contextualIdentity.cookieStoreId));
