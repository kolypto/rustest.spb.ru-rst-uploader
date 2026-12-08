import { UploadFolder } from "./upload.js";

// Generate a CSV file with the error report.
// Columns: folder; filename; error text.
// The file is UTF-8 with a BOM: without it Excel shows Cyrillic text as garbage
export function generateErrorsReportCsv(uploads: UploadFolder[]): Blob {
  const lines = ["Папка;Файл;Ошибка"];

  for (const folder of uploads) {
    for (const file of folder.files) {
      // Every failed file
      if (file.result && !file.result.success) {
        // row
        lines.push([folder.clientId, file.file.name, file.result.error ?? ""].map(csvField).join(SEPARATOR));
      }
    }
  }

  return new Blob([BOM_MARK, lines.join(LINE_END)], { type: "text/csv;charset=utf-8" });
}

// Separator and line ending that Russian Excel expects in a .csv file
const SEPARATOR = ";";
const LINE_END = "\r\n";
const BOM_MARK = "\ufeff"; // BOM mark. Without it, Excel reads Cyrillic as garbage

// Quote a field when it contains a separator, a quote or a line break.
// Inside quotes, a quote is written twice
function csvField(value: string): string {
  if (/[;"\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
