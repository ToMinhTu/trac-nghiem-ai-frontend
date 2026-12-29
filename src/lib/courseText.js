import { LEVEL, TERM } from '../labels.js';

// Chữ cho một môn trong một học kì: { subjectName, level, majorName, studyYear, term }
export const termText = ({ studyYear, term }) => `Năm ${studyYear}, ${TERM[term].toLowerCase()}`;

// "Đại học, ngành Công nghệ thông tin"
export const placeText = ({ level, majorName }) => `${LEVEL[level]}, ngành ${majorName}`;

// "Giải tích, Đại học, ngành Công nghệ thông tin, năm 1, học kì 1"
export const courseText = (course) => `${course.subjectName}, ${placeText(course)}, ${termText(course).toLowerCase()}`;

// "Chương 4: Kiểm thử". position trống khi chủ đề không còn trong môn
export const chapterText = (position, name) => (position ? `Chương ${position}: ${name}` : name);

// "Công nghệ phần mềm, đại học ngành Công nghệ thông tin, phần Kiểm thử"
export const quizText = ({ subjectName, level, majorName }, topicName) =>
  `${subjectName}, ${LEVEL[level].toLowerCase()} ngành ${majorName}${topicName ? `, phần ${topicName}` : ''}`;
