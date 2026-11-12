import ExcelJS from 'exceljs';

/** Definición de una columna para exportar: título visible + clave del objeto. */
export interface ExportColumn<T> {
  header: string;
  key: keyof T & string;
  width?: number;
}

/** Marca BOM de UTF-8: le indica a Excel que el archivo está en UTF-8. */
const UTF8_BOM = String.fromCharCode(0xfeff);

/** Escapa un valor para CSV: si tiene ; " o saltos de línea, va entre comillas. */
const escapeCsv = (value: string) =>
  /[";\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

/**
 * Genera un CSV pensado para Excel en español:
 *  - separador ";" (Excel en español usa "," como separador decimal)
 *  - BOM UTF-8 al inicio (byte order mark) para que respete tildes y ñ
 */
export function toCsv<T extends Record<string, string>>(
  columns: ExportColumn<T>[],
  rows: T[],
): Buffer {
  const header = columns.map((col) => escapeCsv(col.header)).join(';');
  const lines = rows.map((row) => columns.map((col) => escapeCsv(row[col.key] ?? '')).join(';'));
  return Buffer.from(UTF8_BOM + [header, ...lines].join('\r\n'), 'utf8');
}

/** Genera un archivo Excel (.xlsx) con exceljs: encabezado en negrita y filtros. */
export async function toXlsx<T extends Record<string, string>>(
  sheetName: string,
  columns: ExportColumn<T>[],
  rows: T[],
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'NetworkingHub';
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));

  sheet.columns = columns.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width ?? 22,
  }));
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true };
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };

  const data = await workbook.xlsx.writeBuffer();
  return Buffer.from(data as ArrayBuffer);
}
