import React, { useRef, useState } from "react";
import { ModelEngine } from "../lib/modelEngine.js";

const { PARAMS, tr } = ModelEngine;

// 参数填写面板：型号 / 制造商 / 模型级别 + 分组标签页 + 参数字段 + 生成操作。
export default function ParamsPanel({
  component,
  partNumber,
  manufacturer,
  level,
  params,
  activeTab,
  onMeta,
  onParam,
  onTab,
  onGenerate,
  onExample,
  onHelp,
  onHelpHide,
  templates = [],
  onSaveTemplate,
  onLoadTemplate,
  onDeleteTemplate,
  onExportTemplates,
  onImportTemplates
}) {
  const groups = component ? Object.entries(PARAMS[component]) : [];
  const [selectedId, setSelectedId] = useState("");
  const importRef = useRef(null);

  const handleImportFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onImportTemplates?.(String(reader.result || ""));
    reader.onerror = () => onImportTemplates?.("");
    reader.readAsText(file);
  };

  return (
    <section id="params-panel" className="panel" aria-label="模型参数">
      <div className="params-heading">
        <span className="step-number">02</span>
        <h2>填写数据手册参数</h2>
      </div>

      <div className="params-top">
        <div className="comp-title">{component ? tr(component) : "选择器件"}</div>
        <div className="field-group">
          <label htmlFor="part-number">器件型号</label>
          <input
            id="part-number"
            type="text"
            value={partNumber}
            onChange={(e) => onMeta({ partNumber: e.target.value })}
            placeholder="例如 RC0402FR-0710KL"
            autoComplete="off"/>
        </div>
        <div className="field-group">
          <label htmlFor="manufacturer">制造商</label>
          <input
            id="manufacturer"
            type="text"
            value={manufacturer}
            onChange={(e) => onMeta({ manufacturer: e.target.value })}
            placeholder="可选，例如 Yageo"
            autoComplete="off"/>
        </div>
        <div className="field-group level-field">
          <label htmlFor="model-level">模型级别</label>
          <select id="model-level" value={level} onChange={(e) => onMeta({ level: Number(e.target.value) })}>
            <option value={3}>Level 3 · 详细模型</option>
            <option value={1}>Level 1 · 基础模型</option>
          </select>
        </div>
      </div>

      <div className="template-bar">
        <span className="template-label">参数模板</span>
        <select
          className="template-select"
          value={selectedId}
          aria-label="已保存的参数模板"
          onChange={(e) => setSelectedId(e.target.value)}>
          <option value="">选择已保存模板…</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>{t.name} · {t.component ? tr(t.component) : "未知"}</option>
          ))}
        </select>
        <button className="btn-example" type="button" disabled={!selectedId}
          onClick={() => onLoadTemplate?.(selectedId)}>载入</button>
        <button className="btn-example" type="button" disabled={!selectedId}
          onClick={() => { onDeleteTemplate?.(selectedId); setSelectedId(""); }}>删除</button>
        <button className="btn-example" type="button" onClick={() => onSaveTemplate?.()}>保存当前</button>
        <button className="btn-example" type="button" disabled={!templates.length}
          title="把已保存模板导出为 JSON 备份（清缓存或换电脑前）"
          onClick={() => onExportTemplates?.()}>导出备份</button>
        <button className="btn-example" type="button"
          title="导入之前导出的模板备份 JSON（合并去重）"
          onClick={() => importRef.current?.click()}>导入备份</button>
        <input ref={importRef} type="file" accept=".json,application/json" style={{ display: "none" }}
          aria-hidden="true" tabIndex={-1} onChange={handleImportFile}/>
      </div>

      <div className="work-hint">
        数值按 LTspice 约定解析{" "}
        <code>k（千）、Meg（兆）、m 或 M（毫）、u/µ（微）、n（纳）、p（皮）、f 或 F（飞法）</code>；支持{" "}
        <code>3k4 = 3.4k、4R7 = 4.7、1M5 = 1.5m</code> 这类 RKM 记法。<br />
        注意：<strong>M 表示毫、F 表示飞法（1e-15）而不是法拉</strong>（与 LTspice 一致），兆请写 Meg；解析有歧义时会在生成日志中提示。
      </div>

      {component ? (
        <>
          <div className="tabs-bar" role="tablist" aria-label="参数分组">
            {groups.map(([name], i) => (
              <button
                key={name}
                className={`tab-btn${i === activeTab ? " active" : ""}`}
                type="button"
                role="tab"
                aria-selected={i === activeTab}
                onClick={() => onTab(i)}>
                {tr(name)}
              </button>
            ))}
          </div>
          <div className="form-content">
            <div className="params-grid">
              {groups[activeTab]?.[1].map(([key, label, unit, required, help, options]) => (
                <div className="param-row" key={key}>
                  <label className="param-label" htmlFor={`param-${key}`}>
                    <span className="param-name">{label}</span>
                    <span className="param-unit">{unit || ""}</span>
                    {required && <span className="param-required-badge">必填</span>}
                  </label>
                  {options ? (
                    <select
                      className="param-select"
                      id={`param-${key}`}
                      value={params[key] || options[0]}
                      onChange={(e) => onParam(key, e.target.value)}>
                      {options.map((v) => (
                        <option key={v} value={v}>
                          {tr(v)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="param-input"
                      id={`param-${key}`}
                      type="text"
                      value={params[key] || ""}
                      onChange={(e) => onParam(key, e.target.value)}
                      placeholder={required ? "必填" : "选填"}
                      aria-required={required}
                      autoComplete="off"/>
                  )}
                  <button
                    className="info-btn"
                    type="button"
                    aria-label={`查看${label}的说明`}
                    onMouseEnter={(e) => help && onHelp(help, e)}
                    onFocus={(e) => help && onHelp(help, e)}
                    onMouseLeave={onHelpHide}
                    onBlur={onHelpHide}
                    onClick={(e) => (help ? onHelp(help, e) : onHelpHide())}>
                    i
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="form-content">
          <div className="no-comp">请选择器件以填写参数。</div>
        </div>
      )}

      <div className="generate-bar">
        <button className="btn-generate" type="button" onClick={onGenerate}>
          生成 SPICE 模型 →
        </button>
        <button className="btn-example" type="button" onClick={onExample}>
          填入示例
        </button>
      </div>
    </section>
  );
}
