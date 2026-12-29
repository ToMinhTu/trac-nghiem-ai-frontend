import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router';
import { api } from '../api.js';

// Chép một bộ đề về tài khoản của mình rồi mở danh sách bộ đề
export function useCopySet() {
  const navigate = useNavigate();
  const { showToast } = useOutletContext();
  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState('');

  async function copy(id) {
    setCopying(true);
    setCopyError('');
    try {
      await api(`/sets/${id}/copy`, { method: 'POST' });
      showToast('Đã sao chép. Bản sao đang ở chế độ riêng tư.');
      navigate('/sets');
    } catch (err) {
      setCopyError(err.message);
    }
    setCopying(false);
  }

  return { copy, copying, copyError };
}
