// Đọc và ghi trang tính đầu tiên của tệp XLSX.
import { escapeXml, readZip, unescapeXml, writeZip } from './zip.js';

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const columnName = (i) => (i < 26 ? '' : columnName(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));
const columnIndex = (name) => [...name].reduce((sum, c) => sum * 26 + c.charCodeAt(0) - 64, 0) - 1;

// rows: mảng các dòng, mỗi ô là chữ hoặc số. Chữ luôn ghi dạng chữ nên Excel không hiểu là công thức.
// boldCount: số dòng đầu in đậm, widths: độ rộng từng cột
export function writeXlsx(rows, { sheet = 'Sheet1', widths = [], boldCount = 0 } = {}) {
  const cell = (value, r, c) => {
    const at = `r="${columnName(c)}${r + 1}" s="${r < boldCount ? 1 : 0}"`;
    if (typeof value === 'number') return `<c ${at}><v>${value}</v></c>`;
    return value === '' || value == null
      ? ''
      : `<c ${at} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
  };
  const lines = rows.map((row, r) => `<row r="${r + 1}">${row.map((value, c) => cell(value, r, c)).join('')}</row>`).join('');
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
  return writeZip({
    '[Content_Types].xml': `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${XLSX_TYPE}.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets><sheet name="${escapeXml(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': `${HEAD}<worksheet xmlns="${MAIN}">${cols && `<cols>${cols}</cols>`}<sheetData>${lines}</sheetData></worksheet>`,
  });
}

const textOf = (xml) => unescapeXml([...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join(''));

// Trả về [{ row: số dòng trong Excel, cells: ['...'] }], bỏ dòng trống
export function readXlsx(buffer) {
  const read = readZip(buffer);
  const sheet = read('xl/worksheets/sheet1.xml');
  if (!sheet) throw new Error('Không có trang tính');
  const shared = [...read('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const rows = [];
  for (const [, attributes, content] of sheet.matchAll(/<row\s([^>]*[^/])>([\s\S]*?)<\/row>/g)) {
    const cells = [];
    for (const [, cellAttributes, inner = ''] of content.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const type = cellAttributes.match(/\bt="(\w+)"/)?.[1];
      const value = unescapeXml(inner.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? '');
      cells[columnIndex(cellAttributes.match(/\br="([A-Z]+)/)[1])] =
        type === 's' ? shared[Number(value)] : type === 'inlineStr' ? textOf(inner) : value;
    }
    const filled = Array.from(cells, (value) => String(value ?? '').trim());
    if (filled.some(Boolean)) rows.push({ row: Number(attributes.match(/\br="(\d+)"/)[1]), cells: filled });
  }
  return rows;
}
