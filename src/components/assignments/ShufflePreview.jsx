import { useEffect, useRef, useState } from 'react';
import { api } from '../../api.js';
import { LETTERS } from '../../lib/question.js';
import { FieldError } from '../Feedback.jsx';

// Xem thử đề của hai sinh viên sau khi trộn. settings đổi thì bỏ kết quả cũ.
export function ShufflePreview({ setId, versionNumber, classId, shuffleQuestions, shuffleOptions }) {
  const settings = { setId, versionNumber, classId, shuffleQuestions, shuffleOptions };
  const key = JSON.stringify(settings);
  const [students, setStudents] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(key);
  latest.current = key;

  useEffect(() => { setStudents(null); setError(''); }, [key]);

  async function preview() {
    setLoading(true);
    setError('');
    try {
      const result = await api('/assignments/preview-shuffle', { method: 'POST', body: settings });
      if (latest.current === key) setStudents(result.students);
    } catch (err) {
      if (latest.current === key) setError(err.message);
    }
    setLoading(false);
  }

  return (
    <div className="field-block">
      <button type="button" className="secondary" disabled={loading} onClick={preview}>{loading ? 'Đang trộn...' : students ? 'Trộn lại để xem' : 'Xem thử đề của hai sinh viên'}</button>
      <FieldError text={error} />
      {students && (
        <div className="compare" role="status">
          {students.map((student) => (
            <section key={student.name}>
              <h3>{student.name}</h3>
              <ol className="peek">
                {student.questions.map((q) => (
                  <li key={q.content}>{q.content}<small>{q.options.map((text, i) => `${LETTERS[i]}. ${text}`).join('; ')}</small></li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
