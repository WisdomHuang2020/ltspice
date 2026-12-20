import React, { useEffect, useRef, useState } from "react";

// 8 套配色切换器：样式与站点通用的 wd-theme.css 一致，
// 选择写入 localStorage(wd.theme) 与父域 cookie(wd_theme)，与其它内部站点共享。
export const THEMES = [
  { id: "sea-salt", name: "海盐青", dot: "#0e7490" },
  { id: "dark-teal", name: "深墨 teal", dot: "#14b8a6" },
  { id: "blue", name: "蓝调浅色", dot: "#0070c0" },
  { id: "navy-tech", name: "深蓝科技", dot: "#3aa0e8" },
  { id: "graphite", name: "石墨灰", dot: "#3f4855" },
  { id: "warm-paper", name: "米白手册", dot: "#9a5b13" },
  { id: "forest", name: "森林墨绿", dot: "#3fbf7f" },
  { id: "indigo", name: "靛紫柔光", dot: "#5b4bd6" },
];

const DARK = ["dark-teal", "navy-tech", "forest"];
const KEY = "wd.theme";
const DEFAULT = "blue";

const known = (id) => THEMES.some((t) => t.id === id);

function readCookie() {
  const m = document.cookie.match(/(?:^|;\s*)wd_theme=([a-z-]+)/);
  return m && known(m[1]) ? m[1] : null;
}

function writeCookie(id) {
  const host = location.hostname;
  if (/^[0-9.]+$/.test(host) || host === "localhost") return;
  const parts = host.split(".");
  if (parts.length < 3) return;
  document.cookie = `wd_theme=${id}; Domain=.${parts.slice(-2).join(".")}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

function initialTheme() {
  const fromCookie = readCookie();
  if (fromCookie) return fromCookie;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && known(saved)) return saved;
  } catch {
    /* 隐私模式下 localStorage 可能不可写。 */
  }
  const attr = document.documentElement.getAttribute("data-theme");
  return known(attr) ? attr : DEFAULT;
}

export default function ThemeSwitch() {
  const [theme, setTheme] = useState(initialTheme);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = DARK.includes(theme) ? "dark" : "light";
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* 忽略写入失败。 */
    }
    writeCookie(theme);
  }, [theme]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("click", onDoc, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`wd-theme${open ? " open" : ""}`} ref={wrapRef}>
      <button
        className="wd-theme-btn"
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="切换页面配色"
        title="切换页面配色"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true">
          <circle cx="12" cy="12" r="9"/>
          <circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none"/>
          <circle cx="15" cy="10" r="1.2" fill="currentColor" stroke="none"/>
          <circle cx="9.6" cy="15.2" r="1.2" fill="currentColor" stroke="none"/>
          <circle cx="14.4" cy="15.2" r="1.2" fill="currentColor" stroke="none"/>
        </svg>
        <span>配色</span>
      </button>
      <div className="wd-theme-pop" role="menu">
        <div className="wd-theme-hd">页面配色 · 8 套</div>
        {THEMES.map((item) => (
          <button
            key={item.id}
            className="wd-theme-item"
            type="button"
            role="menuitemradio"
            data-theme-id={item.id}
            aria-checked={theme === item.id}
            onClick={() => {
              setTheme(item.id);
              setOpen(false);
            }}>
            <span className="wd-theme-dot" style={{ background: item.dot }}/>
            <span className="wd-theme-name">{item.name}</span>
            <span className="wd-theme-tick">✓</span>
          </button>
        ))}
      </div>
    </div>
  );
}
