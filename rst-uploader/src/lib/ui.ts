import { DataType, DataTypeValue } from "../lib/api.js";

export type DataTypeKey = keyof typeof DataType;

/** Русские названия типов, как в выпадающем списке на сайте */
export const DATA_TYPE_LABELS: Record<DataTypeKey, string> = {
  Clients: "Клиенты",
  Agreements: "Договоры",
  Bills: "Счета",
  Specs: "Спецификации счетов",
  Etalons: "Эталоны",
};

/** С какой цифры начинается имя файла для типа: Клиенты -> "1-*.xlsx", Договоры -> "2-*.xlsx", ... */
export const FILE_PREFIX = {
  Clients: 1,
  Agreements: 2,
  Bills: 3,
  Specs: 4,
  Etalons: 5,
} as const satisfies Partial<Record<DataTypeKey, FilePrefix>>;

/** Первая цифра имени файла: 1 | 2 | 3 | 4 */
export type FilePrefix = 1 | 2 | 3 | 4 | 5;

/** Тип данных по первой цифре имени файла: "1-*.xlsx" -> Клиенты, "2-*.xlsx" -> Договоры, ...
 * Должна содержать каждую цифру из FILE_PREFIX */
export const DATA_TYPE_BY_PREFIX: Record<FilePrefix, DataTypeValue> = {
  1: DataType.Clients,
  2: DataType.Agreements,
  3: DataType.Bills,
  4: DataType.Specs,
  5: DataType.Etalons,
} as const satisfies Partial<Record<FilePrefix, DataTypeValue>>;
