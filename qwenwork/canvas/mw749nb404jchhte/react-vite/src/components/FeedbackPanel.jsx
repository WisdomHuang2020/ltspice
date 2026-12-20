import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  submitFeedback, listFeedback, deleteFeedback, feedbackFileUrl, ApiError,
} from "../api/http.js";
import {
  FEEDBACK_ALLOWED_MIME, FEEDBACK_BODY_MAX, FEEDBACK_FILES_MAX, FEEDBACK_FILE_BYTES,
} from "../lib/siteConfig.js";

const readAsBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
  reader.onerror = () => reject(new Error("读取附件失败"));
  reader.readAsDataURL(file);
});

const errText = (error) => {
  const code = error instanceof ApiError ? error.data?.error : "";
  return ({
    empty: "请填写问题描述",
    too_long: "问题描述超过 4000 字",
    consent_required: "请先勾选同意提交",
    bad_files: "附件格式不正确",
    bad_type: "附件类型不在允许范围内",
    file_too_large: "单个附件超过 2MB",
    too_many_files: "最多 3 个附件",
    too_fast: "提交太快，请稍后再试",
    forbidden: "需要管理员权限",
    unauthorized: "登录已失效，请重新登录",
  })[code] || error.message || "提交失败，请稍后再试";
};

// 意见反馈面板：登录用户提交；角色 admin 额外可查看/下载/删除反馈。
// 交互与登录管控的账号菜单一致：Esc 关闭、点遮罩关闭、窄屏变底部抽屉。
export default function FeedbackPanel({ open, onClose, session, notify }) {
  const isAdmin = session?.role === "admin";
  const [tab, setTab] = useState("submit");
  const [body, setBody] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");
  const fileRef = useRef(null);

  const loadList = useCallback(async () => {
    setLoading(true); setListError("");
    try {
      const data = await listFeedback();
      setItems(data?.items || []);
    } catch (e) {
      setListError(errText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && isAdmin && tab === "admin") loadList();
  }, [open, isAdmin, tab, loadList]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const pickFiles = async (event) => {
    const picked = Array.from(event.target.files || []);
    setError("");
    const kept = [];
    for (const f of picked) {
      if (!FEEDBACK_ALLOWED_MIME.includes(f.type)) { setError(`不支持 ${f.name} 的类型`); continue; }
      if (f.size > FEEDBACK_FILE_BYTES) { setError(`${f.name} 超过 2MB`); continue; }
      if (files.length + kept.length >= FEEDBACK_FILES_MAX) { setError("最多 3 个附件"); break; }
      try { kept.push({ name: f.name, mime: f.type, data: await readAsBase64(f) }); }
      catch { setError(`读取 ${f.name} 失败`); }
    }
    setFiles((prev) => [...prev, ...kept].slice(0, FEEDBACK_FILES_MAX));
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    if (!body.trim()) { setError("请填写问题描述"); return; }
    if (!consent) { setError("请先勾选同意提交"); return; }
    setSubmitting(true);
    try {
      await submitFeedback({
        body: body.trim(),
        consent: true,
        contact: contact.trim(),
        page: window.location.pathname + window.location.search,
        files,
      });
      setDone(true); setBody(""); setContact(""); setConsent(false); setFiles([]);
      notify("反馈已提交，谢谢");
    } catch (e) {
      setError(errText(e));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm(`确定删除反馈 #${id}？附件会一起删除，无法恢复。`)) return;
    try {
      await deleteFeedback(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
      notify(`已删除反馈 #${id}`);
    } catch (e) { setListError(errText(e)); }
  };

  const when = (ts) => {
    try {
      const n = Number(ts);
      const d = new Date(n < 1e11 ? n * 1000 : n);
      return Number.isNaN(d.getTime()) ? String(ts) : d.toLocaleString("zh-CN");
    } catch { return String(ts); }
  };

  return (
    <div className="fb-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fb-panel" role="dialog" aria-modal="true" aria-label="意见反馈">
        <div className="fb-head">
          <div>
            <h2>意见反馈</h2>
            <p className="fb-sub">
              {session?.user ? `${session.user} · ${isAdmin ? "管理员" : "成员"}` : "未登录"}
              {session?.online ? ` · ${session.online}/${session.max} 在线` : ""}
            </p>
          </div>
          <button className="fb-close" type="button" onClick={onClose} aria-label="关闭">×</button>
        </div>

        {isAdmin && (
          <div className="fb-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "submit"}
              className={`fb-tab${tab === "submit" ? " active" : ""}`} onClick={() => setTab("submit")}>
              提交反馈
            </button>
            <button type="button" role="tab" aria-selected={tab === "admin"}
              className={`fb-tab${tab === "admin" ? " active" : ""}`} onClick={() => setTab("admin")}>
              反馈管理
            </button>
          </div>
        )}

        {tab === "submit" ? (
          <form className="fb-form" onSubmit={submit}>
            {done && <div className="fb-ok">✓ 已收到，感谢反馈。可继续提交新的问题。</div>}
            <label htmlFor="fb-body">问题描述 <span className="fb-req">必填</span></label>
            <textarea id="fb-body" value={body} maxLength={FEEDBACK_BODY_MAX}
              onChange={(e) => { setBody(e.target.value); setDone(false); }}
              placeholder="哪里不好用、想要什么功能、复现步骤…" rows={5}/>
            <div className="fb-count">{body.length} / {FEEDBACK_BODY_MAX}</div>
            <label htmlFor="fb-contact">联系方式 <span className="fb-opt">选填</span></label>
            <input id="fb-contact" type="text" value={contact}
              onChange={(e) => setContact(e.target.value)} placeholder="邮箱 / 企微，方便回访" autoComplete="off"/>
            <label className="fb-file-label">附件 <span className="fb-opt">最多 3 个，单个 2MB</span></label>
            <input ref={fileRef} type="file" multiple
              accept={FEEDBACK_ALLOWED_MIME.join(",")} onChange={pickFiles}/>
            {files.length > 0 && (
              <ul className="fb-files">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`}>
                    {f.name}
                    <button type="button" onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                      aria-label={`移除 ${f.name}`}>×</button>
                  </li>
                ))}
              </ul>
            )}
            <label className="fb-consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}/>
              同意提交上述内容与当前页面地址，供维护者排查改进
            </label>
            {error && <div className="fb-err">{error}</div>}
            <div className="fb-actions">
              <button className="btn-example" type="button" onClick={onClose}>关闭</button>
              <button className="btn-generate" type="submit" disabled={submitting}>
                {submitting ? "提交中…" : "提交反馈 →"}
              </button>
            </div>
          </form>
        ) : (
          <div className="fb-admin">
            <div className="fb-admin-bar">
              <span>{items.length} 条反馈</span>
              <button className="btn-example" type="button" onClick={loadList} disabled={loading}>
                {loading ? "加载中…" : "刷新"}
              </button>
            </div>
            {listError && <div className="fb-err">{listError}</div>}
            {items.length === 0 && !loading && <div className="fb-empty">暂无反馈</div>}
            <div className="fb-list">
              {items.map((it) => (
                <article className="fb-item" key={it.id}>
                  <div className="fb-item-head">
                    <strong>#{it.id} · {it.user || "匿名"}</strong>
                    <span>{when(it.ts)}</span>
                    <button className="fb-del" type="button" onClick={() => remove(it.id)}>删除</button>
                  </div>
                  <div className="fb-item-meta">页面：{it.page || "/"}　联系：{it.contact || "未填"}</div>
                  <p className="fb-item-body">{it.body}</p>
                  {(it.files || []).length > 0 && (
                    <div className="fb-item-files">
                      {it.files.map((f) => (
                        <a key={f.id} href={feedbackFileUrl(it.id, f.id)} target="_blank" rel="noreferrer">
                          📎 {f.name}（{Math.ceil((f.size || 0) / 1024)} KB）
                        </a>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
