import { enumerateFoldersForUpload } from "./files.js";
import { UploadFolder, upload } from "./upload.js";

//--- Elements

// <input type=file>: folder
const folderInput = document.querySelector<HTMLInputElement>("#folder")!;

// <table> with statuses
const tableUploads = document.querySelector<HTMLTableSectionElement>("#uploads tbody")!;

// <button> start/stop
const startButton = document.querySelector<HTMLButtonElement>("#start")!;
const stopButton = document.querySelector<HTMLButtonElement>("#stop")!;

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

//--- Actions

// Upload folder selected
function onFolderSelected(): void {
  state.reset();
  state.uploads = enumerateFoldersForUpload([...(folderInput.files ?? [])]);
  tableUploads.replaceChildren(...state.uploads.map((f) => f.uiRow));
}

// Check origins: allowed domains
async function consoleLogAllowedOrigins(): Promise<void> {
  const { origins } = await browser.permissions.getAll();
  console.log("rst-uploader: hosts", origins);
}
void consoleLogAllowedOrigins();
