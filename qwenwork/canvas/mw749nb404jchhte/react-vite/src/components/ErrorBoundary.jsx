import React from "react";

// 渲染兜底：任一器件面板/结果视图抛错时避免整页白屏，给出可恢复入口。
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, copied: false };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // 保留到控制台便于排查；不向服务端上报，也不落盘。
    console.error("[ErrorBoundary]", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const detail = `${this.state.error?.name || "Error"}: ${this.state.error?.message || String(this.state.error)}`;
    return (
      <div className="error-boundary" role="alert">
        <h1>界面出现异常</h1>
        <p>
          模型计算与导出逻辑不受影响；请先重新加载页面。若仍复现，可复制下方错误信息反馈给管理员，并附上所选器件与输入参数。
        </p>
        <pre>{detail}</pre>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <button className="btn-example" type="button" onClick={() => window.location.reload()}>
            重新加载页面
          </button>
          <button
            className="btn-example"
            type="button"
            onClick={() => {
              const text = `${detail}\n${window.location.href}`;
              try {
                navigator.clipboard?.writeText(text).then(() => this.setState({ copied: true }));
              } catch {
                /* 剪贴板不可用时忽略 */
              }
            }}>
            {this.state.copied ? "已复制错误信息" : "复制错误信息"}
          </button>
        </div>
      </div>
    );
  }
}
