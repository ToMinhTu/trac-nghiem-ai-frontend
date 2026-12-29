import { useEffect } from 'react';
import { useOutletContext } from 'react-router';

// Trang của một bài chỉ biết mình thuộc chế độ nào và mục menu nào sau khi tải xong dữ liệu.
// Gọi khi chưa có dữ liệu thì để trống mode.
export function usePlace(mode, menuPath) {
  const { setPlace } = useOutletContext();
  useEffect(() => {
    if (!mode) return undefined;
    setPlace({ mode, menuPath });
    return () => setPlace(null);
  }, [mode, menuPath]);
}
