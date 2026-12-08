const CUSTOMERS_URL = "https://customers.rst.gov.ru";
const LOADER_URL = "https://customers-loader.rst.gov.ru";

/** Upload a file to: rst.gov.ru
 * Steps:
 * 1. Get idToken: action security token, actionable once
 *    POST https://customers.rst.gov.ru/api/extservices?roleId=78&appId=9
 *    Error:
 *      HTTP/1.1 401 Unauthorized
 *      { "error": "Требуется авторизация. Выполните вход в систему.", "error_type": "auth" }
 *    Ok:
 *      HTTP/1.1 200 OK
 *      {"data":{"idCall":"<token>"}}
 * 2. Get upload form. It contains a unique upload id: "id_user_load"
 *    GET https://customers-loader.rst.gov.ru/upload.php/upload.php?idCall=<token>
 *    Error:
 *      HTTP/1.1 403 Forbidden
 *      Отказано в доступе. Код ошибки 1
 *    Ok:
 *      HTTP/1.1 200 OK
 *      <form>
 *        <input type="hidden" name="id_user_load" value="1796499316"/>
 *        <select name="id_enterprise"><option value="228">ФБУ "Тест-С.-Петербург"</option></select>
 * 3. Upload the file:
 *    POST https://customers-loader.rst.gov.ru/_c_upload.php | _a_upload.php | _b_upload.php | _s_upload.php | _e_upload.php
 *    multipart/form-data: id_user_load, id_enterprise, dataType=c, source_type=excel,
 *    userfile (the file), start_row, end_row
 *    Always HTTP 200 OK; success and failure differ only in the page text.
 *    Ok:
 *      HTTP/1.1 200 OK
 *      Номер загрузки 1796499544
 *      "Добавлено: 0 Обновлено: 1"
 *    Error:
 *      HTTP/1.1 200 OK
 *      Номер загрузки 1796501311
 *      "Добавлено: 0 Обновлено: 0 Ошибка в строке 2: для ид. договора 2332865 в таблице клиентов не найден идентификатор клиента 9999999"
 */

// Get security token. Otherwise "permission denied" with 403.
// Not reusable: one token => one action.
//
// Manual call:
//  idCall = await getIdCall(); console.log(LOADER_URL + '/upload.php/upload.php?idCall=' + idCall);
export async function getIdCall(): Promise<string> {
  const req = await fetch(`${CUSTOMERS_URL}/api/extservices?roleId=78&appId=9`, {
    method: "POST",
    referrer: `${CUSTOMERS_URL}/desktop`,
    credentials: "include",
  });
  if (!req.ok) {
    throw await httpError("getIdCall", req);
  }
  const resp = (await req.json()) as { data: { idCall: string } };
  const idCall = resp.data?.idCall;
  if (!idCall) {
    throw new Error(`getIdCall: no data.idCall in response: ${JSON.stringify(resp)}`);
  }
  return idCall;
}

// Upload excel file
//
// Test me:
//   const idCall = location.href.slice(65);
//   const file = document.querySelector('#userfile').files[0];
//   await uploadFile(idCall, 'c', file);
export async function uploadFile(idCall: string, dataType: DataTypeValue, file: File): Promise<UploadResult> {
  // Prepare upload: get upload id
  const upload = await prepareUpload(idCall);
  const form = new FormData();
  form.append("id_user_load", String(upload.id_user_load));
  form.append("id_enterprise", String(upload.id_enterprise));
  form.append("dataType", dataType);
  form.append("source_type", "excel");
  form.append("userfile", file);
  form.append("start_row", "2");
  form.append("end_row", "");

  // Upload file.
  // No "Content-Type" header: the browser must set the multipart boundary itself.
  // The original request was sent from the upload page; only works when run from the same origin.
  const req = await fetch(`${LOADER_URL}/_${dataType}_upload.php`, {
    method: "POST",
    body: form,
    referrer: `${LOADER_URL}/upload.php/upload.php?idCall=${idCall}`,
    credentials: "include",
  });
  if (!req.ok) {
    throw await httpError("upload", req);
  }

  // Parse page. The result block is laid out as:
  //   <main>
  //     <div class="col-12">
  //       Номер загрузки 1796499544
  //       <div class="bg-success text-white">"Добавлено: 0 Обновлено: 1"</div>
  //     </div>
  //   </main>
  // On failure:
  //       <div class="bg-danger text-white">"Добавлено: 0 Обновлено: 0 Ошибка в строке 2: ..."</div>
  const doc = new DOMParser().parseFromString(await req.text(), "text/html");
  const resultsDiv = doc.querySelector("main div.col-12");
  if (!resultsDiv) {
    throw new Error(`upload: page parsing failed: cannot find main results block`);
  }

  // Text nodes directly inside the block, i.e. without its child <div>
  const uploadId = resultsDiv.textContent.trim().match(/^Номер загрузки\s*(\d+)/)?.[1];
  const countsRex = /^"Добавлено:\s*(\d+)\s+Обновлено:\s*(\d+)/;
  const insertedUpdated = resultsDiv.querySelector(":scope > div")?.textContent?.match(countsRex);
  if (!uploadId || !insertedUpdated) {
    throw new Error(`upload: results parsing failed: no data found: ${resultsDiv.textContent.slice(0, 1024)}`);
  }
  const error = resultsDiv.querySelector("div.bg-danger") && resultsDiv.textContent;

  return {
    success: !error,
    uploadId: Number(uploadId),
    inserted: Number(insertedUpdated[1]),
    updated: Number(insertedUpdated[2]),
    error: error ?? undefined,
  };
}

/** Outcome of a single file upload, read from the result page. */
export interface UploadResult {
  /** False when the page reports an error. The server still answers HTTP 200 then. */
  success: boolean;
  /** «Номер загрузки». */
  uploadId: number;
  /** «Добавлено». */
  inserted: number;
  /** «Обновлено». */
  updated: number;
  /** What went wrong, e.g. «Ошибка в строке 2: ...». */
  error?: string;
}

export const DataType = {
  //<option value="c" selected>Клиенты</option>
  Clients: "c",
  //<option value="a">Договоры</option>
  Agreements: "a",
  //<option value="b">Счета</option>
  Bills: "b",
  //<option value="s">Спецификации счетов</option>
  Specs: "s",
  //<option value="e">Эталоны</option>
  Etalons: "e",
} as const;

export type DataTypeValue = (typeof DataType)[keyof typeof DataType];

// Fetch upload page, get form values:
// - id_user_load — уникальный ID загрузки
// - id_enterprise — берём первый, иначе ошибка
async function prepareUpload(idCall: string): Promise<PrepareUploadData> {
  // idCall is already percent-encoded ("%2F", "%2B"): use as-is, or it gets double-encoded
  const url = `${LOADER_URL}/upload.php/upload.php?idCall=${idCall}`;
  const req = await fetch(url, { credentials: "include" });
  if (!req.ok) {
    throw await httpError("prepareUpload", req);
  }
  const html = await req.text();

  // Parse it
  const doc = new DOMParser().parseFromString(html, "text/html");
  const formNumber = (id: keyof PrepareUploadData): number => {
    // A <select> with no `selected` option reports its first option as the value
    const value = doc.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)?.value;
    if (!value || !Number.isInteger(Number(value))) {
      throw new Error(`upload.php: form field "${id}" is missing or not a number: ${JSON.stringify(value)}`);
    }
    return Number(value);
  };

  return {
    id_user_load: formNumber("id_user_load"),
    id_enterprise: formNumber("id_enterprise"),
  };
}
/** Values the upload form comes pre-filled with. */
interface PrepareUploadData {
  /** Уникальный ID загрузки (hidden input). */
  id_user_load: number;
  /** Подведомственная организация: first <option> of the select. */
  id_enterprise: number;
}

//--- Helper

// Non-2xx response: report the status along with the server's explanation.
// The API answers with `{ "error": "..." }` JSON, the loader with plain text.
async function httpError(step: string, req: Response): Promise<Error> {
  const body = (await req.text()).trim();
  let detail: string;
  try {
    detail = JSON.parse(body).error ?? body;
  } catch {
    detail = body.slice(0, 250);
  }
  return new Error(`${step}: HTTP ${req.status} — ${detail}`);
}
