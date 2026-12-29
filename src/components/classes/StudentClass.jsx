import { useNavigate, useOutletContext, useSearchParams } from 'react-router';
import { api } from '../../api.js';
import { useConfirm } from '../../lib/useConfirm.jsx';
import { MaterialRow } from '../courses/MaterialRow.jsx';
import { PageHeader } from '../PageHeader.jsx';
import { Tabs } from '../Tabs.jsx';
import { bySchedule, MyAssignmentRow } from './MyAssignmentRow.jsx';
import { MyScores } from './MyScores.jsx';
import { PostList } from './PostList.jsx';

const TABS = [['schedule', 'Lịch kiểm tra'], ['materials', 'Tài liệu'], ['posts', 'Thông báo'], ['scores', 'Điểm của tôi']];

function Schedule({ title, assignments, emptyText }) {
  return (
    <>
      <h2>{title}</h2>
      <ul className="list">
        {[...assignments].sort(bySchedule).map((a) => <MyAssignmentRow key={a.id} assignment={a} />)}
        {assignments.length === 0 && <li>{emptyText}</li>}
      </ul>
    </>
  );
}

export function StudentClass({ group }) {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [dialog, ask] = useConfirm();
  const { assignments, materials, posts, scores } = group;
  const tab = TABS.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'schedule';

  const leave = () =>
    ask({
      title: 'Rời lớp?',
      text: 'Bạn sẽ không thấy bài của lớp nữa. Kết quả cũ của bạn vẫn được giữ.',
      button: 'Rời lớp',
      async onConfirm() {
        await api(`/classes/${group.id}/leave`, { method: 'POST' });
        showToast('Đã rời lớp');
        navigate('/my-classes', { replace: true });
      },
    });

  return (
    <>
      <PageHeader title={group.name} description={`${group.subjectName}, giáo viên ${group.teacherName}, ${group.termName.toLowerCase()}`}>
        <button type="button" className="danger" onClick={leave}>Rời lớp</button>
      </PageHeader>
      <Tabs label="Nội dung lớp" tabs={TABS} value={tab} onChange={(key) => setParams({ tab: key }, { replace: true })} />
      {tab === 'schedule' && (
        <>
          <Schedule title="Bài kiểm tra" assignments={assignments.filter((a) => a.kind === 'test')} emptyText="Lớp chưa có bài kiểm tra." />
          <Schedule title="Bài ôn của lớp" assignments={assignments.filter((a) => a.kind === 'practice')} emptyText="Lớp chưa có bài ôn." />
        </>
      )}
      {tab === 'materials' && (
        <ul className="list">
          {materials.map((m) => <MaterialRow key={m.id} material={m} />)}
          {materials.length === 0 && <li>Giáo viên chưa thêm tài liệu cho lớp.</li>}
        </ul>
      )}
      {tab === 'posts' && <PostList posts={posts} />}
      {tab === 'scores' && <MyScores scores={scores} />}
      {dialog}
    </>
  );
}
