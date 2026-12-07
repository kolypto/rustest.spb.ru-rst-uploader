import { getIdCall, uploadFile } from "../lib/api.js";

declare const browser: {
  permissions: { getAll(): Promise<{ origins?: string[] }> };
};

// Check origins: allowed domains
async function consoleLogAllowedOrigins(): Promise<void> {
  const { origins } = await browser.permissions.getAll();
  console.log("rst-uploader: hosts", origins);
}
void consoleLogAllowedOrigins();

// Upload a file selected in #userfile
export async function uploadSelectedFile() {
  const fileInput = document.querySelector<HTMLInputElement>("#userfile");
  if (fileInput?.files?.length !== 1) {
    throw new Error("No file selected");
  }
  const idCall = await getIdCall();
  return await uploadFile(idCall, "c", fileInput.files[0]);
}

// Show text in #result
function showResult(text: string): void {
  const pre = document.querySelector("#result");
  if (pre) {
    pre.textContent = text;
  }
}

// Upload on click
function onUploadClick(): void {
  uploadSelectedFile().then(
    (result) => showResult(JSON.stringify(result, null, 2)),
    (error: unknown) => showResult(error instanceof Error ? error.message : String(error)),
  );
}

// Assign handlers
document.querySelector("#upload")?.addEventListener("click", onUploadClick);
