import { getIdCall, uploadFile, UploadResult, DataTypeValue } from "../lib/api.js";
import { FilePrefix } from "../lib/ui.js";

// UI templates
const tableRowTemplate = document.querySelector<HTMLTemplateElement>("#uploads template")!;

// Human-ish sleep time between actions
const humanSleepMs = 1000;

// A folder to upload.
export class UploadFolder {
  // Its dir name: actually, clientId
  clientId: string;

  // Files to upload.
  // It has up to 4 files: 1-*.xlsx, 2-*.xlsx, 3-*.xlsx, 4-*.xlsx.
  // Upload in sequence: 2 depends on 1; 3 and 4 depend on 2, 1
  files: UploadFile[];

  // Its UI table row
  uiRow: HTMLTableRowElement;

  constructor(dir: string, files: UploadFile[]) {
    this.clientId = dir;
    this.files = files;

    // Must be sorted: 1, 2, 3, 4, 5
    this.files.sort((a, b) => a.filePrefix - b.filePrefix);

    // <tr>
    // Using `firstElementChild`: because otherwise DocumentFragment gets lost on appendChild()
    this.uiRow = tableRowTemplate.content.firstElementChild!.cloneNode(true) as HTMLTableRowElement;

    // Initial render
    this.render();
  }

  // Get the final result: i.e. the last uploaded file
  #finalResult(): UploadFile {
    // We've been uploading in sequence — so "final result" is the last element with result
    return this.files.findLast((f) => f.result) ?? this.files[0];
  }

  // Update HTML view
  render() {
    const finalResult = this.#finalResult();

    // <tr> class, class=state
    this.uiRow.className = finalResult.uiCssClassState();

    // <th>: client, files
    this.uiRow.querySelector(".client")!.textContent = this.clientId;
    this.uiRow.querySelector(".files")!.replaceChildren(
      ...this.files.map((f) =>
        // <span class="...">1</span>, class=state
        Object.assign(document.createElement("div"), {
          textContent: String(f.filePrefix),
          className: f.uiCssClassState(),
          title: f.file.name,
        } satisfies Partial<HTMLSpanElement>),
      ),
    );

    // Status
    this.uiRow.querySelector(".result")!.textContent = finalResult.uiStatusText();
  }
}

// Upload file + result
export class UploadFile {
  // The file to upload
  file: File;

  // File prefix
  filePrefix: FilePrefix;

  // Data type (for upload)
  dataType: DataTypeValue;

  // Is current? (being processed)
  isCurrent: boolean;

  // Upload result
  result?: UploadResult;

  constructor(file: File, filePrefix: FilePrefix, dataType: DataTypeValue) {
    this.file = file;
    this.filePrefix = filePrefix;
    this.dataType = dataType;
    this.isCurrent = false;
  }

  // CSS class: state
  uiCssClassState(): "current" | "pending" | "success" | "error" {
    if (this.isCurrent) {
      return "current";
    }
    if (!this.result) {
      return "pending";
    }
    return this.result.success ? "success" : "error";
  }

  // Status text
  uiStatusText(): string {
    if (!this.result) {
      return ``;
    }
    if (this.result.error) {
      return this.result.error;
    }
    return `Добавлено: ${this.result.inserted}, Обновлено: ${this.result.updated}`;
  }
}

// Upload files. Process one folder at a time.
// Logic:
// - For each folder, upload files in sequence.
// - A failed file fails the whole folder
// - If a file has failed, go one back and retry, then retry this one again.
export async function upload(folders: UploadFolder[], stopSignal: { stop: boolean }) {
  for (const folder of folders) {
    let failCount = new Array<number>(folder.files.length).fill(0);

    for (let i = 0; i < folder.files.length; i++) {
      const file = folder.files[i];

      // Skip already uploaded
      if (file.result?.success) {
        continue;
      }

      // Stop signal?
      if (stopSignal.stop) {
        return;
      }

      // Upload
      try {
        // Render
        file.isCurrent = true;
        folder.render();

        // Get: token
        const idCall = await getIdCall();
        await sleep(humanSleepMs);

        // Upload file
        file.result = await uploadFile(idCall, file.dataType, file.file);
        await sleep(humanSleepMs);
      } catch (e) {
        // Error
        file.result = { success: false, error: String(e), inserted: 0, updated: 0, uploadId: 0 };
      }

      // Render
      file.isCurrent = false;
      folder.render();

      // Success?
      if (file.result.success) {
        // Clear fail markers
        failCount[i] = 0;
      } else {
        // Sleep more. Let error be seen.
        await sleep(humanSleepMs * 2);

        // Error.
        // Fail count.
        failCount[i]++;

        // Failed for the second time? Folder done. Break;
        if (failCount[i] > 1) {
          break;
        }

        // Fails for the first time? Retry self & retry prev.
        // Clear errors so that the loop gets through the success check
        folder.files[i].result = undefined;
        i--;
        if (i >= 0) {
          folder.files[i].result = undefined;
          i--;
        }
      }
    }
    folder.render();
  }
}

//--- Helpers

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
