// 统一请求层：站点所有服务端调用只从这里走（架构决议：api/ 管请求与契约解析）。
// 会话 Cookie 由 nginx 的 auth_request 链路维护，前端不碰 token。
import { API_BASE } from "../lib/siteConfig.js";

export class ApiError extends Error {
  constructor(status, data) {
    super(data?.error || data?.reason || `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

async function request(path, init = {}) {
  const headers = { ...(init.headers || {}) };
  if (init.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "same-origin",
    ...init,
    headers,
  });
  let data = null;
  if ((res.headers.get("content-type") || "").includes("json")) {
    try { data = await res.json(); } catch { data = null; }
  }
  if (!res.ok || (data && data.ok === false)) throw new ApiError(res.status, data);
  return data;
}

// ---- 会话与账号 ----
export const getSession = () => request("/session");

// ---- 意见反馈（线上 auth_server 增强版接口）----
export const submitFeedback = (payload) =>
  request("/feedback", { method: "POST", body: JSON.stringify(payload) });

export const listFeedback = (limit = 200) =>
  request(`/feedback?limit=${Math.max(1, Math.min(Number(limit) || 200, 500))}`);

export const deleteFeedback = (id) =>
  request(`/feedback?id=${encodeURIComponent(id)}`, { method: "DELETE" });

export const feedbackFileUrl = (fid, id) =>
  `${API_BASE}/feedback/file?fid=${encodeURIComponent(fid)}&id=${encodeURIComponent(id)}`;
