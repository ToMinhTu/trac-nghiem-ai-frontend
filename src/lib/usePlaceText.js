import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { LEVEL } from '../labels.js';

// Dòng "Đại học, ngành Kế toán, năm 2" của sinh viên
export function usePlaceText({ level, majorId, studyYear }) {
  const [major, setMajor] = useState(null);

  useEffect(() => {
    let isCurrent = true;
    // Không tải được tên ngành thì bỏ qua, phần còn lại vẫn đọc được.
    if (majorId) {
      api('/catalog/majors').then((majors) => isCurrent && setMajor(majors.find((m) => m.id === majorId)), () => {});
    }
    return () => { isCurrent = false; };
  }, [majorId]);

  if (!level) return '';
  return [LEVEL[level], major && major.id === majorId && `ngành ${major.name}`, studyYear && `năm ${studyYear}`].filter(Boolean).join(', ');
}
