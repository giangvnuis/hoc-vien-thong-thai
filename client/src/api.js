export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/** Gọi API JSON. Ném ApiError (message tiếng Việt từ server) khi mã trạng thái không phải 2xx. */
export async function api(path, { method = 'GET', body, file, token, query } = {}) {
  const qs = query ? '?' + new URLSearchParams(query).toString() : '';
  let res;
  try {
    res = await fetch(`/api${path}${qs}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(file ? { 'Content-Type': 'application/octet-stream' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: file ?? (body ? JSON.stringify(body) : undefined), // file: tải nguyên văn một tệp lên
    });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.', 0);
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || 'Đã có lỗi xảy ra, vui lòng thử lại.', res.status, data);
  return data;
}

const read = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
};
export const sessionStore = {
  get: read,
  set: (key, value) =>
    value ? sessionStorage.setItem(key, JSON.stringify(value)) : sessionStorage.removeItem(key),
};

/** Tải file (CSV…) từ API cần đăng nhập: lấy blob rồi kích hoạt tải xuống. */
export async function downloadFile(path, { token, query } = {}) {
  const qs = query ? '?' + new URLSearchParams(query).toString() : '';
  let res;
  try {
    res = await fetch(`/api${path}${qs}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.', 0);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.error || 'Không tải được dữ liệu.', res.status, data);
  }
  const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'export.xlsx';
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
