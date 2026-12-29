// Hiểu yêu cầu gõ trong khung chat, có dấu hoặc không dấu. Bản thật để Gemini làm việc này.
import { courseTerms } from './courses.js';

export const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

const IT = 'Công nghệ thông tin';

// Môn của một ngành. Trùng tên thì ưu tiên ngành và bậc học của người dùng.
function findMajorSubject(s, level, majorId) {
  const rank = (c) => c.subjectName.length * 10 + (c.level === level) * 2 + (c.majorId === majorId);
  return courseTerms
    .filter((c) => s.includes(` ${plain(c.subjectName)} `))
    .reduce((best, c) => (!best || rank(c) > rank(best) ? c : best), null);
}

function findDifficulty(raw, s) {
  const low = raw.normalize('NFC').toLowerCase();
  if (/trộn|đủ mức|mọi mức/.test(low) || /\btron\b/.test(s)) return 'mix';
  if (/trung bình|vừa phải/.test(low) || /\strung binh\s/.test(s)) return 'medium';
  // Viết không dấu thì "de" là "đề" hoặc "dễ": "cau de toan" là đề toán, "cau de mon csdl" là câu dễ
  const isBareEasy = /(?<!\p{L})c[aâ]+u (?:h[oỏ]i )?de (?=m[oô]n |v[eề] |\s*$)/u.test(` ${low.replace(/[.,;:!?]/g, ' ')} `);
  if (/dễ/.test(low) || /\bmuc de\b/.test(s) || isBareEasy) return 'easy';
  if (/\skho\s/.test(s) && !/kho (de|cau)\b/.test(s)) return 'hard';
  return null;
}

// now: { courseTermId, count, difficulty, topicName } đang dùng. topicsOf(courseTermId) trả về các chủ đề có câu.
// Trả về { config, hasSubject, hasCount, isRequest, problem }
export function understand(raw, now, user, topicsOf) {
  const s = ` ${plain(raw)
    .replace(/[.,;:!?"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
  const current = courseTerms.find((c) => c.id === now.courseTermId);
  const count = s.match(/(\d+)\s*(?:ca+u|question)/);
  const difficulty = findDifficulty(raw, s);

  const level = current?.level ?? user.level ?? 'college';
  const inIT = (name, wanted) => courseTerms.find((c) => c.subjectName === name && c.level === wanted && c.majorName === IT);

  let course = null;
  let problem = '';
  if (/cnpm|cong nghe phan mem/.test(s)) course = inIT('Công nghệ phần mềm', 'university');
  else if (/csdl|co so du lieu|\ssql\s/.test(s)) course = inIT('Cơ sở dữ liệu', level);
  else {
    course = findMajorSubject(s, level, current?.majorId ?? user.majorId);
    // "đề toán", "toán 10", "văn lớp 12": không có tên môn đầy đủ, hoặc là môn phổ thông
    const isSchool = /\blop (1[0-2]|[1-9])\b/.test(s) || /\b(toan|van|ly|hoa|sinh|su|dia|anh) (1[0-2]|[1-9])\b(?! ca+u)/.test(s);
    if (!course && isSchool) problem = 'Web chỉ có môn của bậc cao đẳng và đại học. Bạn nhắn tên môn trong ngành nhé, ví dụ Công nghệ phần mềm.';
    else if (!course && /\smon\s+[a-z]|(cau|de)\s+toan\s/.test(s)) problem = 'Mình chưa nhận ra môn bạn cần. Bạn viết đủ tên môn nhé, ví dụ Công nghệ phần mềm.';
  }

  const chosen = course ?? current;
  const topicName = topicsOf(chosen?.id).find((topic) =>
    plain(topic)
      .split(/ va |, /)
      .some((word) => new RegExp(`(ve|phan|chuong|chu de) ${word}\\b`).test(s)),
  );
  const keepTopic = !course && !count && chosen === current;
  return {
    problem,
    hasSubject: Boolean(course),
    hasCount: Boolean(count),
    isRequest: Boolean(course || count || difficulty || topicName),
    config: {
      courseTermId: chosen?.id ?? null,
      count: count ? Number(count[1]) : now.count,
      difficulty: difficulty ?? (course ? 'mix' : now.difficulty),
      topicName: topicName ?? (keepTopic ? now.topicName : null),
    },
  };
}
