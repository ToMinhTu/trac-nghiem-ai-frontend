import { useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';
import { clearSession, getSession, saveSession } from './api.js';
import { AppShell } from './components/AppShell.jsx';
import { GateLayout } from './components/GateLayout.jsx';
import { clearMode, getMode, saveMode } from './lib/mode.js';
import { useTheme } from './lib/theme.js';
import { AdminPage } from './pages/AdminPage.jsx';
import { AiQuizPage } from './pages/AiQuizPage.jsx';
import { AssignmentEditPage } from './pages/AssignmentEditPage.jsx';
import { AssignmentPage } from './pages/AssignmentPage.jsx';
import { AssignmentsPage } from './pages/AssignmentsPage.jsx';
import { AttemptPage } from './pages/AttemptPage.jsx';
import { ClassesPage } from './pages/ClassesPage.jsx';
import { ClassPage } from './pages/ClassPage.jsx';
import { ContributionPage } from './pages/ContributionPage.jsx';
import { ContributionsPage } from './pages/ContributionsPage.jsx';
import { CourseTermPage } from './pages/CourseTermPage.jsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx';
import { GeneratePage } from './pages/GeneratePage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { LibraryPage } from './pages/LibraryPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { MakeUpPage } from './pages/MakeUpPage.jsx';
import { MaterialNewPage } from './pages/MaterialNewPage.jsx';
import { MaterialPage } from './pages/MaterialPage.jsx';
import { NoAccessPage, NotFoundPage } from './pages/MessagePages.jsx';
import { ModePage } from './pages/ModePage.jsx';
import { MyClassesPage } from './pages/MyClassesPage.jsx';
import { MyMaterialsPage } from './pages/MyMaterialsPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { LearningPathPage } from './pages/LearningPathPage.jsx';
import { PublicSetPage } from './pages/PublicSetPage.jsx';
import { PublicSetsPage } from './pages/PublicSetsPage.jsx';
import { QuestionEditPage } from './pages/QuestionEditPage.jsx';
import { QuestionImportPage } from './pages/QuestionImportPage.jsx';
import { QuestionsPage } from './pages/QuestionsPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx';
import { ReviewWrongPage } from './pages/ReviewWrongPage.jsx';
import { SetEditPage } from './pages/SetEditPage.jsx';
import { SetPrintPage } from './pages/SetPrintPage.jsx';
import { SetsPage } from './pages/SetsPage.jsx';
import { SubjectsPage } from './pages/SubjectsPage.jsx';
import { SuggestPage } from './pages/SuggestPage.jsx';
import { TestPage } from './pages/TestPage.jsx';
import { TestsPage } from './pages/TestsPage.jsx';
import { VerifyEmailPage } from './pages/VerifyEmailPage.jsx';

export function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(getSession()?.user);
  const [mode, setMode] = useState(getMode);
  const [theme, changeTheme] = useTheme();

  // Chưa đăng nhập mà mở một trang thì nhớ lại, đăng nhập xong sẽ quay về đó.
  const wanted = location.state?.from ?? '/';
  const from = wanted === '/mode' ? '/' : wanted;

  function login(session) {
    saveSession(session);
    clearMode();
    setMode(null);
    setUser(session.user);
  }

  // Đổi tên, ngành hoặc mật khẩu ở trang Hồ sơ
  function updateSession(session) {
    saveSession(session);
    setUser(session.user);
  }

  function logout() {
    clearSession();
    clearMode();
    // Tải lại trang để không còn dữ liệu của người trước.
    window.location.assign('/login');
  }

  function changeMode(next) {
    saveMode(next);
    setMode(next);
  }

  const themeProps = { theme, onChangeTheme: changeTheme };
  const only = (roles, page) => (roles.includes(user?.role) ? page : <NoAccessPage />);
  const guest = user ? <Navigate to={user.role === 'student' ? '/mode' : from} state={{ from }} replace /> : <Outlet />;
  const needLogin = <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;

  return (
    <Routes>
      <Route element={<GateLayout {...themeProps} />}>
        <Route element={guest}>
          <Route path="/login" element={<LoginPage onLogin={login} />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {user?.role === 'student' && (
        <Route element={<GateLayout {...themeProps} onLogout={logout} />}>
          <Route path="/mode" element={<ModePage user={user} onChoose={(next) => { changeMode(next); navigate(from, { replace: true }); }} />} />
        </Route>
      )}

      <Route element={user ? <AppShell user={user} mode={mode} onChangeMode={changeMode} onLogout={logout} {...themeProps} /> : needLogin}>
        <Route path="/" element={<HomePage user={user} mode={mode} />} />
        <Route path="/profile" element={<ProfilePage user={user} onUpdate={updateSession} />} />
        <Route path="/admin" element={only(['admin'], <AdminPage user={user} />)} />
        <Route path="/classes" element={only(['teacher'], <ClassesPage />)} />
        <Route path="/classes/:id" element={only(['teacher'], <ClassPage key="teacher" user={user} />)} />
        <Route path="/my-classes" element={only(['student'], <MyClassesPage />)} />
        <Route path="/my-classes/:id" element={only(['student'], <ClassPage key="student" user={user} />)} />
        <Route path="/notifications" element={only(['teacher', 'student'], <NotificationsPage />)} />
        <Route path="/mode" element={<NoAccessPage />} />
        <Route path="/questions" element={only(['teacher'], <QuestionsPage />)} />
        <Route path="/questions/new" element={only(['teacher'], <QuestionEditPage key="new" />)} />
        <Route path="/questions/:id/edit" element={only(['teacher'], <QuestionEditPage key="edit" />)} />
        <Route path="/questions/import" element={only(['teacher'], <QuestionImportPage />)} />
        <Route path="/ai-quiz" element={only(['teacher', 'student'], <AiQuizPage user={user} />)} />
        <Route path="/generate" element={only(['teacher'], <GeneratePage />)} />
        <Route path="/sets" element={only(['teacher'], <SetsPage />)} />
        <Route path="/sets/new" element={only(['teacher'], <SetEditPage key="new" />)} />
        <Route path="/sets/:id/edit" element={only(['teacher'], <SetEditPage key="edit" />)} />
        <Route path="/sets/:id/print" element={only(['teacher'], <SetPrintPage />)} />
        <Route path="/assignments" element={only(['teacher'], <AssignmentsPage />)} />
        <Route path="/assignments/new" element={only(['teacher'], <AssignmentEditPage key="new" />)} />
        <Route path="/assignments/:id/edit" element={only(['teacher'], <AssignmentEditPage key="edit" />)} />
        <Route path="/assignments/:id/make-up" element={only(['teacher'], <MakeUpPage />)} />
        <Route path="/assignments/:id" element={only(['teacher'], <AssignmentPage />)} />
        <Route path="/public-sets" element={only(['teacher', 'student'], <PublicSetsPage user={user} />)} />
        <Route path="/public-sets/:id" element={only(['teacher', 'student'], <PublicSetPage user={user} />)} />
        <Route path="/public-sets/:id/suggest" element={only(['teacher', 'student'], <SuggestPage user={user} />)} />
        <Route path="/contributions" element={only(['teacher', 'student'], <ContributionsPage key={user?.role} user={user} />)} />
        <Route path="/contributions/:id" element={only(['teacher', 'student'], <ContributionPage user={user} />)} />
        <Route path="/my-materials" element={only(['teacher'], <MyMaterialsPage />)} />
        <Route path="/my-materials/new" element={only(['teacher'], <MaterialNewPage />)} />
        <Route path="/materials/:id" element={only(['teacher', 'student'], <MaterialPage user={user} />)} />
        <Route path="/library" element={only(['student'], <LibraryPage />)} />
        <Route path="/subjects" element={only(['student'], <SubjectsPage user={user} />)} />
        <Route path="/course-terms/:id" element={only(['student'], <CourseTermPage />)} />
        <Route path="/tests" element={only(['student'], <TestsPage />)} />
        <Route path="/tests/:id" element={only(['student'], <TestPage />)} />
        <Route path="/history" element={only(['student'], <HistoryPage mode={mode} />)} />
        <Route path="/review-wrong" element={only(['student'], <ReviewWrongPage />)} />
        <Route path="/learning-path" element={only(['student'], <LearningPathPage />)} />
        <Route path="/attempts/:id" element={only(['student'], <AttemptPage />)} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
