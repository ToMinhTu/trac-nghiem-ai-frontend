import { useState } from 'react';
import { changeType } from '../../lib/question.js';
import { DIFFICULTY, QUESTION_TYPE } from '../../labels.js';
import { FieldError } from '../Feedback.jsx';
import { SelectField } from '../SelectField.jsx';
import { ImageField } from './ImageField.jsx';
import { OptionsField } from './OptionsField.jsx';
import { QuestionImage } from './QuestionView.jsx';

const NEW_TOPIC = '+';

// Các ô của một câu hỏi, dùng ở trang soạn câu và trang duyệt câu nháp.
// value có dạng emptyQuestion trong lib/question.js, errors do checkQuestion trả về.
// canUpload là false thì chỉ xem ảnh, không đổi được.
// onChange nhận một hàm từ câu cũ ra câu mới, để ảnh tải lên xong không đè chữ vừa gõ.
export function QuestionEditor({ name, value, onChange, subjects, errors, canUpload = true }) {
  const topics = subjects.find((s) => s.id === value.subjectId)?.topics ?? [];
  const [isNewTopic, setIsNewTopic] = useState(!topics.some((t) => t.name === value.topicName));
  const set = (change) => onChange((old) => ({ ...old, ...change }));

  function changeSubject(id) {
    const subject = subjects.find((s) => s.id === Number(id));
    setIsNewTopic(!subject.topics.length);
    set({ subjectId: subject.id, topicName: subject.topics[0]?.name ?? '' });
  }

  function changeTopic(topicName) {
    setIsNewTopic(topicName === NEW_TOPIC);
    set({ topicName: topicName === NEW_TOPIC ? '' : topicName });
  }

  return (
    <>
      <div className="row">
        <SelectField
          label="Môn học"
          value={value.subjectId ?? ''}
          onChange={changeSubject}
          options={[...(value.subjectId ? [] : [['', 'Chọn môn học']]), ...subjects.map((s) => [s.id, s.name])]}
          error={errors.subjectId}
        />
        <div>
          <SelectField
            label="Chủ đề"
            value={isNewTopic ? NEW_TOPIC : value.topicName}
            onChange={changeTopic}
            options={[...topics.map((t) => [t.name, t.name]), [NEW_TOPIC, 'Thêm chủ đề mới...']]}
            error={isNewTopic ? '' : errors.topicName}
          />
          {isNewTopic && (
            <label>
              Tên chủ đề mới
              <input value={value.topicName} onChange={(e) => set({ topicName: e.target.value })} maxLength={100} aria-invalid={Boolean(errors.topicName)} />
              <FieldError text={errors.topicName} />
            </label>
          )}
        </div>
        <SelectField label="Loại câu" value={value.type} onChange={(type) => onChange((old) => changeType(old, type))} options={Object.entries(QUESTION_TYPE)} error={errors.type} />
        <SelectField label="Độ khó" value={value.difficulty} onChange={(difficulty) => set({ difficulty })} options={Object.entries(DIFFICULTY)} error={errors.difficulty} />
      </div>
      <label>
        Nội dung câu hỏi
        <textarea value={value.content} onChange={(e) => set({ content: e.target.value })} maxLength={2000} aria-invalid={Boolean(errors.content)} />
        <FieldError text={errors.content} />
      </label>
      <OptionsField name={name} type={value.type} options={value.options} onChange={(options) => set({ options })} error={errors.options} />
      {canUpload ? <ImageField url={value.imageUrl} onChange={(imageUrl) => set({ imageUrl })} /> : <QuestionImage url={value.imageUrl} />}
      <label>
        Lời giải, không bắt buộc
        <textarea value={value.explanation} onChange={(e) => set({ explanation: e.target.value })} maxLength={2000} aria-invalid={Boolean(errors.explanation)} />
        <FieldError text={errors.explanation} />
      </label>
    </>
  );
}
