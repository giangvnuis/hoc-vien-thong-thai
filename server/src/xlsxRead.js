// Đọc trang tính đầu tiên của file .xlsx, không cần thư viện ngoài.
// Hỗ trợ file do Excel / Google Sheets / LibreOffice / file mẫu của hệ thống tạo ra
// (chuỗi dùng chung sharedStrings, chuỗi nội tuyến, số, logic).
import zlib from 'node:zlib';

const MAX_ENTRY_BYTES = 20 * 1024 * 1024; // chống file nén "bom"

/** Đọc danh bạ ZIP (central directory) → Map tên file → hàm giải nén. */
function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('not-zip');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('not-zip');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const usize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    entries.set(name, () => {
      if (usize > MAX_ENTRY_BYTES) throw new Error('too-big');
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const raw = buf.subarray(start, start + csize);
      if (method === 0) return raw.toString('utf8');
      if (method === 8) return zlib.inflateRawSync(raw, { maxOutputLength: MAX_ENTRY_BYTES }).toString('utf8');
      throw new Error('not-zip');
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

const unesc = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

/** Ghép mọi đoạn <t>…</t> trong một khối (kể cả chữ định dạng nhiều đoạn <r>). */
const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unesc(m[1])).join('');

const colIndex = (ref) => {
  let n = 0;
  for (const ch of /^[A-Z]+/.exec(ref)?.[0] || '') n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

/**
 * @param {Buffer} buf nội dung file .xlsx
 * @returns {string[][]} các hàng của trang tính đầu tiên; ô trống là chuỗi rỗng
 * @throws Error('not-xlsx') khi không phải file .xlsx hợp lệ
 */
export function readXlsx(buf) {
  try {
    const zip = readZip(buf);
    const get = (name) => zip.get(name)?.();

    // Trang tính đầu tiên theo thứ tự trong workbook.
    const wb = get('xl/workbook.xml');
    const rels = get('xl/_rels/workbook.xml.rels');
    if (!wb || !rels) throw new Error('not-xlsx');
    const rid = /<sheet\b[^>]*\br:id="([^"]+)"/.exec(wb)?.[1];
    const relTag = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((t) => new RegExp(`\\bId="${rid}"`).test(t));
    const target = /\bTarget="([^"]+)"/.exec(relTag || '')?.[1];
    if (!target) throw new Error('not-xlsx');
    const sheetXml = get(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
    if (!sheetXml) throw new Error('not-xlsx');

    const sst = get('xl/sharedStrings.xml');
    const shared = sst ? [...sst.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1])) : [];

    const rows = [];
    for (const rowM of sheetXml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
      const rowNo = Number(/\br="(\d+)"/.exec(rowM[1])?.[1]) || rows.length + 1;
      const cells = [];
      for (const cm of rowM[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = cm[1];
        const inner = cm[2] || '';
        const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
        const type = /\bt="([^"]+)"/.exec(attrs)?.[1];
        let value = '';
        if (type === 'inlineStr') value = textOf(inner);
        else {
          const v = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1];
          if (v !== undefined) value = type === 's' ? shared[Number(v)] ?? '' : unesc(v);
          if (type === 'b') value = v === '1' ? 'TRUE' : 'FALSE';
        }
        cells[ref ? colIndex(ref) : cells.length] = value;
      }
      rows[rowNo - 1] = Array.from(cells, (c) => c ?? '');
    }
    return Array.from(rows, (r) => r ?? []);
  } catch {
    throw new Error('not-xlsx');
  }
}
