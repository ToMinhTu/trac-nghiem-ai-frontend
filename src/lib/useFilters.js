import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';

// flushSync: vẽ lại ngay, để đổi hai bộ lọc liên tiếp không bị mất cái trước
const SAVE = { replace: true, flushSync: true };

// Bộ lọc nằm trên đường dẫn nên tải lại trang vẫn còn. keys phải có 'search'.
// query là phần sau dấu ? để gửi lên API, gồm cả các tham số không phải bộ lọc.
// Đổi bộ lọc thì về trang 1.
export function useFilters(keys) {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(keys.map((key) => [key, params.get(key) ?? '']));

  // Ô tìm giữ chữ đang gõ riêng, vì đường dẫn đổi trễ hơn một nhịp
  const [search, setSearch] = useState(filters.search);
  useEffect(() => setSearch(filters.search), [filters.search]);

  function filter(change) {
    if ('search' in change) setSearch(change.search);
    const next = new URLSearchParams(params);
    next.delete('page');
    Object.entries(change).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    setParams(next, SAVE);
  }
  const clear = () => filter(Object.fromEntries(keys.map((key) => [key, ''])));

  return { filters, query: params.toString(), search, filter, clear };
}
