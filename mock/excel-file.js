// Tệp Excel có tên do giáo viên đặt
import { cleanFileName } from '../src/lib/fileName.js';
import { writeXlsx, XLSX_TYPE } from './xlsx.js';

// "08:00 30/12/2026"
export const fullTime = (value) =>
  value ? `${new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ${new Date(value).toLocaleDateString('vi-VN')}` : '';

// top: các dòng thông tin ở đầu, heads: tên cột, rows: dữ liệu
export function excelFile({ fileName, suggested, sheet, top, heads, rows }) {
  const name = cleanFileName(fileName) || cleanFileName(suggested);
  const widths = heads.map((head, i) => Math.min(60, Math.max(...[head, ...rows.map((r) => r[i] ?? '')].map((x) => String(x).length)) + 3));
  const content = writeXlsx([...top, [], heads, ...rows], { sheet, widths, boldCount: top.length + 2 });
  return { file: { name: `${name}.xlsx`, type: XLSX_TYPE, content } };
}
