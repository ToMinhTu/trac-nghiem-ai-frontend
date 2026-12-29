// So sánh hai đoạn chữ theo từng từ.
// Trả về { before, after }, mỗi bên là danh sách { text, isChanged } ghép lại đúng bằng đoạn chữ gốc.
export function diffWords(before = '', after = '') {
  const a = before.match(/\s*\S+/g) ?? [];
  const b = after.match(/\s*\S+/g) ?? [];
  const isSame = (i, k) => a[i].trim() === b[k].trim();

  // common[i][k]: số từ chung nhiều nhất của phần còn lại, tính từ từ i và từ k
  const common = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let k = b.length - 1; k >= 0; k--) {
      common[i][k] = isSame(i, k) ? common[i + 1][k + 1] + 1 : Math.max(common[i + 1][k], common[i][k + 1]);
    }
  }

  const result = { before: [], after: [] };
  const add = (side, text, isChanged) => {
    const last = result[side].at(-1);
    if (last?.isChanged === isChanged) last.text += text;
    else result[side].push({ text, isChanged });
  };
  let i = 0;
  let k = 0;
  while (i < a.length || k < b.length) {
    if (i < a.length && k < b.length && isSame(i, k)) {
      add('before', a[i++], false);
      add('after', b[k++], false);
    } else if (k >= b.length || (i < a.length && common[i + 1][k] >= common[i][k + 1])) {
      add('before', a[i++], true);
    } else {
      add('after', b[k++], true);
    }
  }
  return result;
}
