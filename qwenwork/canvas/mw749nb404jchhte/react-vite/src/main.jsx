import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import "./wd-theme.css";
import "./styles.css";

// 挂载根组件。首帧配色由 index.html 的 data-theme 决定（内联防闪脚本会先套用上次选择），
// 运行时由顶栏的配色切换器改写 <html data-theme>。
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App/>
    </ErrorBoundary>
  </React.StrictMode>
);
