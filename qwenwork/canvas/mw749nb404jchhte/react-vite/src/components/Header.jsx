import React, { useState } from "react";
import ThemeSwitch from "./ThemeSwitch.jsx";

// 顶部品牌栏：标识、器件总数、本地状态、配色切换与来源说明。
export default function Header({ deviceCount, session, version, onFeedback }) {
  const [openSource, setOpenSource] = useState(false);
  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          LT
        </div>
        <div>
          <h1 className="brand-title">LTspice 模型构建器</h1>
          <div className="brand-subtitle">{deviceCount} 类器件可生成 · LTspice_help 维护 · v{version}</div>
        </div>
      </div>
      {/* id=topbarActions：登录管控的账号菜单挂到这里，跟随顶栏排布，
          不设这个 id 时它会浮动在右上角，压住配色与来源按钮。 */}
      <div className="header-right" id="topbarActions">
        {session && (
          <span className="presence-badge" title="当前在线人数 / 上限">
            {session.online}/{session.max} 在线
          </span>
        )}
        {session?.role === "admin" && <span className="role-badge">管理员</span>}
        <button className="btn-feedback" type="button" onClick={onFeedback} title="提交意见反馈">
          ✎ 反馈
        </button>
        <span className="badge-count">完整 29 类</span>
        <span className="local-status">
          <span className="status-dot" aria-hidden="true"/>
          本地运行
        </span>
        <ThemeSwitch/>
        <div className="source-details">
          <button
            className="icon-btn"
            type="button"
            onClick={() => setOpenSource((v) => !v)}
            aria-expanded={openSource}
            aria-label="来源与许可"
            title="来源与许可">
            ⓘ
          </button>
          {openSource && (
            <div className="source-card">
              <p>
                本项目由单文件工具 <code>spice_基础版.html</code> 迁移为 React + Vite 工程，并解锁全部 29
                类器件生成。
              </p>
              <p>
                模型算法基于 Kevin Davees 的 LTspice Model Builder（MIT License）；公式、示例与既有行为保留。
              </p>
              <p>
                本地修改：中文界面、导出注释、北京时间戳、界面与代码结构重构；生成文件头标注工具名，来源与许可见本面板。
              </p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
