const KEY = 'session';

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export const saveSession = (session) => localStorage.setItem(KEY, JSON.stringify(session));
export const clearSession = () => localStorage.removeItem(KEY);

// Lỗi ném ra có: message, status, fields (lỗi của từng ô nhập) và data (toàn bộ nội dung máy chủ trả về).
export async function api(path, options) {
  const res = await request(path, options);
  return res.status === 204 ? null : res.json();
}

// Tải một tệp, ví dụ bảng điểm Excel. Tên tệp do máy chủ đặt.
export async function download(path) {
  const res = await request(path);
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = fileNameOf(res.headers.get('Content-Disposition') ?? '');
  link.click();
  // Trả về tên để trang báo đã tải tệp nào
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return link.download;
}

// Tên có dấu tiếng Việt nằm ở filename*
function fileNameOf(header) {
  const encoded = header.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  return encoded ? decodeURIComponent(encoded) : header.match(/filename="(.+?)"/)?.[1] ?? 'tai-ve';
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const session = getSession();
  if (session) headers.Authorization = `Bearer ${session.token}`;
  // Gửi tệp bằng FormData thì trình duyệt tự đặt Content-Type
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, { method, headers, body: isForm ? body : body && JSON.stringify(body) }).catch(() => null);
  if (res?.ok) return res;
  const data = await res?.json().catch(() => null);
  if (res?.status === 401 && session) {
    clearSession();
    window.location.assign('/login');
  }
  const error = new Error(data?.message ?? 'Không kết nối được máy chủ. Bạn thử lại sau ít phút.');
  throw Object.assign(error, { status: res?.status, fields: data?.fields ?? {}, data });
}
