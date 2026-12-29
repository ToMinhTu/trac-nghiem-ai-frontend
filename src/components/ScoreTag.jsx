import { SCORE_STATUS } from '../labels.js';

const TAG = { absent: 'tag-rejected', not_started: 'tag-closed', doing: '' };

// Trạng thái của một sinh viên trong một bài kiểm tra
export const ScoreTag = ({ status }) => <span className={`tag ${TAG[status] ?? 'tag-open'}`}>{SCORE_STATUS[status]}</span>;
