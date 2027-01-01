import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router';
import { api, getSession } from '../api.js';
import { ErrorState, FieldError, Loading } from '../components/Feedback.jsx';
import { majorError, PlacePicker } from '../components/PlacePicker.jsx';
import { StudentResults } from '../components/profile/StudentResults.jsx';
import { TeacherActivity } from '../components/profile/TeacherActivity.jsx';
import { Tabs } from '../components/Tabs.jsx';
import { ROLE } from '../labels.js';
import { birthYearError } from '../lib/birthYear.js';
import { formatDate, initials } from '../lib/format.js';
import { useApi } from '../lib/useApi.js';
import { usePageTitle } from '../lib/usePageTitle.js';
import { usePlaceText } from '../lib/usePlaceText.js';
import { studentCodeError } from '../lib/studentCode.js';
import { failFields, passwordError, useSubmit } from '../lib/useSubmit.js';

function InfoForm({ profile, onSaved }) {
  const isStudent = profile.role === 'student';
  const hasBirthYear = profile.role !== 'admin';
  const { level, majorId, studyYear } = profile;
  const [place, setPlace] = useState({ level, majorId, studyYear });
  const { submit, loading, error, fields } = useSubmit(async ({ fullName, birthYear, studentCode, school }) => {
    failFields({
      fullName: fullName.trim() ? '' : 'Nhập họ tên.',
      birthYear: hasBirthYear ? birthYearError(birthYear) : '',
      studentCode: isStudent && studentCode.trim() ? studentCodeError(studentCode) : '',
      majorId: isStudent ? majorError(place) : '',
    });
    const body = {
      fullName: fullName.trim(),
      ...(hasBirthYear && { birthYear: Number(birthYear) }),
      ...(isStudent && { ...place, school: school.trim(), studentCode: studentCode.trim() }),
    };
    onSaved(await api('/me', { method: 'PATCH', body }));
  });

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>Thông tin</h2>
      <label>
        Họ tên
        <input name="fullName" maxLength={100} autoComplete="name" defaultValue={profile.fullName} aria-invalid={Boolean(fields.fullName)} />
        <FieldError text={fields.fullName} />
      </label>
      {hasBirthYear && (
        <label>
          Năm sinh, chỉ bạn thấy
          <input name="birthYear" inputMode="numeric" maxLength={4} autoComplete="bday-year" defaultValue={profile.birthYear ?? ''} aria-invalid={Boolean(fields.birthYear)} />
          <FieldError text={fields.birthYear} />
        </label>
      )}
      {isStudent && (
        <>
          <label>
            Mã số sinh viên
            <input name="studentCode" maxLength={20} autoComplete="off" defaultValue={profile.studentCode} aria-invalid={Boolean(fields.studentCode)} />
            <FieldError text={fields.studentCode} />
          </label>
          <PlacePicker value={place} onChange={setPlace} errors={fields} />
          <label>
            Trường, không bắt buộc
            <input name="school" maxLength={150} autoComplete="organization" defaultValue={profile.school} />
            <FieldError text={fields.school} />
          </label>
          <p className="muted">Lên năm hoặc đổi ngành thì bạn đổi ở đây. Tiến độ cũ vẫn được giữ.</p>
        </>
      )}
      <FieldError text={error} />
      <button disabled={loading}>{loading ? 'Đang lưu...' : hasBirthYear ? 'Lưu thông tin' : 'Lưu họ tên'}</button>
    </form>
  );
}

function PasswordForm({ email, onSaved }) {
  const { submit, loading, error, fields } = useSubmit(async ({ oldPassword, newPassword }) => {
    failFields({ oldPassword: oldPassword ? '' : 'Nhập mật khẩu hiện tại.', newPassword: passwordError(newPassword) });
    onSaved(await api('/auth/change-password', { method: 'POST', body: { oldPassword, newPassword } }));
  });

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <h2>Đổi mật khẩu</h2>
      {/* Để trình quản lý mật khẩu biết đang đổi cho tài khoản nào */}
      <input hidden readOnly autoComplete="username" value={email} />
      <label>
        Mật khẩu hiện tại
        <input name="oldPassword" type="password" autoComplete="current-password" aria-invalid={Boolean(fields.oldPassword)} />
        <FieldError text={fields.oldPassword} />
      </label>
      <label>
        Mật khẩu mới, từ 8 ký tự
        <input name="newPassword" type="password" autoComplete="new-password" aria-invalid={Boolean(fields.newPassword)} />
        <FieldError text={fields.newPassword} />
      </label>
      <p className="muted">Sau khi đổi, các thiết bị khác sẽ bị đăng xuất.</p>
      <FieldError text={error} />
      <button disabled={loading}>{loading ? 'Đang đổi...' : 'Đổi mật khẩu'}</button>
    </form>
  );
}

export function ProfilePage({ user, onUpdate }) {
  usePageTitle('Hồ sơ');
  const [params, setParams] = useSearchParams();
  const { data, error, reload } = useApi('/me');
  const [profile, setProfile] = useState(null);
  const [passwordRound, setPasswordRound] = useState(0);
  const { showToast } = useOutletContext();
  const place = usePlaceText(user);
  const hasResults = user.role !== 'admin';
  const tab = hasResults && params.get('tab') !== 'info' ? 'results' : 'info';

  useEffect(() => { if (data) setProfile(data); }, [data]);

  function savedInfo(next) {
    setProfile(next);
    const { id, fullName, role, level, majorId, studyYear, studentCode } = next;
    onUpdate({ ...getSession(), user: { id, fullName, role, level, majorId, studyYear, studentCode } });
    showToast('Đã lưu thông tin');
  }

  function savedPassword(session) {
    onUpdate(session);
    // Đổi key để xóa trắng các ô mật khẩu
    setPasswordRound(passwordRound + 1);
    showToast('Đã đổi mật khẩu');
  }

  return (
    <>
      <section className="profile-card">
        <span className="avatar" aria-hidden="true">{initials(user.fullName)}</span>
        <div>
          <h1 tabIndex={-1}>{user.fullName}</h1>
          <p>{user.role === 'student' ? place : ROLE[user.role]}{profile?.school && `, ${profile.school}`}</p>
          <p className="facts">
            {profile && (
              <>
                {profile.studentCode && <span>MSSV {profile.studentCode}</span>}
                <span>{profile.email}</span>
                <span>Tham gia từ {formatDate(profile.createdAt)}</span>
                {hasResults && <span>{profile.classes?.length ? `Lớp: ${profile.classes.map((c) => c.name).join(', ')}` : 'Chưa vào lớp nào'}</span>}
              </>
            )}
          </p>
        </div>
      </section>
      {hasResults && (
        <Tabs
          label="Hồ sơ"
          tabs={[['results', user.role === 'student' ? 'Kết quả học' : 'Hoạt động'], ['info', 'Thông tin tài khoản']]}
          value={tab}
          onChange={(key) => setParams({ tab: key }, { replace: true })}
        />
      )}
      {tab === 'results' && (user.role === 'student' ? <StudentResults /> : <TeacherActivity />)}
      {tab === 'info' && !profile && (error ? <ErrorState message={error} onRetry={reload} /> : <Loading />)}
      {tab === 'info' && profile && (
        <div className="two-columns">
          <InfoForm profile={profile} onSaved={savedInfo} />
          <PasswordForm key={passwordRound} email={profile.email} onSaved={savedPassword} />
        </div>
      )}
    </>
  );
}
