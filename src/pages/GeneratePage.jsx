import { useState } from 'react';
import { api } from '../api.js';
import { AiOut } from '../components/AiLock.jsx';
import { ErrorState, Loading, NoSubjects } from '../components/Feedback.jsx';
import { LinkTabs } from '../components/LinkTabs.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { DraftReview } from '../components/questions/DraftReview.jsx';
import { GenerateForm } from '../components/questions/GenerateForm.jsx';
import { useApi } from '../lib/useApi.js';
import { AI_TABS } from '../menu.js';

export function GeneratePage() {
  const subjects = useApi('/subjects');
  const quota = useApi('/ai/quota');
  const [settings, setSettings] = useState({ source: 'text', text: '', subjectId: null, count: 6, type: 'single', difficulty: 'easy' });
  const [status, setStatus] = useState('form');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const failed = [subjects, quota].find((x) => x.error);
  const current = { ...settings, subjectId: settings.subjectId ?? subjects.data?.[0]?.id };
  const draft = (options) =>
    api('/ai/generate-questions', { method: 'POST', body: { ...current, text: current.text.trim(), count: Number(current.count), ...options } });

  async function generate() {
    setError('');
    setStatus('working');
    try {
      setResult(await draft());
      setStatus('review');
    } catch (err) {
      // Backend đã ghi rõ lý do (hết lượt, AI quá tải, không gọi được AI), nên hiện nguyên văn
      setError(err.message || '');
      setStatus('failed');
    }
    quota.reload();
  }

  if (status === 'review') {
    return (
      <DraftReview
        result={result}
        subjectId={current.subjectId}
        subjects={subjects.data}
        redo={async (exclude) => (await draft({ count: 1, exclude })).questions[0]}
        onBack={() => { setStatus('form'); quota.reload(); }}
      />
    );
  }

  const { remaining, limit } = quota.data ?? {};
  return (
    <>
      <PageHeader title="Sinh câu hỏi bằng AI" description={limit > 0 && `Hôm nay bạn còn ${remaining}/${limit} lượt.`} />
      {status === 'working' && (
        <div className="panel working" role="status">
          <h2>AI đang đọc tài liệu và soạn câu hỏi</h2>
          <i />
          <p>Thường mất dưới 60 giây.</p>
        </div>
      )}
      {status !== 'working' && (
        <>
          <LinkTabs label="Cách sinh câu hỏi" tabs={AI_TABS} />
          {status === 'failed' && (
            <div className="problem" role="alert">
              <strong>{error || 'AI chưa trả lời được.'}</strong> Tài liệu và cài đặt của bạn vẫn còn{!error && ', bạn bấm sinh lại để thử'}.
            </div>
          )}
          <AiOut quota={quota.data} />
          {failed && <ErrorState message={failed.error} onRetry={failed.reload} />}
          {!failed && (!subjects.data || !quota.data) && <Loading />}
          {!failed && subjects.data?.length === 0 && <NoSubjects />}
          {!failed && subjects.data?.length > 0 && quota.data && (
            <GenerateForm
              settings={current}
              onChange={(change) => setSettings((old) => ({ ...old, ...change }))}
              subjects={subjects.data}
              disabled={remaining === 0}
              onGenerate={generate}
            />
          )}
        </>
      )}
    </>
  );
}
