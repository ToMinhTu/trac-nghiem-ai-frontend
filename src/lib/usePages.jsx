import { useSearchParams } from 'react-router';
import { Pages } from '../components/Pages.jsx';

const PAGE_SIZE = 20;

// Chia danh sách dài thành các trang 20 mục. Số trang nằm trên đường dẫn, dạng ?page=2.
// Trả về [các mục của trang đang xem, nút chuyển trang].
export function usePages(items = [], label) {
  const [params, setParams] = useSearchParams();
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.parseInt(params.get('page'), 10) || 1), pageCount);

  function open(next) {
    const query = new URLSearchParams(params);
    if (next === 1) query.delete('page');
    else query.set('page', next);
    setParams(query);
    window.scrollTo(0, 0);
  }

  return [
    items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    <Pages label={label} page={page} pageCount={pageCount} onChange={open} />,
  ];
}
