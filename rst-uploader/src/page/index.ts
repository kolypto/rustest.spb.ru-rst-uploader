import { enumerateFoldersForUpload } from "./files.js";
import { generateErrorsReportCsv } from "./report.js";
import { UploadFolder, upload } from "./upload.js";

//--- Elements

// <input type=file>: folder
const folderInput = document.querySelector<HTMLInputElement>("#folder")!;

// <table> with statuses
const tableUploads = document.querySelector<HTMLTableSectionElement>("#uploads tbody")!;

// <button> start/stop
const startButton = document.querySelector<HTMLButtonElement>("#start")!;
const stopButton = document.querySelector<HTMLButtonElement>("#stop")!;

// <button> download error report
const errorsButton = document.querySelector<HTMLButtonElement>("#errors")!;

//--- State

let state = {
  uploads: [] as UploadFolder[],

  // Reset files
  reset() {
    this.uploads = [];
    tableUploads.replaceChildren();
    this.isRunning = false;
  },

  // Set UI state: is running | is not running
  set isRunning(running: boolean) {
    startButton.disabled = running;
    folderInput.disabled = running;
    stopButton.disabled = !running;
  },

  // Start
  async start() {
    this.isRunning = true;
    await upload(this.uploads, (this.stopsignal = { stop: false }));
    this.isRunning = false;
  },
  async stop() {
    this.stopsignal.stop = true;
  },
  stopsignal: { stop: false },
};

//--- Events
folderInput.addEventListener("change", onFolderSelected);

onFolderSelected(); // if default values are still selected
startButton.addEventListener("click", async (event) => await state.start());
stopButton.addEventListener("click", async (event) => await state.stop());
errorsButton.addEventListener("click", onErrorReportClick);

//--- Actions

// Upload folder selected
function onFolderSelected(): void {
  state.reset();
  state.uploads = enumerateFoldersForUpload([...(folderInput.files ?? [])]);
  tableUploads.replaceChildren(...state.uploads.map((f) => f.uiRow));
}

// "Отчёт об ошибках" clicked
// Download the error report as a .csv file
function onErrorReportClick(): void {
  const link = Object.assign(document.createElement("a"), {
    href: URL.createObjectURL(generateErrorsReportCsv(state.uploads)),
    download: "rst-upload-errors.csv",
  } satisfies Partial<HTMLAnchorElement>);
  link.click();
  URL.revokeObjectURL(link.href);
}

// Check origins: allowed domains
async function consoleLogAllowedOrigins(): Promise<void> {
  const { origins } = await browser.permissions.getAll();
  console.log("rst-uploader: hosts", origins);
}
void consoleLogAllowedOrigins();
