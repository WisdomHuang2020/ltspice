// 站点单一版本来源与能力开关（架构决议 2026-12-19）。
// 版本号只在这里改；顶栏、反馈上报、发布记录都从这里取。
export const VERSION = "2.3.0";

// nginx 把 /__wd/api/ 反代到 127.0.0.1 的会话服务，站点不写主机与端口。
export const API_BASE = "/__wd/api";

export const FEATURES = {
  feedback: true,       // 登录用户可提交意见反馈（线上 auth_server 新版能力）
  adminFeedback: true,  // 角色 admin 可查看/管理反馈
  templates: true,      // 参数模板存 localStorage
};

export const TEMPLATE_STORAGE_KEY = "ltspice.paramTemplates.v1";

// 与服务端 FB_ALLOWED_MIME 保持一致，前端先挡一道，避免白跑一趟请求。
export const FEEDBACK_ALLOWED_MIME = [
  "image/png", "image/jpeg", "image/webp", "image/gif",
  "application/pdf", "text/plain", "text/csv",
];
export const FEEDBACK_BODY_MAX = 4000;
export const FEEDBACK_FILES_MAX = 3;
export const FEEDBACK_FILE_BYTES = 2 * 1024 * 1024;
