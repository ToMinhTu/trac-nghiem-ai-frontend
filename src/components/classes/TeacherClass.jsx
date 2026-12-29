import { useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { api } from '../../api.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { failFields, useSubmit } from '../../lib/useSubmit.js';
import { AssignmentInfo } from '../assignments/AssignmentInfo.jsx';
import { EmptyState, FieldError } from '../Feedback.jsx';
import { PageHeader } from '../PageHeader.jsx';
import { StatusTag } from '../StatusTag.jsx';
import { Tabs } from '../Tabs.jsx';
import { ClassMaterials } from './ClassMaterials.jsx';
import { ClassMembers } from './ClassMembers.jsx';
import { ClassPosts } from './ClassPosts.jsx';
import { ClassProgress } from './ClassProgress.jsx';
import { ClassRequests } from './ClassRequests.jsx';
import { ClassScores } from './ClassScores.jsx';

const tabsOf = ({ isArchived, pendingCount: count }) => [
  ['assignments', 'Bài kiểm tra'],
  ...(isArchived ? [] : [['requests', count ? `Yêu cầu (${count})` : 'Yêu cầu']]),
  ['members', 'Thành viên'],
  ['progress', 'Tiến độ'],
  ['scores', 'Bảng điểm'],
  ['posts', 'Tài liệu và thông báo'],
];

function RenameForm({ group, onDone, onCancel }) {
  const { submit, loading, error, fields } = useSubmit(async ({ name }) => {
    failFields({ name: name.trim() ? '' : 'Nhập tên lớp.' });
    await api(`/classes/${group.id}`, { method: 'PATCH', body: { name: name.trim() } });
    onDone();
  });
  return (
    <form className="panel" onSubmit={submit} noValidate>
      <label>
        Tên lớp
        <input name="name" maxLength={100} defaultValue={group.name} autoFocus aria-invalid={Boolean(fields.name)} />
        <FieldError text={fields.name} />
      </label>
      <FieldError text={error} />
      <div className="actions">
        <button disabled={loading}>{loading ? 'Đang lưu...' : 'Lưu tên'}</button>
        <button type="button" className="secondary" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  );
}

function Assignments({ group }) {
  return (
    <>
      {!group.isArchived && <p><Link className="button" to={`/assignments/new?class=${group.id}`}>Giao kiểm tra</Link></p>}
      {group.assignments.length === 0 && <EmptyState text="Lớp chưa có bài." />}
      {group.assignments.length > 0 && (
        <ul className="list">
          {group.assignments.map((a) => (
            <li key={a.id}>
              <AssignmentInfo assignment={a} />
              {a.closesAt && a.status !== 'upcoming' && <span>{a.submittedCount}/{group.memberCount} đã nộp</span>}
              <StatusTag status={a.status} />
              <Link className="button secondary" to={`/assignments/${a.id}`}>{a.status === 'upcoming' ? 'Xem bài' : 'Bảng điểm'}</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function TeacherClass({ group, onChanged }) {
  const { showToast } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [renaming, setRenaming] = useState(false);
  const [dialog, ask] = useConfirm();
  const tabs = tabsOf(group);
  const tab = tabs.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'assignments';

  function done(text) {
    showToast(text);
    onChanged();
  }

  const resetCode = () =>
    ask({
      title: 'Đổi mã lớp?',
      text: 'Mã cũ sẽ không dùng được nữa. Sinh viên trong lớp không bị ảnh hưởng.',
      button: 'Đổi mã',
      async onConfirm() {
        await api(`/classes/${group.id}/reset-code`, { method: 'POST' });
        done('Đã đổi mã lớp');
      },
    });

  const toggleLock = () =>
    ask({
      title: group.isLocked ? 'Mở lại mã lớp?' : 'Khóa mã lớp?',
      text: group.isLocked ? 'Sinh viên có mã sẽ gửi được yêu cầu vào lớp.' : 'Không ai gửi thêm được yêu cầu vào lớp cho đến khi bạn mở lại. Các yêu cầu đang chờ vẫn được giữ.',
      button: group.isLocked ? 'Mở lại mã' : 'Khóa mã',
      async onConfirm() {
        await api(`/classes/${group.id}`, { method: 'PATCH', body: { isLocked: !group.isLocked } });
        done(group.isLocked ? 'Đã mở mã lớp' : 'Đã khóa mã lớp');
      },
    });

  const archive = () =>
    ask({
      title: 'Lưu trữ lớp?',
      text: 'Lớp sẽ không nhận sinh viên và bài mới. Yêu cầu đang chờ sẽ bị từ chối. Bạn vẫn xem được bảng điểm.',
      button: 'Lưu trữ',
      async onConfirm() {
        await api(`/classes/${group.id}`, { method: 'PATCH', body: { isArchived: true } });
        done('Đã lưu trữ lớp');
      },
    });

  return (
    <>
      <PageHeader title={group.name} description={`${group.subjectName}, ${group.termName.toLowerCase()}, ${group.memberCount} sinh viên`}>
        {group.isArchived ? (
          <span className="tag tag-closed">Đã lưu trữ</span>
        ) : (
          <>
            {!renaming && <button type="button" className="secondary" onClick={() => setRenaming(true)}>Sửa tên</button>}
            <button type="button" className="secondary" onClick={archive}>Lưu trữ lớp</button>
          </>
        )}
      </PageHeader>
      {renaming && (
        <RenameForm
          group={group}
          onCancel={() => setRenaming(false)}
          onDone={() => {
            setRenaming(false);
            done('Đã đổi tên lớp');
          }}
        />
      )}
      {!group.isArchived && (
        <div className="banner">
          <div><small>{group.isLocked ? 'Mã lớp đang khóa, sinh viên mới chưa gửi được yêu cầu' : 'Mã lớp, gửi cho sinh viên để xin vào lớp'}</small><strong className={group.isLocked ? 'class-code locked' : 'class-code'}>{group.joinCode}</strong></div>
          <div className="actions">
            <button type="button" className="secondary" onClick={toggleLock}>{group.isLocked ? 'Mở lại mã' : 'Khóa mã'}</button>
            <button type="button" className="secondary" onClick={resetCode}>Đổi mã</button>
          </div>
        </div>
      )}
      <Tabs label="Nội dung lớp" tabs={tabs} value={tab} onChange={(key) => setParams({ tab: key }, { replace: true })} />
      {tab === 'assignments' && <Assignments group={group} />}
      {tab === 'requests' && <ClassRequests classId={group.id} onChanged={onChanged} />}
      {tab === 'members' && <ClassMembers classId={group.id} onChanged={onChanged} />}
      {tab === 'posts' && <div className="two-columns"><ClassPosts group={group} /><ClassMaterials group={group} /></div>}
      {tab === 'scores' && <ClassScores group={group} />}
      {tab === 'progress' && <ClassProgress group={group} />}
      {dialog}
    </>
  );
}
