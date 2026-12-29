import { useState } from 'react';
import { api } from '../../api.js';
import { useApi } from '../../lib/useApi.js';
import { AiLock, AiOut } from '../AiLock.jsx';
import { FieldError } from '../Feedback.jsx';
import { SourceTag } from '../questions/QuestionView.jsx';

// Lời khuyên của AI cho một môn. Lộ trình ở trên do hệ thống tính nên AI lỗi vẫn dùng được.
export function StudyAdvice({ data }) {
  const quota = useApi('/ai/quota');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { subjectId, answeredCount, neededCount } = data;

  async function ask() {
    setLoading(true);
    setError('');
    try {
      setResult(await api('/ai/study-suggestions', { method: 'POST', body: { subjectId } }));
    } catch (err) {
      setError(`${err.message} Bạn vẫn làm được theo lộ trình ở trên.`);
      quota.reload();
    }
    setLoading(false);
  }

  return (
    <section className="panel">
      <h2>Gợi ý ôn tập <SourceTag source="ai" /></h2>
      {result && (
        <div role="status">
          <p>{result.advice}</p>
          {result.mock && <p className="muted">Nội dung mẫu, chưa gọi Gemini. Số liệu lấy từ kết quả của bạn.</p>}
        </div>
      )}
      {!result && answeredCount < neededCount && (
        <p>Cần ít nhất {neededCount} câu đã xem đáp án để gợi ý. Bạn có {answeredCount} câu, còn thiếu {neededCount - answeredCount} câu.</p>
      )}
      {!result && answeredCount >= neededCount && (
        <>
          <AiLock lock={quota.data?.lockedBy} />
          <AiOut quota={quota.data} />
          <p>AI đọc tỷ lệ đúng theo chương và viết lời khuyên riêng cho bạn. Tên và email không được gửi đi.</p>
          <FieldError text={error} />
          <button type="button" disabled={loading || Boolean(quota.data?.lockedBy) || quota.data?.remaining === 0} onClick={ask}>{loading ? 'Đang xin gợi ý...' : 'Xin gợi ý'}</button>
        </>
      )}
    </section>
  );
}
