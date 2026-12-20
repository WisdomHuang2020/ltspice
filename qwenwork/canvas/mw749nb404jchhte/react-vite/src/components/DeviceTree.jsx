import React, { useMemo, useState } from "react";
import { ModelEngine } from "../lib/modelEngine.js";

const { COMPONENTS, EXAMPLES, tr } = ModelEngine;

// 常用别名/缩写（数据手册与选型口头叫法），让搜索不只匹配中英文名称。
const ALIASES = {
  Resistor: "电阻 res",
  "Capacitor (Ceramic)": "陶瓷电容 mlcc",
  "Capacitor (Electrolytic)": "电解电容",
  "Capacitor (Film)": "薄膜电容",
  Inductor: "电感 扼流圈",
  "Ferrite Bead": "磁珠 铁氧体",
  "Crystal (XTAL)": "晶振 晶体 xtal",
  "Varistor (MOV)": "压敏电阻 mov 浪涌",
  "Thermistor (NTC)": "热敏电阻 ntc",
  "Thermistor (PTC)": "热敏电阻 ptc 自恢复",
  "Diode (Signal)": "二极管 开关管",
  "Diode (Schottky)": "肖特基",
  "Diode (Zener)": "稳压二极管 齐纳 zener",
  "TVS Diode": "tvs esd 瞬态抑制",
  "Rectifier Diode": "整流二极管",
  LED: "发光二极管",
  Photodiode: "光电二极管",
  "BJT (NPN)": "三极管 双极 npn",
  "BJT (PNP)": "三极管 双极 pnp",
  "MOSFET (N-Channel)": "mos 场效应 nmos",
  "MOSFET (P-Channel)": "mos 场效应 pmos",
  IGBT: "绝缘栅双极 igbt",
  "SCR / Thyristor": "晶闸管 可控硅 scr",
  TRIAC: "双向可控硅 triac",
  "GaN FET": "氮化镓 gan",
  "SiC MOSFET": "碳化硅 sic",
  "Op-Amp": "运放 运算放大器 opamp",
  Comparator: "比较器",
  "LDO Regulator": "ldo 稳压器 线性稳压",
};

function searchText(name) {
  const example = EXAMPLES[name];
  return [
    name,
    tr(name),
    example?.part_number,
    example?.manufacturer,
    ALIASES[name],
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

// 左侧器件树：分组折叠 + 中英文/型号/别名搜索 + 键盘上下选择 + 选中态。搜索时自动展开命中分组。
export default function DeviceTree({ selected, onSelect }) {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState({});
  const [focusIndex, setFocusIndex] = useState(-1);

  const needle = query.trim().toLowerCase();
  const searching = needle.length > 0;

  const groups = useMemo(
    () =>
      Object.entries(COMPONENTS)
        .map(([group, items]) => [
          group,
          searching ? items.filter((name) => searchText(name).includes(needle)) : items,
        ])
        .filter(([, items]) => items.length > 0),
    [needle, searching]
  );

  const visibleItems = useMemo(
    () => (searching ? groups.flatMap(([, items]) => items) : []),
    [groups, searching]
  );

  const choose = (name) => {
    onSelect(name);
    setFocusIndex(-1);
  };

  const onSearchKeyDown = (event) => {
    if (!searching || visibleItems.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setFocusIndex((index) => (index + 1) % visibleItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setFocusIndex((index) => (index <= 0 ? visibleItems.length - 1 : index - 1));
    } else if (event.key === "Enter") {
      if (focusIndex >= 0 && visibleItems[focusIndex]) {
        event.preventDefault();
        choose(visibleItems[focusIndex]);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      setQuery("");
      setFocusIndex(-1);
    }
  };

  return (
    <aside className="panel" aria-label="器件选择">
      <h2 className="panel-title">
        <span className="step-number">01</span>选择器件
      </h2>
      <div className="search-wrap">
        <input
          className="search-box"
          type="search"
          placeholder="搜索名称、型号或别名（如 LDO / TVS）…"
          aria-label="搜索器件（支持名称、型号、别名，方向键选择）"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocusIndex(-1);
          }}
          onKeyDown={onSearchKeyDown}/>
      </div>
      <nav className="comp-tree" aria-label="器件分类">
        {groups.length === 0 ? (
          <div className="empty-search">没有找到匹配的器件，请尝试中文、英文、型号或别名（如 LDO）。</div>
        ) : (
          groups.map(([group, items]) => {
            const open = searching || !collapsed[group];
            return (
              <div key={group}>
                <button
                  className="cat-header"
                  type="button"
                  aria-expanded={open}
                  onClick={() => setCollapsed((prev) => ({ ...prev, [group]: !prev[group] }))}>
                  <span>{tr(group)}</span>
                  <span className="chev" aria-hidden="true">
                    ⌄
                  </span>
                </button>
                {open &&
                  items.map((name) => {
                    const focused = searching && visibleItems[focusIndex] === name;
                    return (
                      <button
                        key={name}
                        className={`comp-item${selected === name ? " active" : ""}${focused ? " kbd-focus" : ""}`}
                        type="button"
                        aria-pressed={selected === name}
                        onMouseEnter={() => {
                          if (searching) setFocusIndex(visibleItems.indexOf(name));
                        }}
                        onClick={() => choose(name)}>
                        {tr(name)}
                        {searching && EXAMPLES[name]?.part_number ? (
                          <span className="comp-model">{EXAMPLES[name].part_number}</span>
                        ) : null}
                      </button>
                    );
                  })}
              </div>
            );
          })
        )}
      </nav>
    </aside>
  );
}
