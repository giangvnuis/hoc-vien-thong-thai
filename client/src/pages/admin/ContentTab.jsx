import { useEffect, useState } from 'react';
import EmptyState from '../../components/EmptyState';
import IconButton from '../../components/IconButton';
import { fmtDate } from '../../format';
import { useSite } from '../../site';

const field = 'mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#173b32]';
const label = 'text-sm font-medium text-slate-700';
const blankPost = { id: null, title: '', category: '', imageUrl: '', sourceUrl: '', publishedAt: '', status: 'draft' };
const toDateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');

/** Bài viết hiển thị ở trang chủ + thông tin liên hệ Ban tổ chức. */
export default function ContentTab({ request, notify }) {
  const { reload } = useSite();
  const [posts, setPosts] = useState(null);
  const [editing, setEditing] = useState(null);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([request('/admin/posts'), request('/admin/settings')])
      .then(([p, s]) => {
        setPosts(p.posts);
        setSettings(s.settings);
      })
      .catch((e) => notify(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!posts || !settings) return <p className="text-xs text-slate-400">Đang tải...</p>;

  const savePost = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = {
        title: editing.title,
        category: editing.category,
        imageUrl: editing.imageUrl,
        sourceUrl: editing.sourceUrl,
        publishedAt: editing.publishedAt ? new Date(`${editing.publishedAt}T12:00:00`).toISOString() : '',
        status: editing.status,
      };
      const { post } = editing.id
        ? await request(`/admin/posts/${editing.id}`, { method: 'PUT', body })
        : await request('/admin/posts', { method: 'POST', body });
      setPosts((list) => (editing.id ? list.map((p) => (p.id === post.id ? post : p)) : [post, ...list]));
      setEditing(null);
      notify('Đã lưu bài viết');
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const removePost = async (post) => {
    if (!window.confirm(`Xóa bài viết “${post.title}”?`)) return;
    try {
      await request(`/admin/posts/${post.id}`, { method: 'DELETE' });
      setPosts((list) => list.filter((p) => p.id !== post.id));
      notify('Đã xóa bài viết');
      reload();
    } catch (err) {
      notify(err.message);
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      const { settings: saved } = await request('/admin/settings', { method: 'PUT', body: settings });
      setSettings(saved);
      notify('Đã lưu thông tin liên hệ');
      reload();
    } catch (err) {
      notify(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <EmptyState
          title="Bài viết & thông báo"
          action="Tạo bài viết"
          onAction={() => {
            setError('');
            setEditing(blankPost);
          }}
        />
        {posts.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">Chưa có bài viết nào.</p>
        )}
        <div className="grid gap-4 lg:grid-cols-3">
          {posts.map((post) => (
            <article key={post.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="h-40 bg-[#e8e2d2]">
                {post.imageUrl && <img src={post.imageUrl} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-bold ${post.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                  >
                    {post.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
                  </span>
                  <time className="text-xs text-slate-400">{fmtDate(post.publishedAt || post.createdAt)}</time>
                </div>
                <p className="mt-3 text-xs font-bold text-[#9d3339]">{post.category}</p>
                <h3 className="mt-1 font-serif text-lg font-bold leading-6">{post.title}</h3>
                <div className="mt-4 flex justify-end gap-1">
                  <IconButton
                    icon="edit"
                    label="Chỉnh sửa"
                    onClick={() => {
                      setError('');
                      setEditing({ ...blankPost, ...post, publishedAt: toDateInput(post.publishedAt || post.createdAt) });
                    }}
                  />
                  <IconButton icon="trash" label="Xóa" danger onClick={() => removePost(post)} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <form onSubmit={saveSettings} className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-serif text-lg font-bold">Thông tin liên hệ Ban tổ chức</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <label className={label}>
            Đơn vị tổ chức
            <input value={settings.organizer} onChange={(e) => setSettings({ ...settings, organizer: e.target.value })} className={field} />
          </label>
          <label className={label}>
            Email
            <input type="email" value={settings.contactEmail} onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })} className={field} />
          </label>
          <label className={label}>
            Hotline
            <input value={settings.hotline} onChange={(e) => setSettings({ ...settings, hotline: e.target.value })} className={field} />
          </label>
        </div>
        <div className="mt-5 flex justify-end">
          <button className="rounded-lg bg-[#173b32] px-5 py-3 text-sm font-bold text-white">Lưu thông tin liên hệ</button>
        </div>
      </form>

      {editing && (
        <div onMouseDown={() => setEditing(null)} className="fixed inset-0 z-50 grid place-items-center bg-[#102f28]/65 p-4 backdrop-blur-sm">
          <form onSubmit={savePost} onMouseDown={(e) => e.stopPropagation()} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="font-serif text-xl font-bold">{editing.id ? 'Chỉnh sửa bài viết' : 'Tạo bài viết'}</h2>
            <label className={`block ${label}`}>
              Tiêu đề
              <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={field} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={`block ${label}`}>
                Chuyên mục
                <input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className={field} placeholder="VD: Hoạt động" />
              </label>
              <label className={`block ${label}`}>
                Trạng thái
                <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })} className={field}>
                  <option value="draft">Bản nháp</option>
                  <option value="published">Đã xuất bản</option>
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={`block ${label}`}>
                Ngày đăng
                <input type="date" value={editing.publishedAt} onChange={(e) => setEditing({ ...editing, publishedAt: e.target.value })} className={field} />
              </label>
              <label className={`block ${label}`}>
                Đường dẫn ảnh (tùy chọn)
                <input value={editing.imageUrl} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} className={field} placeholder="https://..." />
              </label>
            </div>
            <label className={`block ${label}`}>
              Đường dẫn bài gốc (tùy chọn)
              <input value={editing.sourceUrl} onChange={(e) => setEditing({ ...editing, sourceUrl: e.target.value })} className={field} placeholder="https://..." />
            </label>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-bold">
                Hủy
              </button>
              <button disabled={busy} className="rounded-lg bg-[#173b32] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">
                {busy ? 'Đang lưu...' : 'Lưu bài viết'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
