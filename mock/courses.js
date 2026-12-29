// Khung môn học theo học kì của các ngành.
import { catalog, majors } from './catalog.js';

// Môn của một ngành, xếp lần lượt đại cương, cơ sở, chuyên ngành vào các học kì
function majorSubjects(major) {
  const list = [
    ...(major.level === 'university' ? catalog.generalSubjects.map((name) => [name, 'Đại cương']) : []),
    ...major.baseSubjects.map((name) => [name, 'Cơ sở ngành']),
    ...major.majorSubjects.map((name) => [name, 'Chuyên ngành']),
  ];
  return list.map(([subjectName, kind], i) => {
    const slot = Math.floor((i * catalog.years[major.level] * 2) / list.length);
    return { subjectName, kind, studyYear: Math.floor(slot / 2) + 1, term: slot % 2 ? 'hk2' : 'hk1' };
  });
}

// Mỗi dòng là một môn của một ngành, học trong một học kì
export const courseTerms = majors
  .flatMap((major) =>
    majorSubjects(major).map((subject) => ({ level: major.level, majorId: major.id, majorName: major.name, ...subject })),
  )
  .map((row, i) => ({ id: i + 1, ...row }));
