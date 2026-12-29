import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router';
import { api } from '../api.js';
import { CourseTermPicker } from '../components/CourseTermPicker.jsx';
import { ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SelectField } from '../components/SelectField.jsx';
import { useApi } from '../lib/useApi.js';
import { chapterText } from '../lib/courseText.js';
import { failFields, useSubmit } from '../lib/useSubmit.js';

// Chương của tài liệu, để lộ trình học của sinh viên dẫn tới đúng bài
function TopicField({ courseTermId, value, onChange, errorText }) {
  const { data, error, reload } = useApi(`/course-terms/${courseTermId}/topics`);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.length) return <p className="muted">Môn này chưa có danh sách chương.</p>;
  return (
    <SelectField label="Chương" value={value ?? ''} onChange={(id) => onChange(Number(id) || null)} options={[['', 'Chưa chọn chương'], ...data.map((t, i) => [t.id, chapterText(i + 1, t.name)])]} error={errorText} />
  );
}

export function MaterialNewPage() {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [courseTermId, setCourseTermId] = useState(null);
  const [topicId, setTopicId] = useState(null);
  const { submit, loading, error, fields } = useSubmit(async (form) => {
    failFields({
      courseTermId: courseTermId ? '' : 'Bạn hãy chọn môn và học kì.',
      title: form.title.trim() ? '' : 'Nhập tên tài liệu.',
      body: form.body.trim().length < 20 ? 'Nội dung cần ít nhất 20 ký tự.' : '',
    });
    await api('/materials', { method: 'POST', body: { ...form, courseTermId, topicId } });
    showToast('Đã đăng tài liệu');
    navigate('/my-materials');
  });

  return (
    <>
      <PageHeader title="Thêm tài liệu ôn" />
      <form className="panel" noValidate onSubmit={submit}>
        <CourseTermPicker value={courseTermId} onChange={(id) => { setCourseTermId(id); setTopicId(null); }} error={fields.courseTermId} />
        {courseTermId && <TopicField courseTermId={courseTermId} value={topicId} onChange={setTopicId} errorText={fields.topicId} />}
        <label>
          Tên tài liệu
          <input name="title" maxLength={200} aria-invalid={Boolean(fields.title)} />
          <FieldError text={fields.title} />
        </label>
        <label>
          Nội dung
          <textarea className="long-text" name="body" maxLength={20000} aria-describedby="body-hint" aria-invalid={Boolean(fields.body)} />
          <FieldError text={fields.body} />
          <small id="body-hint">Dán nội dung bài học vào đây. Mỗi đoạn cách nhau một dòng trống.</small>
        </label>
        <label>
          Ví dụ, không bắt buộc
          <input name="example" maxLength={1000} aria-invalid={Boolean(fields.example)} />
          <FieldError text={fields.example} />
        </label>
        <FieldError text={error} />
        <div className="actions">
          <button disabled={loading}>{loading ? 'Đang đăng...' : 'Đăng tài liệu'}</button>
          <Link className="button secondary" to="/my-materials">Hủy</Link>
        </div>
      </form>
    </>
  );
}
