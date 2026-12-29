import { ASSIGNMENT_STATUS } from '../labels.js';

export const StatusTag = ({ status }) => <span className={`tag tag-${status}`}>{ASSIGNMENT_STATUS[status]}</span>;
