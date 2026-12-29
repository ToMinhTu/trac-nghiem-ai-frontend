// Bộ đề, bài giao và lượt làm mẫu
import { databaseTerm, softwareTerm } from './material-data.js';
import { score } from './attempts.js';
import { snapshot } from './snapshot.js';

const DAY = 24 * 60 * 60 * 1000;
const at = (days) => new Date(Date.now() + days * DAY).toISOString();

// Sinh viên của lớp mẫu CNPM K21 nhóm 2
export const CLASS_MEMBERS = [2, 8, 9, 10, 11, 12, 13];

// Đề ôn tập công khai: [mã, người tạo, môn, môn của ngành, số phút, tên, câu hỏi, sao theo mã sinh viên]
const PUBLIC_SETS = [
  [11, 1, 1, softwareTerm, 20, 'Yêu cầu phần mềm', [9, 10, 11, 12], { 12: 4, 5: 5, 8: 4, 9: 5, 10: 3 }],
  [12, 4, 1, softwareTerm, 10, 'Thu thập yêu cầu', [11, 12], { 8: 2, 11: 3 }],
  [13, 4, 1, softwareTerm, 10, 'Quy trình phát triển phần mềm', [19, 20, 21, 22], { 8: 4, 9: 5 }],
  [14, 4, 2, databaseTerm, 10, 'Khóa và quan hệ giữa các bảng', [16, 23, 24, 25], { 9: 5, 10: 4, 11: 4 }],
  [15, 4, 2, databaseTerm, 15, 'Ôn tập SQL cơ bản', [16, 18, 26], { 8: 5, 9: 5, 10: 4, 11: 5, 12: 5 }],
];

const DESCRIPTIONS = {
  11: 'Ôn tập chương 2',
  12: 'Câu hỏi ngắn cho người mới',
  15: 'Khóa, lọc và nhóm dữ liệu',
};
// Nhận xét mẫu theo mã bộ đề: [người viết, nội dung, số ngày trước]
const COMMENTS = {
  11: [
    [5, 'Câu hỏi sát bài giảng, lời giải dễ hiểu.', 3],
    [4, 'Câu 1 nên viết rõ hơn, mình có gửi đề xuất.', 1],
  ],
  15: [[8, 'Đề ngắn, phù hợp để ôn nhanh trước giờ học.', 4]],
};

// Đóng góp mẫu. Bản cũ và bản mới của câu hỏi đều được chụp lại lúc gửi.
export function createContributions(sets) {
  const oldOf = (setId, index) => sets.find((s) => s.id === setId).versions[0].questions[index];
  const [requirement, measure, key] = [oldOf(11, 0), oldOf(11, 1), oldOf(15, 0)];
  return [
    {
      id: 1,
      setId: 11,
      userId: 4,
      baseVersion: 1,
      note: 'Làm rõ câu 1 và thêm một câu về yêu cầu chức năng.',
      status: 'pending',
      reply: '',
      versionNumber: null,
      createdAt: at(-0.8),
      changes: [
        {
          id: 1,
          type: 'edit',
          decision: null,
          oldQuestion: requirement,
          newQuestion: {
            ...requirement,
            content: 'Yêu cầu nào sau đây là yêu cầu phi chức năng của hệ thống thi trực tuyến?',
            options: requirement.options.map((o, i) => (i === 2 ? { ...o, content: 'Giáo viên tạo được đề thi' } : o)),
          },
        },
        {
          id: 2,
          type: 'add',
          decision: null,
          oldQuestion: null,
          newQuestion: {
            ...requirement,
            id: null,
            content: 'Yêu cầu chức năng mô tả điều gì?',
            explanation: 'Yêu cầu chức năng nói về việc hệ thống phải làm.',
            options: [
              'Hệ thống làm được việc gì',
              'Hệ thống chạy nhanh đến đâu',
              'Máy chủ đặt ở đâu',
              'Dự án có bao nhiêu người',
            ].map((content, i) => ({ key: 'abcd'[i], content, isCorrect: i === 0 })),
          },
        },
      ],
    },
    {
      id: 2,
      setId: 15,
      userId: 1,
      baseVersion: 1,
      note: 'Nói rõ câu hỏi về khóa chính.',
      status: 'rejected',
      reply: 'Câu hiện tại đã đủ rõ, mình giữ nguyên.',
      versionNumber: null,
      createdAt: at(-5),
      changes: [
        {
          id: 3,
          type: 'edit',
          decision: 'rejected',
          oldQuestion: key,
          newQuestion: { ...key, content: 'Khóa chính của một bảng dùng để làm gì?' },
        },
      ],
    },
    {
      id: 3,
      setId: 11,
      userId: 8,
      baseVersion: 1,
      note: 'Mình làm sai câu này vì chưa hiểu "số đo" là gì, nên thêm ví dụ.',
      status: 'pending',
      reply: '',
      versionNumber: null,
      createdAt: at(-0.25),
      changes: [
        {
          id: 4,
          type: 'edit',
          decision: null,
          oldQuestion: measure,
          newQuestion: {
            ...measure,
            options: measure.options.map((o, i) =>
              i === 1 ? { ...o, content: 'Vì không có số đo để kiểm chứng, ví dụ số giây' } : o,
            ),
          },
        },
      ],
    },
  ];
}

export function createSets(questions, subjects) {
  const pick = (...ids) =>
    ids.map((id) =>
      snapshot(
        questions.find((q) => q.id === id),
        subjects,
      ),
    );
  const base = { description: '', subjectId: 1, kind: 'test', ownerId: 1, sourceName: null };
  const sets = [
    {
      ...base,
      id: 1,
      title: 'Ôn tập CNPM',
      kind: 'practice',
      courseTermId: softwareTerm,
      durationMinutes: 10,
      classId: 1,
      ratings: { 4: 4, 8: 5 },
      versions: [
        { number: 1, note: 'Bản đầu', createdAt: at(-12), questions: pick(1, 2) },
        { number: 2, note: 'Thêm câu kiểm thử', createdAt: at(-9), questions: pick(1, 2, 3) },
      ],
    },
    {
      ...base,
      id: 2,
      title: 'Kiểm tra CNPM',
      versions: [{ number: 1, note: 'Bản đầu', createdAt: at(-8), questions: pick(5, 4, 6) }],
    },
    {
      ...base,
      id: 3,
      title: 'Kiểm tra quy trình phần mềm',
      versions: [{ number: 1, note: 'Bản đầu', createdAt: at(-10), questions: pick(19, 20, 21, 22, 7) }],
    },
    {
      ...base,
      id: 4,
      ownerId: 4,
      subjectId: 2,
      title: 'Kiểm tra SQL giữa kì',
      sharedWith: [1],
      versions: [{ number: 1, note: 'Bản đầu', createdAt: at(-7), questions: pick(16, 17, 18, 25, 26) }],
    },
    {
      ...base,
      id: 5,
      title: 'Quy trình phần mềm, đề 15 phút',
      description: 'Chưa soát lại',
      versions: [{ number: 1, note: 'Bản đầu', createdAt: at(-2), questions: pick(19, 27, 28, 29, 30, 31) }],
    },
    ...PUBLIC_SETS.map(([id, ownerId, subjectId, courseTermId, durationMinutes, title, questionIds, ratings]) => ({
      ...base,
      id,
      ownerId,
      subjectId,
      title,
      kind: 'practice',
      courseTermId,
      durationMinutes,
      classId: null,
      ratings,
      versions: [
        {
          number: 1,
          note: 'Bản đầu',
          createdAt: at(-10),
          questions: pick(...questionIds),
        },
      ],
    })),
  ].map((set) => ({
    sharedWith: [],
    ratings: {},
    ...set,
    description: DESCRIPTIONS[set.id] ?? set.description,
    // Lượt làm từ trước, không có bài làm chi tiết
    pastPlays: Object.keys(set.ratings ?? {}).length * 7,
    comments: (COMMENTS[set.id] ?? []).map(([userId, content, days], i) => ({
      id: set.id * 1000 + i,
      userId,
      content,
      createdAt: at(-days),
    })),
  }));

  const test = {
    teacherId: 1,
    kind: 'test',
    versionNumber: 1,
    shuffleQuestions: false,
    shuffleOptions: false,
    sendReminder: true,
    announced: [],
  };
  const assignments = [
    // Mỗi đề ôn tập có sẵn một bài mở thường xuyên, luôn dùng phiên bản mới nhất
    { id: 1, setId: 1, teacherId: 1, kind: 'practice', opensAt: at(-12), closesAt: null, announced: [] },
    ...PUBLIC_SETS.map(([id, teacherId]) => ({
      id,
      setId: id,
      teacherId,
      kind: 'practice',
      opensAt: at(-10),
      closesAt: null,
      announced: [],
    })),
    {
      ...test,
      id: 2,
      setId: 2,
      title: 'Kiểm tra CNPM',
      classId: 1,
      opensAt: at(-1),
      closesAt: at(3),
      durationMinutes: 5,
      resultRelease: 'submit',
    },
    {
      ...test,
      id: 3,
      setId: 3,
      title: 'Kiểm tra quy trình phần mềm',
      classId: 1,
      opensAt: at(-6),
      closesAt: at(-4),
      durationMinutes: 15,
      resultRelease: 'close',
      announced: ['soon', 'closed'],
    },
    {
      ...test,
      id: 4,
      setId: 3,
      title: 'Kiểm tra cuối chương Quy trình',
      classId: 1,
      opensAt: at(3),
      closesAt: at(4),
      durationMinutes: 20,
      shuffleQuestions: true,
      shuffleOptions: true,
      resultRelease: 'close',
    },
  ];

  // Thư nhắc của các bài mẫu. Thư của Bùi Hà My bị lỗi để thử nút Gửi lại.
  const assignmentEmails = assignments
    .filter((a) => a.sendReminder)
    .flatMap((a) => CLASS_MEMBERS.map((studentId) => ({ a, studentId })))
    .map(({ a, studentId }, i) => {
      const sendAt = new Date(new Date(a.opensAt) - DAY).toISOString();
      const status = sendAt > at(0) ? 'pending' : a.id === 2 && studentId === 13 ? 'failed' : 'sent';
      return { id: i + 1, assignmentId: a.id, studentId, type: 'reminder', status, sendAt, sentAt: status === 'sent' ? sendAt : null };
    });

  // [mã sinh viên, đáp án của từng câu]. Câu 3 có ít người đúng để thấy cảnh báo ở trang thống kê.
  const answers = [
    [8, 'a', 'b', 'c', 'a', 'abc'],
    [9, 'a', 'b', 'a', 'a', 'ab'],
    [10, 'b', 'b', 'b', 'a', 'abc'],
    [11, 'a', 'c', 'a', 'b', ''],
    [12, 'a', 'b', 'd', 'a', 'abc'],
    [13, 'c', 'a', 'b', 'a', 'ad'],
  ];
  const attempts = answers.map(([studentId, ...choices], i) => {
    const list = structuredClone(sets[2].versions[0].questions);
    const startedAt = Date.now() - 5 * DAY + i * 600_000;
    const attempt = {
      id: 20 + i,
      assignmentId: 3,
      studentId,
      attemptNo: 1,
      versionNumber: 1,
      startedAt,
      expiresAt: startedAt + 15 * 60_000,
      submittedAt: new Date(startedAt + (8 + i) * 60_000).toISOString(),
      submitType: { 11: 'auto', 12: 'late_sync' }[studentId] ?? 'manual',
      questions: list,
      answers: Object.fromEntries(list.map((q, k) => [q.id, [...choices[k]]])),
      flags: {},
      explanations: {},
    };
    return { ...attempt, score: score(attempt) };
  });

  // Phạm Quốc Bảo đã làm đề Yêu cầu phần mềm nên gửi được đóng góp. Câu 2 làm sai.
  const list = structuredClone(sets.find((s) => s.id === 11).versions[0].questions);
  const startedAt = Date.now() - 2 * DAY;
  const practice = {
    id: 30,
    assignmentId: 11,
    studentId: 8,
    attemptNo: 1,
    versionNumber: 1,
    startedAt,
    expiresAt: startedAt + 20 * 60_000,
    submittedAt: new Date(startedAt + 7 * 60_000).toISOString(),
    submitType: 'manual',
    questions: list,
    answers: { 9: ['b'], 10: ['a'], 11: ['a', 'b', 'c'], 12: ['a'] },
    flags: {},
    explanations: {},
  };
  attempts.push({ ...practice, score: score(practice) });
  return { sets, assignments, assignmentEmails, attempts };
}
