import React, { useCallback, useEffect, useRef, useState } from "react";
import { ModelEngine } from "./lib/modelEngine.js";
import { readSubcircuit, downloadFile } from "./lib/exportHelpers.js";
import { templateBackupText, mergeTemplates } from "./lib/templateStore.js";
import Header from "./components/Header.jsx";
import DeviceTree from "./components/DeviceTree.jsx";
import ParamsPanel from "./components/ParamsPanel.jsx";
import OutputPanel from "./components/OutputPanel.jsx";
import FeedbackPanel from "./components/FeedbackPanel.jsx";
import { getSession } from "./api/http.js";
import { VERSION, FEATURES, TEMPLATE_STORAGE_KEY } from "./lib/siteConfig.js";

const { COMPONENTS, PARAMS, EXAMPLES, tr, routeGenerate, sanitizeName, sanitizeFilename } =
  ModelEngine;

const DEVICE_COUNT = Object.values(COMPONENTS).reduce((n, list) => n + list.length, 0);

export default function App() {
  const [component, setComponent] = useState(null);
  const [params, setParams] = useState({});
  const [partNumber, setPartNumber] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [level, setLevel] = useState(3);
  const [activeTab, setActiveTab] = useState(0);
  const [result, setResult] = useState(null);
  const [outputTab, setOutputTab] = useState("spice");
  const [validation, setValidation] = useState({ message: "等待生成模型", color: "muted" });
  const [tooltip, setTooltip] = useState(null);
  const [toast, setToast] = useState({ message: "", show: false });
  const [session, setSession] = useState(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [templates, setTemplates] = useState([]);
  const toastTimer = useRef(0);

  // 会话服务是唯一的服务端状态来源：角色、在线人数、反馈入口都由它决定。
  useEffect(() => {
    let alive = true;
    getSession().then((s) => { if (alive) setSession(s); }).catch(() => { if (alive) setSession(null); });
    return () => { alive = false; };
  }, []);

  // 参数模板存浏览器本地，不进服务端；读一次，写时同步回 localStorage。
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TEMPLATE_STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) setTemplates(saved);
    } catch { /* 坏数据忽略，不阻塞界面 */ }
  }, []);

  const notify = useCallback((message) => {
    setToast({ message, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 2000);
  }, []);

  const selectComponent = useCallback((name) => {
    setComponent(name);
    setParams({});
    setActiveTab(0);
    setPartNumber("");
    setManufacturer("");
    setTooltip(null);
  }, []);

  const loadExample = useCallback(() => {
    if (!component) {
      notify("请先选择器件");
      return;
    }
    const example = EXAMPLES[component];
    if (!example) {
      notify("此器件暂无示例");
      return;
    }
    const { part_number, manufacturer: mfr, ...rest } = example;
    setPartNumber(part_number || "");
    setManufacturer(mfr || "");
    setParams(rest);
    notify("示例已填入，可继续调整参数");
  }, [component, notify]);

  const generate = useCallback(() => {
    if (!component) {
      notify("请先选择器件");
      return;
    }
    const groups = Object.entries(PARAMS[component]);
    const missing = [];
    for (let t = 0; t < groups.length; t++) {
      for (const [key, label, unit, required] of groups[t][1]) {
        if (required && !(params[key] || "").toString().trim()) missing.push({ label, tab: t, key });
      }
    }
    if (missing.length) {
      const labels = missing.map((m) => m.label);
      setValidation({ message: `缺少必填参数：${labels.join(", ")}`, color: "error" });
      setActiveTab(missing[0].tab);
      notify(`缺少参数：${labels.slice(0, 2).join(", ")}${labels.length > 2 ? "…" : ""}`);
      return;
    }
    const pn = partNumber.trim() || "COMP";
    let generated;
    try {
      generated = routeGenerate(component, params, pn, manufacturer.trim(), level);
    } catch (error) {
      setValidation({ message: `生成失败：${error.message}`, color: "error" });
      notify("参数处理失败，请检查输入数值");
      return;
    }
    const [spice, engineLogs] = generated;
    const subckt = readSubcircuit(spice);
    const logs = [...engineLogs];
    if (subckt) {
      logs.push(
        `ℹ 此输出为 .SUBCKT 子电路，包含 ${subckt.pins.length} 个引脚（${subckt.pins.join(
          ", "
        )}）；下载 .asy 可获得匹配符号。`
      );
    } else if (!spice.startsWith("* ERROR")) {
      logs.push("ℹ 此输出使用 LTspice 内置符号；请查看 .asc 中的器件类型及使用说明。");
    }
    setResult({
      component,
      partNumber: pn,
      manufacturer: manufacturer.trim(),
      level,
      fileBase: sanitizeFilename(sanitizeName(partNumber.trim()) || "model"),
      spice,
      subckt,
      logs,
    });
    setOutputTab("spice");
    const errors = logs.filter((line) => line.startsWith("✗"));
    const warnings = logs.filter((line) => line.startsWith("⚠"));
    if (errors.length) setValidation({ message: errors.join(" | "), color: "error" });
    else if (warnings.length) setValidation({ message: warnings.join(" | "), color: "warning" });
    else
      setValidation({
        message: `✓ 模型已生成 — ${logs.filter((line) => line.startsWith("✓")).length} 个参数已处理`,
        color: "success",
      });
    notify(errors.length ? "请检查模型生成提示" : "模型已生成");
  }, [component, params, partNumber, manufacturer, level, notify]);

  // 快捷键：Ctrl/Cmd + Enter 直接生成，不必滚到底部找按钮。
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); generate(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [generate]);

  const persistTemplates = useCallback((next) => {
    setTemplates(next);
    try { localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(next)); }
    catch { /* 隐私模式下写不进去，功能降级但界面不报错 */ }
  }, []);

  const exportTemplates = useCallback(() => {
    if (!templates.length) { notify("暂无已保存模板可导出"); return; }
    const blob = new Blob([templateBackupText(templates)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ltspice-templates.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`已导出 ${templates.length} 个模板备份`);
  }, [templates, notify]);

  const importTemplates = useCallback((text) => {
    try {
      const { templates: next, added, skipped } = mergeTemplates(templates, text);
      if (!added) { notify("没有可导入的有效模板"); return; }
      persistTemplates(next);
      notify(`已导入 ${added} 个模板${skipped ? `，跳过 ${skipped} 条无效或重复` : ""}`);
    } catch {
      notify("模板备份文件无法解析");
    }
  }, [templates, persistTemplates, notify]);

  const saveTemplate = useCallback(() => {
    if (!component) { notify("请先选择器件"); return; }
    const name = window.prompt("给这套参数起个名字（例如：10k 0402 电阻）",
      `${tr(component)} ${partNumber || ""}`.trim());
    if (!name || !name.trim()) return;
    const next = [{
      id: String(Date.now()),
      name: name.trim().slice(0, 40),
      component, params: { ...params }, partNumber, manufacturer, level,
      savedAt: Date.now(),
    }, ...templates].slice(0, 30);
    persistTemplates(next);
    notify("参数模板已保存到本机");
  }, [component, params, partNumber, manufacturer, level, templates, persistTemplates, notify, tr]);

  const loadTemplate = useCallback((id) => {
    const t = templates.find((x) => x.id === id);
    if (!t) { notify("模板不存在"); return; }
    setComponent(t.component);
    setParams(t.params || {});
    setPartNumber(t.partNumber || "");
    setManufacturer(t.manufacturer || "");
    setLevel(t.level || 3);
    setActiveTab(0);
    setResult(null);
    setValidation({ message: "模板已载入，可调整后生成", color: "muted" });
    notify(`已载入模板「${t.name}」`);
  }, [templates, notify]);

  const deleteTemplate = useCallback((id) => {
    persistTemplates(templates.filter((x) => x.id !== id));
    notify("模板已删除");
  }, [templates, persistTemplates, notify]);

  const showHelp = useCallback((text, event) => {
    const rect = event?.currentTarget?.getBoundingClientRect?.();
    const x = event?.clientX ?? rect?.left ?? 0;
    const y = event?.clientY ?? rect?.bottom ?? 0;
    setTooltip({
      text,
      x: Math.max(8, Math.min(x + 12, window.innerWidth - 340)),
      y: Math.max(8, Math.min(y - 8, window.innerHeight - 160)),
    });
  }, []);
  const hideHelp = useCallback(() => setTooltip(null), []);

  const copy = useCallback(async () => {
    if (!result?.spice) {
      notify("请先生成模型");
      return;
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(result.spice);
      notify("已复制到剪贴板");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = result.spice;
      textarea.style.cssText = "position:fixed;left:-9999px";
      document.body.append(textarea);
      textarea.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch {
        /* 浏览器可能禁止旧式复制。 */
      }
      textarea.remove();
      notify(copied ? "已复制到剪贴板" : "复制失败，请手动选中代码复制");
    }
  }, [result, notify]);

  const exportFile = useCallback(
    (extension) => {
      if (!result?.spice) {
        notify("请先生成模型");
        return;
      }
      if (extension === "asy" && !result.subckt) {
        notify("此模型使用 LTspice 内置符号，请查看 .asc 中的说明");
        return;
      }
      downloadFile(result, extension);
      notify(
        extension === "zip"
          ? "已下载打包文件（.zip，含 .lib/.asy/.asc/.cir 与说明）"
          : extension === "cir"
            ? "已下载验证测试台 .cir（与 .lib 同目录运行，结果见 .meas）"
            : `已下载 .${extension} ${{ lib: "模型", asy: "符号", asc: "原理图" }[extension]}文件`
      );
    },
    [result, notify]
  );

  return (
    <div className="app-root" data-component="ltspice-model-builder">
      <Header deviceCount={DEVICE_COUNT} session={session} version={VERSION}
        onFeedback={() => setFeedbackOpen(true)} />
      <main className="main-layout" data-component="workbench">
        <DeviceTree selected={component} onSelect={selectComponent} />
        <ParamsPanel
          component={component}
          partNumber={partNumber}
          manufacturer={manufacturer}
          level={level}
          params={params}
          activeTab={activeTab}
          onMeta={(patch) => {
            if (patch.partNumber !== undefined) setPartNumber(patch.partNumber);
            if (patch.manufacturer !== undefined) setManufacturer(patch.manufacturer);
            if (patch.level !== undefined) setLevel(patch.level);
          }}
          onParam={(key, value) => setParams((p) => ({ ...p, [key]: value }))}
          onTab={setActiveTab}
          onGenerate={generate}
          onExample={loadExample}
          onHelp={showHelp}
          onHelpHide={hideHelp}
          templates={FEATURES.templates ? templates : []}
          onSaveTemplate={saveTemplate}
          onLoadTemplate={loadTemplate}
          onDeleteTemplate={deleteTemplate}
          onExportTemplates={exportTemplates}
          onImportTemplates={importTemplates} />
        <OutputPanel
          result={result}
          outputTab={outputTab}
          validation={validation}
          onOutputTab={setOutputTab}
          onCopy={copy}
          onExport={exportFile} />
      </main>

      {tooltip && (
        <div
          className="tooltip"
          role="tooltip"
          style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}>
          {tooltip.text}
        </div>
      )}
      <div className={`toast${toast.show ? " show" : ""}`} role="status" aria-live="polite">
        {toast.message}
      </div>
      {FEATURES.feedback && (
        <FeedbackPanel
          open={feedbackOpen}
          onClose={() => setFeedbackOpen(false)}
          session={session}
          notify={notify} />
      )}
    </div>
  );
}
