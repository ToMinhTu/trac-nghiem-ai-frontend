import { useEffect } from 'react';
import { Icon } from './Icon.jsx';

export const Loading = ({ text = 'Đang tải...' }) => <p className="loading" role="status">{text}</p>;

export const FieldError = ({ text }) => text && <p className="error" role="alert">{text}</p>;

export function EmptyState({ text, children }) {
  return (
    <div className="panel">
      <p>{text}</p>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export const NoSubjects = () => <EmptyState text="Chưa có môn học nào đang dùng. Bạn hãy liên hệ quản trị viên." />;

export function ErrorState({ message, onRetry }) {
  return (
    <div className="panel" role="alert">
      <p className="error">{message}</p>
      <button type="button" className="secondary" onClick={onRetry}><Icon name="redo" size={18} />Thử lại</button>
    </div>
  );
}

// Báo một câu ngắn rồi tự ẩn. message là { text }, đổi đối tượng thì đếm giờ lại.
export function Toast({ message, onHide }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(onHide, 3600);
    return () => clearTimeout(timer);
  }, [message]);
  return <div className="toast" role="status">{message?.text}</div>;
}
