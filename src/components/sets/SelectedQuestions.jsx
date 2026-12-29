import { DIFFICULTY } from '../../labels.js';

// "Dễ: 2, Khó: 1"
function countText(questions, nameOf) {
  const counts = new Map();
  questions.forEach((q) => counts.set(nameOf(q), (counts.get(nameOf(q)) ?? 0) + 1));
  return [...counts].map(([name, count]) => `${name}: ${count}`).join(', ');
}

export function SelectedQuestions({ questions, onChange }) {
  function move(index, step) {
    const list = [...questions];
    [list[index], list[index + step]] = [list[index + step], list[index]];
    onChange(list);
  }
  const replace = (index, question) => onChange(questions.map((q, i) => (i === index ? question : q)));

  return (
    <>
      <h2 role="status">{questions.length} câu đã chọn</h2>
      {questions.length === 0 && <p>Đánh dấu câu ở danh sách để thêm vào đây.</p>}
      {questions.length > 0 && (
        <>
          <p className="muted">{countText(questions, (q) => DIFFICULTY[q.difficulty])}<br />{countText(questions, (q) => q.topicName)}</p>
          <ol className="chosen">
            {questions.map((q, i) => (
              <li key={q.id}>
                {q.content}
                <div className="chosen-actions">
                  <button type="button" className="link" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Đưa câu ${i + 1} lên`}>Lên</button>
                  <button type="button" className="link" disabled={i === questions.length - 1} onClick={() => move(i, 1)} aria-label={`Đưa câu ${i + 1} xuống`}>Xuống</button>
                  <button type="button" className="link" onClick={() => onChange(questions.filter((x) => x !== q))} aria-label={`Bỏ câu ${i + 1}`}>Bỏ</button>
                  {q.bankQuestion && !q.refresh && (
                    <button type="button" className="link" onClick={() => replace(i, { ...q.bankQuestion, refresh: true })}>Cập nhật theo ngân hàng</button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}
