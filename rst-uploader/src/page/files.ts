import { DataTypeValue } from "../lib/api.js";
import { DATA_TYPE_BY_PREFIX, FilePrefix } from "../lib/ui.js";
import { UploadFile, UploadFolder } from "./upload.js";

// Gropu files into folders for upload
export function enumerateFoldersForUpload(files: File[]): UploadFolder[] {
  // Group by folder name
  const grouped = files.reduce((memo, file, _) => {
    // Parse path
    const p = parseUploadXlsxFile(file);
    if (!p) {
      return memo; // skip
    }

    // Group by folder
    const folder: UploadFile[] = memo.get(p.clientId) ?? [];
    folder.push(new UploadFile(file, p.filePrefix, p.dataType));
    memo.set(p.clientId, folder);
    return memo;
  }, new Map<string, UploadFile[]>());

  // Folders
  return [...grouped].map(([clientId, files]) => new UploadFolder(clientId, files));
}

// The file to upload: info
interface UploadFileInfo {
  clientId: string;
  filePrefix: FilePrefix;
  dataType: DataTypeValue;
  filename: string;
}

// Parse file name, e.g.:
// - <selected-dir-name>/<clientId>/2-Договоры.xlsx
function parseUploadXlsxFile(file: File): UploadFileInfo | undefined {
  // Parse.
  // Cases:
  // - '1234/1-Договоры.xlsx'
  // - 'parent/1234/1-Договоры.xlsx'
  const nameRex = /(^|\/)(?<clientId>\d+)\/(?<filename>(?<type>\d)-.+)\.xlsx$/i;
  const g = file.webkitRelativePath.match(nameRex)?.groups;
  console.log(file, g);
  if (!g) {
    return;
  }

  // First digit => dataType
  const filePrefix = Number(g.type) as FilePrefix;
  if (!(filePrefix in DATA_TYPE_BY_PREFIX)) {
    return;
  }
  const dataType = DATA_TYPE_BY_PREFIX[filePrefix];

  // Done
  return {
    clientId: g.clientId,
    dataType,
    filePrefix,
    filename: g.filename,
  };
}
