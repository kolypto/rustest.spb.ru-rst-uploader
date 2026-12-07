# Firefox Plugin

## Dev Testing

How to test:

1. Run `mise run build`.
2. Open `about:debugging#/runtime/this-firefox`, click “Load Temporary Add-on…” and pick `rst-uploader/manifest.json`.
   Temporary add-ons vanish when Firefox closes.
3. Open its manifest file: `moz-extension://bb3a1178-a08a-4aca-96e9-76e64a11bbf2/manifest.json`
   Change the path to: `/dist/page/index.html`

Now try this in that page's console:

```js
const api = await import("/dist/lib/api.js");
const idCall = await api.getIdCall();
const file = document.querySelector('#userfile').files[0];
await uploadFile(idCall, 'c', file);
```

Log in to customers.rst.gov.ru in the same browser first.

When files are edited: click "Reload" on the `about:debugging` page.
