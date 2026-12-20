// 参数模板备份：导出/导入 JSON 的纯函数，便于单测与复用。
// 模板只存浏览器 localStorage（最多 30 条）；清缓存或换电脑前可导出备份，导入时合并去重。
import { ModelEngine } from "./modelEngine.js";

export const MAX_TEMPLATES = 30;
export const TEMPLATE_BACKUP_FORMAT = "ltspice-templates";

const VALID_COMPONENTS = new Set(Object.values(ModelEngine.COMPONENTS).flat());

function sanitizeTemplate(raw, fallbackId) {
  if (!raw || typeof raw !== "object") return null;
  const component = typeof raw.component === "string" ? raw.component : "";
  if (!VALID_COMPONENTS.has(component)) return null;
  const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 40) : "";
  if (!name) return null;
  const params = raw.params && typeof raw.params === "object" && !Array.isArray(raw.params)
    ? Object.fromEntries(
        Object.entries(raw.params)
          .filter(([key, value]) => /^[A-Za-z0-9_]+$/.test(key) && (typeof value === "string" || typeof value === "number"))
          .map(([key, value]) => [key, String(value).slice(0, 200)])
      )
    : {};
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : fallbackId,
    name,
    component,
    params,
    partNumber: typeof raw.partNumber === "string" ? raw.partNumber.slice(0, 80) : "",
    manufacturer: typeof raw.manufacturer === "string" ? raw.manufacturer.slice(0, 80) : "",
    level: raw.level === 1 ? 1 : 3,
    savedAt: Number.isFinite(raw.savedAt) ? raw.savedAt : Date.now(),
  };
}

export function templateBackupText(templates) {
  return JSON.stringify(
    {
      format: TEMPLATE_BACKUP_FORMAT,
      version: 1,
      exportedAt: new Date().toISOString(),
      templates,
    },
    null,
    2
  );
}

// 导入备份并合并：保留现有模板（同 id 以现有为准或重分配导入 id），非法条目跳过，总量不超过 MAX_TEMPLATES。
export function mergeTemplates(existing, payload, now = Date.now()) {
  const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
  const incoming = Array.isArray(parsed)
    ? parsed
    : parsed && Array.isArray(parsed.templates)
      ? parsed.templates
      : null;
  if (!incoming) throw new Error("不是有效的模板备份文件");

  const current = Array.isArray(existing) ? existing : [];
  const usedIds = new Set(current.map((t) => t.id));
  const contentKey = (t) =>
    JSON.stringify([
      t.component,
      t.name,
      t.partNumber || "",
      t.manufacturer || "",
      t.level === 1 ? 1 : 3,
      Object.fromEntries(Object.entries(t.params || {}).sort(([a], [b]) => a.localeCompare(b))),
    ]);
  const seenContent = new Set(current.map(contentKey));
  const merged = [...current];
  let added = 0;
  let skipped = 0;

  for (let index = 0; index < incoming.length; index++) {
    const raw = incoming[index];
    const candidate = sanitizeTemplate(raw, `${now}-${index}`);
    if (!candidate) {
      skipped++;
      continue;
    }
    const key = contentKey(candidate);
    if (seenContent.has(key)) {
      skipped++;
      continue;
    }
    seenContent.add(key);
    if (usedIds.has(candidate.id)) candidate.id = `${now}-${index}-${Math.random().toString(36).slice(2, 8)}`;
    usedIds.add(candidate.id);
    merged.push(candidate);
    added++;
  }

  // 新导入的排在前面，超出上限的旧模板截掉。
  const ordered = merged
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (b.item.savedAt || 0) - (a.item.savedAt || 0) || b.index - a.index)
    .slice(0, MAX_TEMPLATES)
    .map(({ item }) => item);

  return { templates: ordered, added, skipped, total: ordered.length };
}
