import { useNavigate } from 'react-router';
import { EmptyState } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';

function HomeButton() {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate('/')}>Về trang chủ</button>;
}

export function NoAccessPage() {
  return <><PageHeader title="Không có quyền" /><EmptyState text="Tài khoản của bạn không mở được trang này."><HomeButton /></EmptyState></>;
}

export function NotFoundPage() {
  return <><PageHeader title="Không tìm thấy trang" /><EmptyState text="Đường dẫn không đúng hoặc trang đã bị xóa."><HomeButton /></EmptyState></>;
}
