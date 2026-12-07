// "Мультизагрузка" button on the toolbar of customers.rst.gov.ru/desktop.
// It's a link to the extension's page, which must be listed in "web_accessible_resources".
const TOOLBAR_SELECTOR = ".dx-toolbar .dx-toolbar-items-container .dx-toolbar-before";
const BUTTON_ID = "rst-uploader-button";
const PAGE_PATH = "dist/page/index.html";

// Add extension's button
function addButton(toolbar: Element): void {
  if (toolbar.querySelector(`#${BUTTON_ID}`)) {
    return;
  }
  const button = document.createElement("a");
  button.id = BUTTON_ID;
  button.className = "dx-item dx-toolbar-item dx-toolbar-button dx-menu-item";
  // The full "moz-extension://<uuid>/..." address
  button.href = browser.runtime.getURL(PAGE_PATH);
  button.target = "_blank";
  button.textContent = "🚀 Мультизагрузка";
  button.style.color = 'black';
  button.style.marginLeft = '.5em';
  toolbar.append(button);
}

// The toolbar is rendered by a script and may appear (or be re-rendered) after this one runs
new MutationObserver(() => {
  const toolbar = document.querySelector(".dx-toolbar .dx-toolbar-items-container .dx-toolbar-before");
  if (toolbar) {
    addButton(toolbar);
  }
}).observe(document.documentElement, { childList: true, subtree: true });
