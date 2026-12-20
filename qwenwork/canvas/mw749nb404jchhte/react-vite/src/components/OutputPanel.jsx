import React from "react";
import { highlightedCode } from "../lib/exportHelpers.js";
import { ModelEngine } from "../lib/modelEngine.js";

const { trLog } = ModelEngine;

const LOG_CLASS = { "✓": "log-ok", "⚠": "log-warn", "✗": "log-err" };

// 输出面板：SPICE / 推导日志两个视图 + 复制与 .lib/.asy/.asc 导出 + 校验状态条。
export default function OutputPanel({ result, outputTab, validation, onOutputTab, onCopy, onExport }) {
  const codeHtml = result ? highlightedCode(result.spice) : null;
  const lineCount = result ? result.spice.split("\n").length : 0;

  return (
    <section id="output-panel" className="panel output-panel" aria-label="模型输出">
      <div className="output-heading">
        <span className="step-number">03</span>
        <h2>查看与导出</h2>
        <span className="line-count">{lineCount} 行</span>
      </div>

      <div className="output-tabs" role="tablist" aria-label="输出视图">
        <button
          className={`output-tab-btn${outputTab === "spice" ? " active" : ""}`}
          type="button"
          role="tab"
          aria-selected={outputTab === "spice"}
          onClick={() => onOutputTab("spice")}>
          SPICE 模型
        </button>
        <button
          className={`output-tab-btn${outputTab === "log" ? " active" : ""}`}
          type="button"
          role="tab"
          aria-selected={outputTab === "log"}
          onClick={() => onOutputTab("log")}>
          推导与提示
        </button>
      </div>

      <div className="output-toolbar">
        <button className="btn-icon primary" type="button" onClick={onCopy} disabled={!result}>
          复制代码
        </button>
        <button className="btn-icon primary" type="button" onClick={() => onExport("lib")} disabled={!result}>
          下载 .lib
        </button>
        <button className="btn-icon" type="button" onClick={() => onExport("asy")} disabled={!result}>
          下载 .asy
        </button>
        <button className="btn-icon" type="button" onClick={() => onExport("asc")} disabled={!result}>
          下载 .asc
        </button>
        <button
          className="btn-icon"
          type="button"
          onClick={() => onExport("cir")}
          disabled={!result}
          title="下载验证测试台 .cir：与 .lib 同目录后用 LTspice 运行，.meas 自动给出关键指标">
          验证 .cir
        </button>
        <button
          className="btn-icon primary"
          type="button"
          onClick={() => onExport("zip")}
          disabled={!result}
          title="一次下载 .lib、.asy（如有）、.asc、.cir 与 README.txt">
          全部打包 (.zip)
        </button>
      </div>

      <div className="export-guide">
        有子电路时，将同名 <strong>.lib、.asy、.asc、.cir</strong> 保存到同一文件夹；仅有 .MODEL
        时，按模型说明使用 LTspice 内置符号。可直接点「全部打包 (.zip)」一次下载（附 README
        使用说明，符号内 ModelFile 按基础文件名引用 .lib）。<strong>验证 .cir</strong>{" "}
        是与模型同目录即可运行的测试台，日志中 .meas 行给出关键指标与参考值对照。
      </div>

      {outputTab === "spice" ? (
        <pre className="code-view" role="tabpanel" aria-label="SPICE 代码">
          {result ? (
            <code dangerouslySetInnerHTML={{ __html: codeHtml }}/>
          ) : (
            <div className="code-placeholder">
              <div className="icon" aria-hidden="true">
                ⌁
              </div>
              填写参数后，生成的模型将在这里显示。
              <br/>
              可先点击“填入示例”体验。
            </div>
          )}
        </pre>
      ) : (
        <div className="log-view" role="tabpanel" aria-label="推导与提示">
          {result ? (
            result.logs.map((line, i) => {
              const cls = LOG_CLASS[line.charAt(0)] || "log-info";
              return (
                <div className={cls} key={i}>
                  {trLog(line)}
                </div>
              );
            })
          ) : (
            <div className="code-placeholder">生成模型后，这里会显示每个参数的推导与提示。</div>
          )}
        </div>
      )}

      <div className="validation-strip" role="status">
        <span className={`c-${validation.color}`}>{validation.message}</span>
      </div>
    </section>
  );
}
