export const text = (key) => browser.i18n.getMessage(key);

export function translate(root) {
  root.querySelectorAll("[data-text]").forEach((element) => {
    element.textContent = text(element.dataset.text);
  });
}

document.documentElement.lang = browser.i18n.getUILanguage();
translate(document);
