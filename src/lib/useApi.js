import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Tải dữ liệu cho một trang. Trả về { data, error, status, errorData, reload },
// đang tải khi cả data và error đều trống. reload giữ dữ liệu cũ trên trang cho đến khi có dữ liệu mới.
// keepData: đổi path cũng giữ dữ liệu cũ, dùng cho danh sách có bộ lọc.
export function useApi(path, { keepData = false } = {}) {
  const [state, setState] = useState({});
  const [round, setRound] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setState((old) => ((keepData || old.path === path) && old.data ? old : {}));
    api(path).then(
      (data) => isCurrent && setState({ path, data }),
      (err) => isCurrent && setState({ path, error: err.message, status: err.status, errorData: err.data })
    );
    return () => { isCurrent = false; };
  }, [path, round]);

  // Vừa đổi path thì bỏ dữ liệu của path cũ.
  const { data, error, status, errorData } = keepData || state.path === path ? state : {};
  return { data, error, status, errorData, reload: () => setRound((n) => n + 1) };
}
