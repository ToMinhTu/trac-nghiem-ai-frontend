import { useEffect } from 'react';

// Tên tab trình duyệt theo từng trang, để phân biệt khi mở nhiều tab
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Trắc nghiệm AI` : 'Trắc nghiệm AI';
  }, [title]);
}
