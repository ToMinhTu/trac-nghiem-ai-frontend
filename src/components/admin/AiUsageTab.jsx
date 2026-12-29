import { useOutletContext, useSearchParams } from 'react-router';
import { api } from '../../api.js';
import { AI_FEATURE } from '../../labels.js';
import { formatDate, formatNumber } from '../../lib/format.js';
import { useApi } from '../../lib/useApi.js';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { Bar } from '../Bar.jsx';
import { DataTable } from '../DataTable.jsx';
import { ErrorState, FieldError, Loading } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';

const RANGES = [[1, 'Hôm nay'], [7, '7 ngày gần đây'], [30, '30 ngày gần đây']];
const NUMBERS = [
  { key: 'callCount', title: 'Lượt gọi', render: (x) => formatNumber(x.callCount) },
  { key: 'errorCount', title: 'Lỗi', render: (x) => formatNumber(x.errorCount) },
  { key: 'tokenCount', title: 'Token', render: (x) => formatNumber(x.tokenCount) },
];

export function AiUsageTab() {
  const [params, setParams] = useSearchParams();
  const days = params.get('days') ?? '1';
  const { data, error, reload } = useApi(`/admin/ai-usage?days=${days}`, { keepData: true });
  return (
    <div className="side">
      <section>
        <SelectField label="Khoảng thời gian" value={days} onChange={(next) => setParams({ tab: 'ai', days: next }, { replace: true })} options={RANGES} />
        {error && <ErrorState message={error} onRetry={reload} />}
        {!data && !error && <Loading />}
        {data && <Usage usage={data} />}
      </section>
      <Limits />
    </div>
  );
}

function Usage({ usage }) {
  const { days, callCount, errorCount, tokenCount, byFeature, byDay } = usage;
  const max = Math.max(...byFeature.map((x) => x.callCount));
  return (
    <>
      <h2>Theo chức năng</h2>
      <p role="status">Tổng {formatNumber(callCount)} lượt gọi, {formatNumber(errorCount)} lỗi, {formatNumber(tokenCount)} token.</p>
      <div className="bars">
        {byFeature.map((x) => <Bar key={x.feature} label={AI_FEATURE[x.feature]} value={x.callCount} max={max} text={`${formatNumber(x.callCount)} lượt`} />)}
      </div>
      <DataTable columns={[{ key: 'feature', title: 'Chức năng', render: (x) => AI_FEATURE[x.feature] }, ...NUMBERS]} rows={byFeature} rowKey={(x) => x.feature} />
      {days > 1 && (
        <>
          <h2>Theo ngày</h2>
          <DataTable columns={[{ key: 'date', title: 'Ngày', render: (x) => formatDate(`${x.date}T00:00`) }, ...NUMBERS]} rows={byDay} rowKey={(x) => x.date} />
        </>
      )}
    </>
  );
}

function Limits() {
  const { data, error, reload } = useApi('/admin/settings');
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return data ? <LimitForm settings={data} /> : <Loading />;
}

const limitError = (text) => (/^\d+$/.test(text.trim()) && Number(text) <= 1000 ? '' : 'Nhập số nguyên từ 0 đến 1.000.');

function LimitForm({ settings }) {
  const { showToast } = useOutletContext();
  const { submit, loading, error, fields } = useSubmit(async ({ teacherDailyLimit, studentDailyLimit }) => {
    failFields({ teacherDailyLimit: limitError(teacherDailyLimit), studentDailyLimit: limitError(studentDailyLimit) });
    await api('/admin/settings', { method: 'PATCH', body: { teacherDailyLimit: Number(teacherDailyLimit), studentDailyLimit: Number(studentDailyLimit) } });
    showToast('Đã lưu giới hạn');
  });
  const field = (name, label) => (
    <label>
      {label}
      <input name={name} inputMode="numeric" defaultValue={settings[name]} aria-invalid={Boolean(fields[name])} />
      <FieldError text={fields[name]} />
    </label>
  );
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>Giới hạn mỗi ngày</h2>
      {field('teacherDailyLimit', 'Mỗi giáo viên, 0 đến 1.000 lượt')}
      {field('studentDailyLimit', 'Mỗi sinh viên, 0 đến 1.000 lượt')}
      <p className="muted">Đặt 0 là tắt AI cho vai trò đó. Có hiệu lực ngay.</p>
      <FieldError text={error} />
      <button disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu giới hạn'}</button>
    </form>
  );
}
