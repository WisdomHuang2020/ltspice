// 验证测试台（.cir）生成：为 29 类器件各提供一份可一键运行的 LTspice 测试网表。
// 目标不是替代数据手册测试，而是让用户在本地 LTspice 用 .meas 指标快速核对生成的模型：
//   - 纯文本 .cir（LTspice / QSPICE 均可读的网表形式，本测试台面向 LTspice 26.x 的 .meas 语法）；
//   - 与模型 .lib 同目录，引用基础文件名；
//   - 关键结果写入 SPICE Output Log 的 .meas 行，与 docs/ltspice-sim-verify-*.md 的实机核对口径一致。
//
// 约定：固定测试条件只是示例偏置，用户可按自己的规格修改；注释里的“参考”数值来自官方实机核对。

// 从生成的 .lib 文本中取模型名（.MODEL 名称；子电路由 fileBase 引用，不需要模型名）。
function firstModelName(spice) {
  const match = /^\s*\.MODEL\s+([^\s(]+)/im.exec(spice || "");
  return match ? match[1] : null;
}

function header(result, extra = []) {
  const base = result.fileBase;
  const rows = [
    `* ${base} 验证测试台 — ${result.component || "LTspice 模型"}`,
    "* 由 LTspice 模型构建器生成；请与同名 .lib 放在同一目录。",
    "* 用法：用 LTspice 打开本文件按 Run；或命令行 `LTspice.exe -b -Run " + base + ".cir`。",
    "* 查看 SPICE Output Log 中 .meas 行（参考值见各段注释）；本测试台条件为示例，可按规格修改。",
    ...extra.map((line) => `* ${line}`),
    `.lib ${base}.lib`,
  ];
  return rows;
}

// 每个 builder 返回 { lines, meas, notes }，lines 会自动拼在 .end 之前。
const BUILDERS = {
  Resistor: () => ({
    intro: ["1mA 恒流激励测端电压：R = V(in) / 1mA；参考 10k → 10V。"],
    body: ["I1 0 in DC 1m", "X1 in 0 ${base}", ".op", ".meas OP V_1mA FIND V(in)", ".meas OP R_eff PARAM V_1mA/1m"],
  }),
  "Capacitor (Ceramic)": (r) => capacitorTb(r),
  "Capacitor (Electrolytic)": (r) => capacitorTb(r),
  "Capacitor (Film)": (r) => capacitorTb(r),
  Inductor: () => ({
    intro: ["1A 直流激励测直流端压：V = DCR；参考 10uH/52mΩ → 52mV（模型已显式 Rser=0）。"],
    body: ["I1 0 in DC 1", "X1 in 0 ${base}", ".op", ".meas OP V_1A FIND V(in)", ".meas OP Rdc PARAM V_1A/1"],
  }),
  "Ferrite Bead": () => ({
    intro: [
      "AC 1A @100MHz 测 |Z|：参考 ≈599Ω（模型拟合目标 600Ω）。",
      "LTspice 每次只执行一条分析指令；复核 DCR 可把 .ac 改为 .op 并给 I1 加 DC 1（参考 300mΩ）。",
    ],
    body: [
      "I1 0 in DC 0 AC 1",
      "X1 in 0 ${base}",
      ".options meascplxfmt=polar",
      ".ac lin 1 100Meg 100Meg",
      ".meas AC Z_100MHz FIND mag(V(in)) AT 100Meg",
    ],
  }),
  "Crystal (XTAL)": () => ({
    intro: ["AC 1A 在串联谐振点附近扫频，最小阻抗 ≈ 动态电阻 Rs（参考 8MHz 附近 ≈ 50Ω）。"],
    body: [
      "I1 0 in AC 1",
      "Rbleed in 0 1G",
      "X1 in 0 ${base}",
      ".options plotwinsize=0 meascplxfmt=polar",
      ".ac lin 4001 7.9995Meg 8.0005Meg",
      ".meas AC Zmin MIN mag(V(in))",
    ],
  }),
  "Varistor (MOV)": () => ({
    intro: [
      "电压源扫 -800V…800V，取 369V 与 ±710V 的 |I|；参考 369V≈1mA、710V≈100A、正负对称。",
    ],
    body: [
      "V1 in 0 DC 0",
      "X1 in 0 ${base}",
      ".dc V1 -800 800 1",
      ".meas DC I_369V FIND abs(I(V1)) AT 369",
      ".meas DC I_m369V FIND abs(I(V1)) AT -369",
      ".meas DC I_710V FIND abs(I(V1)) AT 710",
      ".meas DC I_m710V FIND abs(I(V1)) AT -710",
    ],
  }),
  "Thermistor (NTC)": () => ({
    intro: [
      "100uA 激励、25°C：R(T)=V(in)/100uA；参考 25°C≈10kΩ（1.0V），125°C≈350Ω（35mV）。",
      "把 .temp 25 改为 125 再运行即可核对高温阻值。",
    ],
    body: [
      "I1 0 in DC 100u",
      "X1 in 0 ${base}",
      ".temp 25",
      ".op",
      ".meas OP V_100uA FIND V(in)",
      ".meas OP R_eff PARAM V_100uA/100u",
    ],
  }),
  "Thermistor (PTC)": () => ({
    intro: [
      "100uA 激励、25°C：参考 ≈100Ω（10mV）；居里点 120°C 附近 ≈200Ω（20mV）。",
      "把 .temp 25 改为 120 / 140 再运行即可核对突变区。",
    ],
    body: [
      "I1 0 in DC 100u",
      "X1 in 0 ${base}",
      ".temp 25",
      ".op",
      ".meas OP V_100uA FIND V(in)",
      ".meas OP R_eff PARAM V_100uA/100u",
    ],
  }),
  "Diode (Signal)": (r) => diodeForwardTb(r, "10m", "VF_10mA", "10mA 正向：参考 ≈0.69V（Vishay 1N4148 参数）。"),
  "Diode (Schottky)": (r) => diodeForwardTb(r, "100m", "VF_100mA", "100mA 正向：参考 ≈0.25V。"),
  "Diode (Zener)": () => ({
    intro: ["5mA 反向击穿电流：VZ = -V(a)；参考 BZX84C5V1 ≈5.3V（BV 5.1V + Rs×5mA）。"],
    body: [
      "I1 a 0 DC 5m",
      "D1 a 0 ${model}",
      ".op",
      ".meas OP VZ_5mA FIND -V(a)",
    ],
  }),
  "TVS Diode": () => ({
    intro: [
      "反向电流扫描 0…31.1A：测量 1A 与 31.1A 时的钳位电压；",
      "参考 SMBJ12A（单向）≈13.69V @1A、≈20.17V @31.1A。",
    ],
    body: [
      "I1 a 0 DC 0",
      "D1 a 0 ${model}",
      ".dc I1 0 31.1 0.1",
      ".meas DC Vclamp_1A FIND -V(a) AT 1",
      ".meas DC Vclamp_31A FIND -V(a) AT 31.1",
    ],
  }),
  "Rectifier Diode": (r) => diodeForwardTb(r, "1", "VF_1A", "1A 正向：参考 ≈0.89V（1N4007 参数）。"),
  LED: (r) => diodeForwardTb(r, "20m", "VF_20mA", "20mA 正向：参考 ≈2.17V。"),
  Photodiode: () => ({
    intro: ["5V 反向偏置测暗电流：参考 ≈Is=2nA（VEMD2000X01 参数）。"],
    body: [
      "V1 k 0 DC 5",
      "D1 0 k ${model}",
      ".op",
      ".meas OP Irev_5V FIND abs(I(V1))",
    ],
  }),
  "BJT (NPN)": () => ({
    intro: ["Ib=100uA、Vce=5V：参考 Ic≈21.6mA、Vbe≈0.72V。"],
    body: [
      "Ib 0 b DC 100u",
      "Vce c 0 DC 5",
      "Q1 c b 0 ${model}",
      ".op",
      ".meas OP Ic_100uA FIND Ic(Q1)",
      ".meas OP Vbe_100uA FIND V(b)",
    ],
  }),
  "BJT (PNP)": () => ({
    intro: ["Vee=5V、Ib=100uA（拉出基极）：参考 |Ic|≈18.5mA、Veb≈0.73V。"],
    body: [
      "Vee e 0 DC 5",
      "Ib b 0 DC 100u",
      "Q1 0 b e ${model}",
      ".op",
      ".meas OP Ic_100uA FIND abs(Ic(Q1))",
      ".meas OP Veb_100uA FIND V(e)-V(b)",
    ],
  }),
  "MOSFET (N-Channel)": (r) => mosfetOnTb(r, "10", "1", "Vgs=10V、Id=1A 测 Vds；参考 Rds(on)≈44mΩ → 44mV。"),
  "MOSFET (P-Channel)": (r) => mosfetOnTb(r, "-10", "1", "Vgs=-10V、Is=1A 测 Vds（负值）；参考 ≈-117mV。", true),
  IGBT: () => ({
    intro: ["Vge=15V、Ic=20A：测 Vce(sat)；参考 ≈2.02V（简化模型，20A 标称 1.85V，见生成日志近似复核）。"],
    body: [
      "Vg g 0 DC 15",
      "Ic 0 c DC 20",
      "X1 c g 0 ${base}",
      ".op",
      ".meas OP Vce_20A FIND V(c)",
    ],
  }),
  "SCR / Thyristor": () => ({
    intro: ["门极注入 2mA、阳极强制 10mA 直流：测通态压降；参考约 0.43V（简化双晶体管锁存，压降偏低）。"],
    body: [
      "Ig 0 g DC 2m",
      "Ia 0 a DC 10m",
      "X1 a g 0 ${base}",
      ".op",
      ".meas OP Va_on_10mA FIND V(a)",
    ],
  }),
  TRIAC: () => ({
    intro: ["门极 5mA、MT2→MT1 强制 10mA：测通态压降；参考约 0.43V（简化双晶体管锁存，压降偏低）。"],
    body: [
      "Ig 0 g DC 5m",
      "Ia 0 mt2 DC 10m",
      "X1 0 g mt2 ${base}",
      ".op",
      ".meas OP Vmt2_on_10mA FIND V(mt2)",
    ],
  }),
  "GaN FET": (r) => mosfetOnTb(r, "6", "2", "Vgs=6V、Id=2A 测 Vds；参考 Rds(on)≈7mΩ → 14mV。"),
  "SiC MOSFET": (r) => mosfetOnTb(r, "20", "2", "Vgs=20V、Id=2A 测 Vds；参考 Rds(on)≈65mΩ → 130mV。"),
  "Op-Amp": () => ({
    intro: [
      "单位增益跟随器，±5V 阶跃（1ns 沿），±15V 供电：测压摆率与终值；参考 SR≈0.60V/µs、终值≈5.002V（跟随 +Vos 2mV）。",
      "不要用裸数字做节点名（如 2.5），统一使用命名网络。",
    ],
    body: [
      "Vcc vcc 0 DC 15",
      "Vee vee 0 DC -15",
      "Vin in 0 PULSE(-5 5 1u 1n 1n 24u 50u)",
      "X1 in out vcc vee out ${base}",
      ".tran 0 25u 0 2n",
      ".options plotwinsize=0",
      ".meas TRAN Vout_24us FIND V(out) AT 24u",
      ".meas TRAN T_m4 FIND time WHEN V(out)=-4",
      ".meas TRAN T_p4 FIND time WHEN V(out)=4",
      ".meas TRAN SR_VperUs PARAM 8/(T_p4-T_m4)/1e6",
    ],
  }),
  Comparator: () => ({
    intro: [
      "Vcc=5V、IN-=2.5V、10k 上拉，IN+ 从 1V 扫到 4V：",
      "参考 IN+=1V → ≈-1.25mV；IN+=4V → ≈5.00125V。",
    ],
    body: [
      "Vcc vcc 0 DC 5",
      "Vin inp 0 DC 1",
      "Vref inn 0 DC 2.5",
      "Rpu vcc out 10k",
      "X1 inp inn vcc 0 out ${base}",
      ".dc Vin 1 4 1",
      ".meas DC Vout_INP1 FIND V(out) AT 1",
      ".meas DC Vout_INP4 FIND V(out) AT 4",
    ],
  }),
  "LDO Regulator": () => ({
    intro: [
      "1A 满载、Vin 3.0V…5.0V 直流扫描：参考 4.4V→3.3007V、5.0V→3.3009V、3.8V→2.8512V、3.0V→2.0520V。",
    ],
    body: [
      "Vin vin 0 DC 4.4",
      "Iload out 0 DC 1",
      "X1 vin out 0 ${base}",
      ".dc Vin 3.0 5.0 0.05",
      ".meas DC Vout_3V0 FIND V(out) AT 3.0",
      ".meas DC Vout_3V8 FIND V(out) AT 3.8",
      ".meas DC Vout_4V4 FIND V(out) AT 4.4",
      ".meas DC Vout_5V0 FIND V(out) AT 5.0",
    ],
  }),
};

function capacitorTb() {
  return {
    intro: [
      "1mA 恒流在 10us 起对电容充电：ΔV/Δt = I/C，低频 ESR 台阶相对充电斜率可忽略。",
      "参考 100nF→≈100nF、470nF→≈470nF、1mF→≈1mF；结果取 C_eff。",
    ],
    body: [
      "I1 0 in PULSE(0 1m 10u 1u 1u 3m 6m)",
      "Rbleed in 0 1G",
      "X1 in 0 ${base}",
      ".tran 0 300u 0 1u",
      ".options plotwinsize=0 numdgt=7",
      ".meas TRAN V_t1 FIND V(in) AT 50u",
      ".meas TRAN V_t2 FIND V(in) AT 250u",
      ".meas TRAN C_eff PARAM 1m*200u/(V_t2-V_t1)",
    ],
  };
}

function diodeForwardTb(_r, current, name, note) {
  return {
    intro: [note],
    body: [`I1 0 a DC ${current}`, "D1 a 0 ${model}", ".op", `.meas OP ${name} FIND V(a)`],
  };
}

function mosfetOnTb(_r, vgs, id, note, pChannel = false) {
  return {
    intro: [note],
    body: pChannel
      ? [`Vg g 0 DC ${vgs}`, `Id d 0 DC ${id}`, "X1 d g 0 ${base}", ".op", `.meas OP Vds FIND V(d)`]
      : [`Vg g 0 DC ${vgs}`, `Id 0 d DC ${id}`, "X1 d g 0 ${base}", ".op", `.meas OP Vds FIND V(d)`],
  };
}

export function testbenchText(result) {
  const base = result.fileBase || "model";
  const component = result.component || "";
  const model = firstModelName(result.spice);
  const builder = BUILDERS[component];
  if (!builder) {
    return [
      ...header(result, ["此器件暂无专用测试台，可参考 .lib 中的模型与引脚定义自行搭建。"]),
      "* TODO: 按器件类型增加激励源、分析指令与 .meas。",
      ".op",
      ".end",
      "",
    ].join("\n");
  }
  const tb = builder(result);
  const lines = header(result, tb.intro).concat(
    tb.body.map((line) =>
      line.replaceAll("${base}", base).replaceAll("${model}", model || base)
    ),
    ".end",
    ""
  );
  return lines.join("\n");
}
