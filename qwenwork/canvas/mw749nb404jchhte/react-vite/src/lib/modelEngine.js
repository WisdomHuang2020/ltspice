// LTspice 模型引擎（完整 29 类）——迁移自 spice_基础版.html。
// 公式、参数、示例与既有生成行为保持原样；仅调整了 .lib 头部署名。
// 数据来源：Kevin Davees 的 LTspice Model Builder（MIT License），中文界面与本地修改见项目说明。
export const ModelEngine = (() => {
  "use strict";

  const ZH = {
    Passives: "无源器件",
    Protection: "保护器件",
    Diodes: "二极管",
    Transistors: "晶体管与功率器件",
    ICs: "集成电路",
    Resistor: "电阻",
    "Capacitor (Ceramic)": "陶瓷电容",
    "Capacitor (Electrolytic)": "电解电容",
    "Capacitor (Film)": "薄膜电容",
    Inductor: "电感",
    "Ferrite Bead": "磁珠",
    "Crystal (XTAL)": "晶体谐振器（XTAL）",
    "Varistor (MOV)": "压敏电阻（MOV）",
    "Thermistor (NTC)": "负温度系数热敏电阻（NTC）",
    "Thermistor (PTC)": "正温度系数热敏电阻（PTC）",
    "Diode (Signal)": "信号二极管",
    "Diode (Schottky)": "肖特基二极管",
    "Diode (Zener)": "稳压二极管",
    "TVS Diode": "瞬态抑制二极管（TVS）",
    "Rectifier Diode": "整流二极管",
    LED: "发光二极管（LED）",
    Photodiode: "光电二极管",
    "BJT (NPN)": "NPN 双极晶体管",
    "BJT (PNP)": "PNP 双极晶体管",
    "MOSFET (N-Channel)": "N 沟道 MOSFET",
    "MOSFET (P-Channel)": "P 沟道 MOSFET",
    IGBT: "绝缘栅双极晶体管（IGBT）",
    "SCR / Thyristor": "晶闸管（SCR）",
    TRIAC: "双向晶闸管（TRIAC）",
    "GaN FET": "氮化镓场效应管（GaN）",
    "SiC MOSFET": "碳化硅 MOSFET（SiC）",
    "Op-Amp": "运算放大器",
    Comparator: "比较器",
    "LDO Regulator": "低压差稳压器（LDO）",
    Electrical: "电气参数",
    Parasitics: "寄生参数",
    Ratings: "额定值",
    Thermal: "热参数",
    Capacitances: "电容参数",
    "Body Diode": "体二极管",
    Supply: "电源与输出",
    No: "否",
    Yes: "是",
    Resistance: "电阻值",
    TC1: "一阶温度系数 TC1",
    TC2: "二阶温度系数 TC2",
    "Voltage Coefficient": "电压系数",
    "Series Inductance": "串联电感",
    "Shunt Capacitance": "并联电容",
    "Power Rating": "额定功率",
    "Max Voltage": "最大工作电压",
    Capacitance: "电容值",
    Dielectric: "介质类型",
    "Temp Coefficient": "温度系数",
    ESR: "等效串联电阻 ESR",
    "ESR @ 100kHz": "100 kHz 等效串联电阻",
    ESL: "等效串联电感 ESL",
    SRF: "自谐振频率 SRF",
    "Voltage Rating": "额定电压",
    "Leakage Current": "漏电流",
    "Ripple Current": "纹波电流",
    Inductance: "电感值",
    DCR: "直流电阻 DCR",
    "Q Factor": "品质因数 Q",
    "Q Test Frequency": "Q 测试频率",
    "Saturation Current": "饱和电流",
    "RMS Current": "有效值电流",
    "Impedance @100MHz": "100 MHz 阻抗",
    "R @100MHz": "100 MHz 电阻分量",
    "X @100MHz": "100 MHz 电抗分量",
    "Max Current": "最大电流",
    "Series Resonance": "串联谐振频率",
    "Parallel Resonance": "并联谐振频率",
    "Motional Resistance": "动态电阻",
    "Nominal Voltage": "标称电压",
    "Clamping Voltage": "钳位电压",
    "Surge Current": "浪涌电流",
    "Non-linearity Alpha": "非线性系数 α",
    "AC Voltage Rating": "交流额定电压",
    "Energy Rating": "额定吸收能量",
    "Resistance @25°C": "25°C 电阻值",
    "B Constant": "B 常数",
    Tolerance: "容差",
    "Minimum Resistance": "最小电阻",
    "Curie Temperature": "居里温度",
    "Ideality Factor": "理想因子 N",
    "Series Resistance": "串联电阻",
    "Forward Voltage": "正向压降 Vf",
    "Test Current": "测试电流",
    "Junction Capacitance": "结电容",
    "Junction Potential": "结势垒电压",
    "Transit Time": "渡越时间 TT",
    "Breakdown Voltage": "击穿电压",
    "Repetitive Reverse Voltage": "重复峰值反向电压",
    "Zener Voltage": "稳压电压",
    "Dynamic Resistance": "动态电阻",
    "Peak Current": "峰值电流",
    Bidirectional: "双向配置",
    "Peak Power": "峰值功率",
    "Reverse Voltage": "反向电压",
    "Max Forward Current": "最大正向电流",
    Wavelength: "发光波长",
    "Dark Current": "暗电流",
    Responsivity: "光响应度",
    "Peak Wavelength": "峰值响应波长",
    "Forward Beta (hFE)": "直流电流增益 hFE",
    "Early Voltage": "厄利电压 VAF",
    "Knee Current": "拐点电流 IKF",
    "Forward Emission Coeff": "正向发射系数 NF",
    Cje: "基极–发射极电容 Cje",
    Cjc: "基极–集电极电容 Cjc",
    "Forward Transit Time": "正向渡越时间 TF",
    Rc: "集电极电阻 Rc",
    Re: "发射极电阻 Re",
    Rb: "基极电阻 Rb",
    "Rth(j-c)": "结到壳热阻",
    "Rth(c-s)": "壳到散热器热阻",
    Vceo: "集电极–发射极击穿电压",
    "Ic Max": "最大集电极电流",
    "Threshold Voltage": "阈值电压",
    "RDS(on)": "导通电阻 RDS(on)",
    "Vgs for RDS(on)": "导通电阻测试栅压 Vgs",
    "Id for RDS(on)": "导通电阻测试漏极电流 Id",
    Lambda: "沟道长度调制系数 λ",
    Ciss: "输入电容 Ciss",
    Coss: "输出电容 Coss",
    Crss: "反向传输电容 Crss",
    "Gate Charge Qg": "总栅极电荷 Qg",
    "Diode Vf": "体二极管正向压降",
    "Reverse Recovery": "反向恢复时间 trr",
    "Vds Max": "最大漏源电压",
    "Id Max": "最大漏极电流",
    "Pd Max": "最大耗散功率",
    "Vce(sat)": "集电极–发射极饱和压降",
    "Ic at Vce(sat)": "饱和压降测试电流 Ic",
    "Vge for Vce(sat)": "饱和压降测试栅压 Vge",
    "Fall Time": "电流下降时间",
    Cies: "输入电容 Cies",
    Coes: "输出电容 Coes",
    Cres: "反向传输电容 Cres",
    "Vce Max": "最大集电极–发射极电压",
    "On-state Resistance": "通态电阻",
    "Blocking Voltage": "断态电压",
    "Holding Current": "维持电流",
    "Latching Current": "擎住电流",
    "Avg Current": "平均通态电流",
    "Tj Max": "最高结温",
    "Open Loop Gain": "开环增益",
    "Gain Bandwidth": "增益带宽积 GBW",
    "Slew Rate": "转换速率 SR",
    "Offset Voltage": "输入失调电压",
    "Input Bias Current": "输入偏置电流",
    "Output Resistance": "输出电阻",
    CMRR: "共模抑制比 CMRR",
    PSRR: "电源抑制比 PSRR",
    "Positive Supply": "正电源电压",
    "Negative Supply": "负电源电压",
    "Output High": "输出高电平",
    "Output Low": "输出低电平",
    "Propagation Delay": "传播延迟",
    "Supply Voltage": "电源电压",
    "Output Voltage": "输出电压",
    "Dropout Voltage": "压差",
    "Quiescent Current": "静态电流",
    "Output Accuracy": "输出精度",
    "Min ESR": "稳定输出电容最小 ESR",
    "Max ESR": "稳定输出电容最大 ESR",
    "Vin Max": "最大输入电压",
    "Iout Max": "最大输出电流",
  };
  function tr(s) {
    return ZH[s] || s;
  }

  const LOG_ZH = {
    "reference only — not enforced in simulation": "仅供参考；仿真中不强制限制",
    "reference only — no thermal network in this model": "仅供参考；此模型不含热网络",
    "reference only — not modelled in this macromodel": "仅供参考；此宏模型未建模",
    "reference only — not modelled": "仅供参考；未建模",
    "reference only": "仅供参考",
    "not modelled": "未建模",
    "Power rating": "额定功率",
    "Max voltage rating": "最大额定电压",
    "Voltage rating": "额定电压",
    "Voltage coefficient": "电压系数",
    "Temp coefficient": "温度系数",
    Dielectric: "介质",
    "Max ripple current": "最大纹波电流",
    Wavelength: "波长",
    "Peak wavelength": "峰值波长",
    Responsivity: "光响应度",
    "Peak power": "峰值功率",
    "Body diode": "体二极管",
    "Bidirectional TVS subcircuit": "双向 TVS 子电路",
    "Level 3 subcircuit with explicit Cgs/Cgd/Cds and body diode":
      "Level 3 子电路，含独立 Cgs/Cgd/Cds 和体二极管",
    "Slew rate": "转换速率",
    "Latching current": "擎住电流",
    "Surge current": "浪涌电流",
    "Output accuracy": "输出精度",
    "AC voltage rating": "交流额定电压",
    "Energy rating": "额定吸收能量",
    Tolerance: "容差",
    "Trip/Curie temp": "动作 / 居里温度",
    "open-drain output": "开漏输出",
    "series slope resistance": "串联斜率电阻",
    parallel: "并联",
    "from SRF": "由自谐振频率推导",
    "user-supplied": "用户填写",
    "derived from": "推导自",
    target: "目标",
    "Check: model": "校验：模型",
    "total gate charge": "总栅极电荷",
    "Freewheeling diode": "续流二极管",
    "Fall Time": "下降时间",
    "per-junction": "每个结",
    "Co mismatch": "Co 不一致",
    "Co check from fp": "由 fp 校验 Co",
    "Co set from fp derivation": "由 fp 推导 Co",
    "clamping spec": "钳位规格",
    "Parallel branch fit at 100MHz": "100 MHz 并联支路拟合",
    "This is a .MODEL, not a .SUBCKT — use LTspice's built-in symbol for this device type (see ↓ .asc for which one).":
      "此输出为 .MODEL；请使用 LTspice 内置符号，具体符号见 .asc 说明。",
    "linear R element has no V-dependence": "线性电阻元件不随电压变化",
    "C is fixed vs. temp in this model": "此模型中电容量不随温度变化",
    "C is fixed vs. bias in this model": "此模型中电容量不随偏压变化",
    "thermal/lifetime rating, not an electrical element": "属于热 / 寿命额定值，不是电气元件",
    "thermal rating, not an electrical element": "属于热额定值，不是电气元件",
    "this is a linear inductor; saturation roll-off of L vs. current is not modelled":
      "此模型为线性电感，不模拟电流增加时的电感饱和下降",
    "no leakage current supplied, so no Rleak added":
      "未填写漏电流，因此未加入漏电电阻 Rleak",
    "optical output is not modelled": "未模拟光输出",
    "spectral response is not modelled": "未模拟光谱响应",
    "this model has no optical input; drive it with a current source shaped by your light waveform if you need that":
      "此模型不含光输入；如需模拟，可用符合光信号波形的电流源驱动",
    "KP derived from RDS(on) and Vgs only": "KP 仅由 RDS(on) 和 Vgs 推导",
    "this model uses fixed Cgs/Cgd, not a Qg-derived nonlinear gate charge curve":
      "此模型采用固定 Cgs/Cgd，未由 Qg 构建非线性栅极电荷曲线",
    "this simplified 2-transistor latch is not calibrated to reproduce exact blocking/holding thresholds; verify against manufacturer model if these matter for your simulation":
      "此简化双晶体管锁存模型未校准精确的断态 / 维持阈值；需要这些特性时，请对照制造商模型验证",
    "this is a single-pole behavioral model with no ripple-rejection network":
      "这是单极点行为模型，不含纹波抑制网络",
    "this single-pole model has no loop-gain/phase-margin network, so instability from ESR outside this window is not reproduced; verify with the manufacturer's model if loop stability matters":
      "此单极点模型不含环路增益 / 相位裕度网络，不模拟 ESR 超出范围引起的失稳；关注环路稳定性时请使用制造商模型验证",
    "Vout above is exact/nominal, not a distribution":
      "上述 Vout 为确定的标称值，不模拟统计分布",
    "this model uses the exact R25/B values, not a distribution":
      "此模型使用确定的 R25 / B 数值，不模拟统计分布",
  };
  Object.assign(LOG_ZH, {
    "capacitance shown is nominal;": "所示电容为标称值；",
    "parts derate with DC bias/temp per datasheet":
      "器件会随直流偏压 / 温度降额，详情见数据手册",
    "loss at rated V": "额定电压下的损失",
    Leakage: "漏电流",
    derived: "推导值",
    "fp-derived": "由 fp 推导",
    diff: "差异",
    match: "一致性",
    vs: "对比",
    reference: "参考",
    "Stable output-cap ESR window": "输出电容稳定 ESR 范围",
    "non-linearity coefficient": "非线性系数",
    datasheet: "数据手册",
    "Co set from fp derivation": "由 fp 推导并设置 Co",
    "fp not provided for cross-check": "未填写 fp，无法交叉校验",
    "Lfb shorts the parallel branch at DC, so model DC resistance = Rdcr exactly":
      "直流时 Lfb 短接并联支路，因此模型直流电阻恰好等于 Rdcr",
    "this antiparallel-zener approximation doesn't use a power-law I-V curve, so alpha isn't separately incorporated; the Vcl/Vnom/Icl-derived Rs below sets the clamping slope instead":
      "此反并联稳压管近似不使用幂律 I–V 曲线，未独立引入 α；钳位斜率由 Vcl / Vnom / Icl 推导的 Rs 确定",
    "real PPTC devices dip slightly below R25 before tripping; this single-family sigmoid anchors on R25 instead and doesn't reproduce that pre-trip dip":
      "真实 PPTC 器件在动作前电阻会略低于 R25；本模型的 S 形函数以 R25 为基准，未模拟动作前的电阻下降",
    "B-source slew clamp on Gm node": "Gm 节点上采用 B 源限制转换速率",
    "output clamps near the VCC pin's actual simulated voltage, not a fixed value":
      "输出钳位接近 VCC 引脚的实际仿真电压，而非固定数值",
    "output clamps near the VEE pin's actual simulated voltage, not a fixed value":
      "输出钳位接近 VEE 引脚的实际仿真电压，而非固定数值",
    "not separately enforced beyond the VCC clamp": "除 VCC 钳位外不单独限制",
    "not separately enforced beyond the VEE clamp": "除 VEE 钳位外不单独限制",
    "not separately enforced beyond the GND clamp": "除 GND 钳位外不单独限制",
    "open-drain output rides on whatever VCC/pull-up you wire externally, not a fixed value":
      "开漏输出取决于外接 VCC / 上拉电路，而非固定数值",
    "determined by your external pull-up, not enforced here":
      "由外部上拉决定，此处不强制限制",
    "Is derivation overflow — using 1e-14A": "Is 推导溢出，采用 1e-14 A",
    "Using default Is=1e-14A": "采用默认 Is = 1e-14 A",
    "Invalid RDS(on) or Vgs≤Vth — using KP=0.1": "RDS(on) 无效或 Vgs≤Vth，采用 KP = 0.1",
    "Is derived": "Is 推导值",
    "ESL derived": "ESL 推导值",
    "Cp derived": "Cp 推导值",
    "Co mismatch": "Co 不一致",
    "Co check from fp": "由 fp 校验 Co",
    "Vout above is exact/nominal, not a distribution": "Vout 为确定的标称值，不模拟统计分布",
    "Model will short Rfb1 to 0; output set by error amp. Consider a different Vref or a resistor-programmable architecture.":
      "模型会将 Rfb1 短接为 0，输出由误差放大器决定；请考虑更换 Vref 或使用电阻可编程结构。",
    "internal Vref": "内部基准 Vref",
    "triode-region fit — MOSFET carries Ic at Vds≈": "线性区拟合；MOSFET 在 Vds≈",
    "its share of Vce(sat)": "承担相应部分的 Vce(sat)",
  });
  function trLog(s) {
    for (const [a, b] of Object.entries(LOG_ZH).sort((a, b) => b[0].length - a[0].length))
      s = s.split(a).join(b);
    return s;
  }

  const COMPONENTS = {
    Passives: [
      "Resistor",
      "Capacitor (Ceramic)",
      "Capacitor (Electrolytic)",
      "Capacitor (Film)",
      "Inductor",
      "Ferrite Bead",
      "Crystal (XTAL)",
    ],
    Protection: ["Varistor (MOV)", "Thermistor (NTC)", "Thermistor (PTC)"],
    Diodes: [
      "Diode (Signal)",
      "Diode (Schottky)",
      "Diode (Zener)",
      "TVS Diode",
      "Rectifier Diode",
      "LED",
      "Photodiode",
    ],
    Transistors: [
      "BJT (NPN)",
      "BJT (PNP)",
      "MOSFET (N-Channel)",
      "MOSFET (P-Channel)",
      "IGBT",
      "SCR / Thyristor",
      "TRIAC",
      "GaN FET",
      "SiC MOSFET",
    ],
    ICs: ["Op-Amp", "Comparator", "LDO Regulator"],
  };

  const PARAMS = {
    Resistor: {
      Electrical: [
        ["resistance","电阻值","Ω",true,"电阻值；请按器件数据手册填写，单位见标签。 示例：10k, 4.7Meg, 100m。"],
        ["tc1","一阶温度系数 TC1","ppm/°C",false,"一阶温度系数 TC1；请按器件数据手册填写，单位见标签。"],
        ["tc2","二阶温度系数 TC2","ppm/°C²",false,"二阶温度系数 TC2；请按器件数据手册填写，单位见标签。"],
        ["vc","电压系数","ppm/V",false,"电压系数；请按器件数据手册填写，单位见标签。"],
      ],
      Parasitics: [
        ["ls","串联电感","H",false,"串联电感；请按器件数据手册填写，单位见标签。 示例：2n, 10n。"],
        ["cp","并联电容","F",false,"并联电容；请按器件数据手册填写，单位见标签。 示例：0.5p, 1p。"],
      ],
      Ratings: [
        ["pwr","额定功率","W",false,"额定功率；请按器件数据手册填写，单位见标签。"],
        ["vmax","最大工作电压","V",false,"最大工作电压；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Capacitor (Ceramic)": {
      Electrical: [
        ["cap","电容值","F",true,"电容值；请按器件数据手册填写，单位见标签。 示例：100n, 10u, 1p。"],
        ["dielectric","介质类型","",false,"介质类型；请按器件数据手册填写，单位见标签。",["X7R","X5R","C0G","Y5V","NP0"]],
        ["tcc","温度系数","ppm/°C",false,"温度系数；请按器件数据手册填写，单位见标签。"],
        ["vcoeff","电压系数","%",false,"额定电压下的电容量下降百分比。"],
      ],
      Parasitics: [
        ["esr","等效串联电阻 ESR","Ω",false,"等效串联电阻 ESR；请按器件数据手册填写，单位见标签。 示例：10m, 0.1。"],
        ["esl","等效串联电感 ESL","H",false,"等效串联电感 ESL；请按器件数据手册填写，单位见标签。 示例：1n, 0.5n。"],
        ["srf","自谐振频率 SRF","Hz",false,"自谐振频率 SRF；请按器件数据手册填写，单位见标签。 示例：10Meg, 500Meg。"],
      ],
      Ratings: [
        ["vrated","额定电压","V",false,"额定电压；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Capacitor (Electrolytic)": {
      Electrical: [
        ["cap","电容值","F",true,"电容值；请按器件数据手册填写，单位见标签。 示例：100u, 1m, 4700u。"],
        ["esr","100 kHz 等效串联电阻","Ω",true,"100 kHz 等效串联电阻；请按器件数据手册填写，单位见标签。 示例：50m, 200m。"],
      ],
      Parasitics: [
        ["esl","等效串联电感 ESL","H",false,"等效串联电感 ESL；请按器件数据手册填写，单位见标签。 示例：5n, 20n。"],
        ["leakage","漏电流","A",false,"漏电流；请按器件数据手册填写，单位见标签。 示例：5u, 10u。"],
      ],
      Ratings: [
        ["vrated","额定电压","V",true,"额定电压；请按器件数据手册填写，单位见标签。"],
        ["ripple","纹波电流","A",false,"纹波电流；请按器件数据手册填写，单位见标签。 示例：500m, 2。"],
      ],
    },
    "Capacitor (Film)": {
      Electrical: [
        ["cap","电容值","F",true,"电容值；请按器件数据手册填写，单位见标签。 示例：100n, 1u。"],
        ["tcc","温度系数","ppm/°C",false,"温度系数；请按器件数据手册填写，单位见标签。"],
      ],
      Parasitics: [
        ["esr","等效串联电阻 ESR","Ω",false,"等效串联电阻 ESR；请按器件数据手册填写，单位见标签。"],
        ["esl","等效串联电感 ESL","H",false,"等效串联电感 ESL；请按器件数据手册填写，单位见标签。"],
        ["srf","自谐振频率 SRF","Hz",false,"自谐振频率 SRF；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["vrated","额定电压","V",false,"额定电压；请按器件数据手册填写，单位见标签。"],
      ],
    },
    Inductor: {
      Electrical: [
        ["l","电感值","H",true,"电感值；请按器件数据手册填写，单位见标签。 示例：10u, 100n, 1m。"],
        ["dcr","直流电阻 DCR","Ω",true,"直流电阻 DCR；请按器件数据手册填写，单位见标签。 示例：50m, 0.1, 1。"],
        ["q","品质因数 Q","",false,"品质因数 Q；请按器件数据手册填写，单位见标签。"],
        ["q_freq","Q 测试频率","Hz",false,"测量品质因数 Q 时的测试频率。 示例：1Meg, 100k。"],
      ],
      Parasitics: [
        ["srf","自谐振频率 SRF","Hz",false,"自谐振频率 SRF；请按器件数据手册填写，单位见标签。 示例：50Meg, 200Meg。"],
      ],
      Ratings: [
        ["isat","饱和电流","A",false,"电感量下降 30% 时的电流。"],
        ["irms","有效值电流","A",false,"有效值电流；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Ferrite Bead": {
      Electrical: [
        ["z100","100 MHz 阻抗","Ω",true,"100 MHz 阻抗；请按器件数据手册填写，单位见标签。 示例：600, 1000。"],
        ["dcr","直流电阻 DCR","Ω",true,"直流电阻 DCR；请按器件数据手册填写，单位见标签。 示例：200m, 0.3。"],
        ["r100","100 MHz 电阻分量","Ω",false,"100 MHz 电阻分量；请按器件数据手册填写，单位见标签。"],
        ["x100","100 MHz 电抗分量","Ω",false,"100 MHz 电抗分量；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["imax","最大电流","A",false,"最大电流；请按器件数据手册填写，单位见标签。"],
        ["vrated","额定电压","V",false,"额定电压；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Crystal (XTAL)": {
      Electrical: [
        ["fs","串联谐振频率","Hz",true,"串联谐振频率；请按器件数据手册填写，单位见标签。 示例：8Meg, 32.768k。"],
        ["fp","并联谐振频率","Hz",false,"并联谐振频率；请按器件数据手册填写，单位见标签。"],
        ["rs","动态电阻","Ω",true,"动态电阻；请按器件数据手册填写，单位见标签。 示例：7, 50。"],
        ["q","品质因数 Q","",true,"品质因数 Q；请按器件数据手册填写，单位见标签。"],
        ["co","并联电容","F",true,"并联电容；请按器件数据手册填写，单位见标签。 示例：3p, 5p。"],
      ],
    },
    "Varistor (MOV)": {
      Electrical: [
        ["vnom","标称电压","V",true,"标称电压；请按器件数据手册填写，单位见标签。"],
        ["vcl","钳位电压","V",true,"钳位电压；请按器件数据手册填写，单位见标签。"],
        ["icl","浪涌电流","A",true,"浪涌电流；请按器件数据手册填写，单位见标签。"],
        ["alpha","非线性系数 α","",false,"非线性系数 α；请按器件数据手册填写，单位见标签。"],
        ["c","电容值","F",false,"电容值；请按器件数据手册填写，单位见标签。 示例：100p, 1n。"],
      ],
      Ratings: [
        ["vac","交流额定电压","V",false,"交流额定电压；请按器件数据手册填写，单位见标签。"],
        ["energy","额定吸收能量","J",false,"额定吸收能量；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Thermistor (NTC)": {
      Electrical: [
        ["r25","25°C 电阻值","Ω",true,"25°C 电阻值；请按器件数据手册填写，单位见标签。 示例：10k, 100k。"],
        ["b","B 常数","K",true,"热敏电阻的 Beta 常数，常见值为 3000–5000 K。"],
        ["tol","容差","%",false,"容差；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Thermistor (PTC)": {
      Electrical: [
        ["r25","25°C 电阻值","Ω",true,"25°C 电阻值；请按器件数据手册填写，单位见标签。"],
        ["rmin","最小电阻","Ω",false,"最小电阻；请按器件数据手册填写，单位见标签。"],
        ["tc","居里温度","°C",false,"电阻快速上升时的温度。"],
      ],
    },
    "Diode (Signal)": {
      Electrical: [
        ["is","饱和电流","A",false,"二极管或 BJT 饱和电流；信号二极管可由下方 Vf / If 推导。 示例：2.5n。"],
        ["n","理想因子 N","",false,"二极管理想因子：PN 管常见 1–2，肖特基管常见 1–1.2，LED 常见 1.8–2。"],
        ["rs","串联电阻","Ω",false,"串联电阻；请按器件数据手册填写，单位见标签。"],
        ["vf","正向压降 Vf","V",false,"正向压降 Vf；请按器件数据手册填写，单位见标签。"],
        ["if_test","测试电流","A",false,"测试电流；请按器件数据手册填写，单位见标签。 示例：10m, 100m。"],
      ],
      Parasitics: [
        ["cjo","结电容","F",false,"结电容；请按器件数据手册填写，单位见标签。 示例：4p, 10p。"],
        ["vj","结势垒电压","V",false,"结势垒电压；请按器件数据手册填写，单位见标签。"],
        ["tt","渡越时间 TT","s",false,"渡越时间 TT；请按器件数据手册填写，单位见标签。 示例：5n。"],
      ],
      Ratings: [
        ["bv","击穿电压","V",false,"击穿电压；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Diode (Schottky)": {
      Electrical: [
        ["is","饱和电流","A",false,"二极管或 BJT 饱和电流；信号二极管可由下方 Vf / If 推导。 示例：10u, 1n。"],
        ["n","理想因子 N","",false,"二极管理想因子：PN 管常见 1–2，肖特基管常见 1–1.2，LED 常见 1.8–2。"],
        ["rs","串联电阻","Ω",false,"串联电阻；请按器件数据手册填写，单位见标签。"],
        ["vf","正向压降 Vf","V",false,"正向压降 Vf；请按器件数据手册填写，单位见标签。"],
        ["if_test","测试电流","A",false,"测试电流；请按器件数据手册填写，单位见标签。"],
      ],
      Parasitics: [
        ["cjo","结电容","F",false,"结电容；请按器件数据手册填写，单位见标签。 示例：50p, 200p。"],
        ["vj","结势垒电压","V",false,"结势垒电压；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["bv","击穿电压","V",false,"击穿电压；请按器件数据手册填写，单位见标签。"],
        ["vrrm","重复峰值反向电压","V",false,"重复峰值反向电压；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Diode (Zener)": {
      Electrical: [
        ["bv","稳压电压","V",true,"稳压电压；请按器件数据手册填写，单位见标签。 示例：5.1, 12, 3.3。"],
        ["ibv","测试电流","A",true,"测试电流；请按器件数据手册填写，单位见标签。 示例：5m, 20m。"],
        ["rs","动态电阻","Ω",false,"动态电阻；请按器件数据手册填写，单位见标签。"],
        ["is","饱和电流","A",false,"二极管或 BJT 饱和电流；信号二极管可由下方 Vf / If 推导。"],
      ],
      Parasitics: [
        ["cjo","结电容","F",false,"结电容；请按器件数据手册填写，单位见标签。 示例：100p。"],
        ["vj","结势垒电压","V",false,"结势垒电压；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["pwr","额定功率","W",false,"额定功率；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "TVS Diode": {
      Electrical: [
        ["bv","击穿电压","V",true,"击穿电压；请按器件数据手册填写，单位见标签。"],
        ["vclamp","钳位电压","V",true,"钳位电压；请按器件数据手册填写，单位见标签。"],
        ["iclamp","峰值电流","A",true,"峰值电流；请按器件数据手册填写，单位见标签。 示例：10, 100。"],
        ["bidirectional","双向配置","",false,"双向配置；请按器件数据手册填写，单位见标签。",["No","Yes"]],
        ["c","电容值","F",false,"电容值；请按器件数据手册填写，单位见标签。 示例：50p, 300p。"],
      ],
      Ratings: [
        ["ppk","峰值功率","W",false,"峰值功率；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "Rectifier Diode": {
      Electrical: [
        ["is","饱和电流","A",false,"二极管或 BJT 饱和电流；信号二极管可由下方 Vf / If 推导。"],
        ["n","理想因子 N","",false,"二极管理想因子：PN 管常见 1–2，肖特基管常见 1–1.2，LED 常见 1.8–2。"],
        ["rs","串联电阻","Ω",false,"串联电阻；请按器件数据手册填写，单位见标签。"],
        ["vf","正向压降 Vf","V",false,"正向压降 Vf；请按器件数据手册填写，单位见标签。"],
        ["if_test","测试电流","A",false,"测试电流；请按器件数据手册填写，单位见标签。"],
      ],
      Parasitics: [
        ["cjo","结电容","F",false,"结电容；请按器件数据手册填写，单位见标签。 示例：50p, 200p。"],
        ["tt","渡越时间 TT","s",false,"渡越时间 TT；请按器件数据手册填写，单位见标签。 示例：10u, 100n。"],
      ],
      Ratings: [
        ["bv","反向电压","V",false,"反向电压；请按器件数据手册填写，单位见标签。"],
        ["if_max","最大正向电流","A",false,"最大正向电流；请按器件数据手册填写，单位见标签。"],
      ],
    },
    LED: {
      Electrical: [
        ["vf","正向压降 Vf","V",true,"正向压降 Vf；请按器件数据手册填写，单位见标签。 示例：2.0, 3.2。"],
        ["if_test","测试电流","A",true,"测试电流；请按器件数据手册填写，单位见标签。 示例：20m, 10m。"],
        ["n","理想因子 N","",false,"二极管理想因子：PN 管常见 1–2，肖特基管常见 1–1.2，LED 常见 1.8–2。"],
        ["rs","串联电阻","Ω",false,"串联电阻；请按器件数据手册填写，单位见标签。"],
      ],
      Parasitics: [
        ["cjo","结电容","F",false,"结电容；请按器件数据手册填写，单位见标签。 示例：20p, 100p。"],
      ],
      Ratings: [
        ["if_max","最大正向电流","A",false,"最大正向电流；请按器件数据手册填写，单位见标签。 示例：20m, 1。"],
        ["wavelength","发光波长","nm",false,"峰值发光波长，仅供参考。 此参数仅供参考。"],
      ],
    },
    Photodiode: {
      Electrical: [
        ["is","暗电流","A",false,"无光照时的反向漏电流。 示例：1n, 10n。"],
        ["n","理想因子 N","",false,"二极管理想因子：PN 管常见 1–2，肖特基管常见 1–1.2，LED 常见 1.8–2。"],
        ["rs","串联电阻","Ω",false,"串联电阻；请按器件数据手册填写，单位见标签。"],
        ["responsivity","光响应度","A/W",false,"峰值波长处的光响应度；本模型不含光输入。 示例：0.5, 0.8。"],
      ],
      Parasitics: [
        ["cjo","结电容","F",false,"结电容；请按器件数据手册填写，单位见标签。 示例：5p, 50p。"],
        ["vj","结势垒电压","V",false,"结势垒电压；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["bv","反向电压","V",false,"反向电压；请按器件数据手册填写，单位见标签。"],
        ["peak_wavelength","峰值响应波长","nm",false,"灵敏度峰值对应的波长，仅供参考。"],
      ],
    },
    "BJT (NPN)": {
      Electrical: [
        ["bf","直流电流增益 hFE","",true,"直流电流增益 hFE；请按器件数据手册填写，单位见标签。 示例：100, 300, 500。"],
        ["is","饱和电流","A",false,"二极管或 BJT 饱和电流；信号二极管可由下方 Vf / If 推导。 示例：1.81e-14。"],
        ["vaf","厄利电压 VAF","V",false,"厄利电压 VAF；请按器件数据手册填写，单位见标签。 示例：74, 100。"],
        ["ikf","拐点电流 IKF","A",false,"拐点电流 IKF；请按器件数据手册填写，单位见标签。 示例：200m, 1。"],
        ["nf","正向发射系数 NF","",false,"正向发射系数 NF；请按器件数据手册填写，单位见标签。"],
      ],
      Parasitics: [
        ["cje","基极–发射极电容 Cje","F",false,"基极–发射极电容 Cje；请按器件数据手册填写，单位见标签。 示例：22p。"],
        ["cjc","基极–集电极电容 Cjc","F",false,"基极–集电极电容 Cjc；请按器件数据手册填写，单位见标签。 示例：8p。"],
        ["tf","正向渡越时间 TF","s",false,"正向渡越时间决定 fT；IGBT 中表示电流下降时间。 示例：350p, 1n。"],
        ["rc","集电极电阻 Rc","Ω",false,"集电极电阻 Rc；请按器件数据手册填写，单位见标签。"],
        ["re","发射极电阻 Re","Ω",false,"发射极电阻 Re；请按器件数据手册填写，单位见标签。"],
        ["rb","基极电阻 Rb","Ω",false,"基极电阻 Rb；请按器件数据手册填写，单位见标签。"],
      ],
      Thermal: [
        ["rth_jc","结到壳热阻","°C/W",false,"结到外壳的热阻，仅供参考；原模型没有热网络。"],
      ],
      Ratings: [
        ["vceo","集电极–发射极击穿电压","V",false,"集电极–发射极击穿电压；请按器件数据手册填写，单位见标签。"],
        ["ic_max","最大集电极电流","A",false,"最大集电极电流；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "BJT (PNP)": {
      Electrical: [
        ["bf","直流电流增益 hFE","",true,"直流电流增益 hFE；请按器件数据手册填写，单位见标签。"],
        ["is","饱和电流","A",false,"二极管或 BJT 饱和电流；信号二极管可由下方 Vf / If 推导。 示例：1e-14。"],
        ["vaf","厄利电压 VAF","V",false,"厄利电压 VAF；请按器件数据手册填写，单位见标签。"],
        ["ikf","拐点电流 IKF","A",false,"拐点电流 IKF；请按器件数据手册填写，单位见标签。"],
        ["nf","正向发射系数 NF","",false,"正向发射系数 NF；请按器件数据手册填写，单位见标签。"],
      ],
      Parasitics: [
        ["cje","基极–发射极电容 Cje","F",false,"基极–发射极电容 Cje；请按器件数据手册填写，单位见标签。"],
        ["cjc","基极–集电极电容 Cjc","F",false,"基极–集电极电容 Cjc；请按器件数据手册填写，单位见标签。"],
        ["tf","正向渡越时间 TF","s",false,"正向渡越时间决定 fT；IGBT 中表示电流下降时间。"],
        ["rc","集电极电阻 Rc","Ω",false,"集电极电阻 Rc；请按器件数据手册填写，单位见标签。"],
        ["re","发射极电阻 Re","Ω",false,"发射极电阻 Re；请按器件数据手册填写，单位见标签。"],
        ["rb","基极电阻 Rb","Ω",false,"基极电阻 Rb；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["vceo","集电极–发射极击穿电压","V",false,"集电极–发射极击穿电压；请按器件数据手册填写，单位见标签。"],
        ["ic_max","最大集电极电流","A",false,"最大集电极电流；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "MOSFET (N-Channel)": {
      Electrical: [
        ["vth","阈值电压","V",true,"阈值电压；请按器件数据手册填写，单位见标签。 示例：2.0, 4.5。"],
        ["rdson","导通电阻 RDS(on)","Ω",true,"导通电阻 RDS(on)；请按器件数据手册填写，单位见标签。 示例：44m, 8m, 0.1。"],
        ["vgs_rdson","导通电阻测试栅压 Vgs","V",true,"导通电阻测试栅压 Vgs；请按器件数据手册填写，单位见标签。 示例：10。"],
        ["id_rdson","导通电阻测试漏极电流 Id","A",false,"RDS(on) 测试点的漏极电流，仅供参考或 KP 一致性检查。"],
        ["lambda","沟道长度调制系数 λ","1/V",false,"沟道长度调制系数 λ；请按器件数据手册填写，单位见标签。"],
      ],
      Capacitances: [
        ["ciss","输入电容 Ciss","F",true,"输入电容 Ciss；请按器件数据手册填写，单位见标签。 示例：1700p, 5000p。"],
        ["coss","输出电容 Coss","F",true,"输出电容 Coss；请按器件数据手册填写，单位见标签。 示例：300p, 800p。"],
        ["crss","反向传输电容 Crss","F",true,"反向传输电容 Crss；请按器件数据手册填写，单位见标签。 示例：130p。"],
        ["qg","总栅极电荷 Qg","C",false,"总栅极电荷 Qg；请按器件数据手册填写，单位见标签。 示例：30n, 100n。"],
      ],
      "Body Diode": [
        ["vf","体二极管正向压降","V",false,"体二极管正向压降；请按器件数据手册填写，单位见标签。 示例：0.8, 1.2。"],
        ["trr","反向恢复时间 trr","s",false,"反向恢复时间 trr；请按器件数据手册填写，单位见标签。 示例：100n, 250n。"],
      ],
      Thermal: [
        ["rth_jc","结到壳热阻","°C/W",false,"结到外壳的热阻，仅供参考；原模型没有热网络。"],
        ["rth_cs","壳到散热器热阻","°C/W",false,"外壳到散热器的热阻，仅供参考；原模型没有热网络。"],
      ],
      Ratings: [
        ["vds_max","最大漏源电压","V",false,"最大漏源电压；请按器件数据手册填写，单位见标签。"],
        ["id_max","最大漏极电流","A",false,"最大漏极电流；请按器件数据手册填写，单位见标签。"],
        ["pd_max","最大耗散功率","W",false,"最大耗散功率；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "MOSFET (P-Channel)": {
      Electrical: [
        ["vth","阈值电压","V",true,"阈值电压；请按器件数据手册填写，单位见标签。 P 沟道器件请输入正的绝对值。 示例：2.5。"],
        ["rdson","导通电阻 RDS(on)","Ω",true,"导通电阻 RDS(on)；请按器件数据手册填写，单位见标签。 示例：60m, 120m。"],
        ["vgs_rdson","导通电阻测试栅压 Vgs","V",true,"导通电阻测试栅压 Vgs；请按器件数据手册填写，单位见标签。 P 沟道器件请输入正的绝对值。 示例：10。"],
        ["id_rdson","导通电阻测试漏极电流 Id","A",false,"RDS(on) 测试点的漏极电流，仅供参考或 KP 一致性检查。 P 沟道器件请输入正的绝对值。"],
        ["lambda","沟道长度调制系数 λ","1/V",false,"沟道长度调制系数 λ；请按器件数据手册填写，单位见标签。"],
      ],
      Capacitances: [
        ["ciss","输入电容 Ciss","F",true,"输入电容 Ciss；请按器件数据手册填写，单位见标签。"],
        ["coss","输出电容 Coss","F",true,"输出电容 Coss；请按器件数据手册填写，单位见标签。"],
        ["crss","反向传输电容 Crss","F",true,"反向传输电容 Crss；请按器件数据手册填写，单位见标签。"],
        ["qg","总栅极电荷 Qg","C",false,"总栅极电荷 Qg；请按器件数据手册填写，单位见标签。 示例：30n, 100n。"],
      ],
      "Body Diode": [
        ["vf","体二极管正向压降","V",false,"体二极管正向压降；请按器件数据手册填写，单位见标签。"],
        ["trr","反向恢复时间 trr","s",false,"反向恢复时间 trr；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["vds_max","最大漏源电压","V",false,"最大漏源电压；请按器件数据手册填写，单位见标签。 P 沟道器件请输入正的绝对值。"],
        ["id_max","最大漏极电流","A",false,"最大漏极电流；请按器件数据手册填写，单位见标签。 P 沟道器件请输入正的绝对值。"],
        ["pd_max","最大耗散功率","W",false,"最大耗散功率；请按器件数据手册填写，单位见标签。"],
      ],
    },
    IGBT: {
      Electrical: [
        ["vth","阈值电压","V",true,"阈值电压；请按器件数据手册填写，单位见标签。 示例：5.5, 6.0。"],
        ["vce_sat","集电极–发射极饱和压降","V",true,"集电极–发射极饱和压降；请按器件数据手册填写，单位见标签。"],
        ["ic_vce","饱和压降测试电流 Ic","A",true,"饱和压降测试电流 Ic；请按器件数据手册填写，单位见标签。"],
        ["vge","饱和压降测试栅压 Vge","V",true,"饱和压降测试栅压 Vge；请按器件数据手册填写，单位见标签。"],
        ["tf","电流下降时间","s",false,"正向渡越时间决定 fT；IGBT 中表示电流下降时间。 示例：100n, 500n。"],
      ],
      Capacitances: [
        ["cies","输入电容 Cies","F",false,"输入电容 Cies；请按器件数据手册填写，单位见标签。 示例：1600p。"],
        ["coes","输出电容 Coes","F",false,"输出电容 Coes；请按器件数据手册填写，单位见标签。"],
        ["cres","反向传输电容 Cres","F",false,"反向传输电容 Cres；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["vce_max","最大集电极–发射极电压","V",false,"最大集电极–发射极电压；请按器件数据手册填写，单位见标签。"],
        ["ic_max","最大集电极电流","A",false,"最大集电极电流；请按器件数据手册填写，单位见标签。"],
        ["pd_max","最大耗散功率","W",false,"最大耗散功率；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "SCR / Thyristor": {
      Electrical: [
        ["vt","阈值电压","V",true,"阈值电压；请按器件数据手册填写，单位见标签。 示例：1.0。"],
        ["rs","通态电阻","Ω",true,"通态电阻；请按器件数据手册填写，单位见标签。 示例：20m。"],
        ["vdrm","断态电压","V",true,"断态电压；请按器件数据手册填写，单位见标签。"],
        ["ih","维持电流","A",false,"维持电流；请按器件数据手册填写，单位见标签。 示例：5m, 50m。"],
        ["il","擎住电流","A",false,"擎住电流；请按器件数据手册填写，单位见标签。 示例：10m, 100m。"],
      ],
      Ratings: [
        ["it_avg","平均通态电流","A",false,"平均通态电流；请按器件数据手册填写，单位见标签。"],
        ["itsm","浪涌电流","A",false,"浪涌电流；请按器件数据手册填写，单位见标签。"],
      ],
    },
    TRIAC: {
      Electrical: [
        ["vt","阈值电压","V",true,"阈值电压；请按器件数据手册填写，单位见标签。"],
        ["rs","通态电阻","Ω",true,"通态电阻；请按器件数据手册填写，单位见标签。"],
        ["vdrm","断态电压","V",true,"断态电压；请按器件数据手册填写，单位见标签。"],
        ["ih","维持电流","A",false,"维持电流；请按器件数据手册填写，单位见标签。"],
        ["il","擎住电流","A",false,"擎住电流；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["it_rms","有效值电流","A",false,"有效值电流；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "GaN FET": {
      Electrical: [
        ["vth","阈值电压","V",true,"阈值电压；请按器件数据手册填写，单位见标签。"],
        ["rdson","导通电阻 RDS(on)","Ω",true,"导通电阻 RDS(on)；请按器件数据手册填写，单位见标签。 示例：7m, 15m, 50m。"],
        ["vgs_rdson","导通电阻测试栅压 Vgs","V",true,"导通电阻测试栅压 Vgs；请按器件数据手册填写，单位见标签。"],
        ["id_rdson","导通电阻测试漏极电流 Id","A",false,"RDS(on) 测试点的漏极电流，仅供参考或 KP 一致性检查。"],
        ["lambda","沟道长度调制系数 λ","1/V",false,"沟道长度调制系数 λ；请按器件数据手册填写，单位见标签。"],
      ],
      Capacitances: [
        ["ciss","输入电容 Ciss","F",false,"输入电容 Ciss；请按器件数据手册填写，单位见标签。"],
        ["coss","输出电容 Coss","F",false,"输出电容 Coss；请按器件数据手册填写，单位见标签。"],
        ["crss","反向传输电容 Crss","F",false,"反向传输电容 Crss；请按器件数据手册填写，单位见标签。"],
      ],
      Ratings: [
        ["vds_max","最大漏源电压","V",false,"最大漏源电压；请按器件数据手册填写，单位见标签。"],
        ["id_max","最大漏极电流","A",false,"最大漏极电流；请按器件数据手册填写，单位见标签。"],
      ],
    },
    "SiC MOSFET": {
      Electrical: [
        ["vth","阈值电压","V",true,"阈值电压；请按器件数据手册填写，单位见标签。"],
        ["rdson","导通电阻 RDS(on)","Ω",true,"导通电阻 RDS(on)；请按器件数据手册填写，单位见标签。 示例：80m, 160m。"],
        ["vgs_rdson","导通电阻测试栅压 Vgs","V",true,"导通电阻测试栅压 Vgs；请按器件数据手册填写，单位见标签。 示例：20。"],
        ["id_rdson","导通电阻测试漏极电流 Id","A",false,"RDS(on) 测试点的漏极电流，仅供参考或 KP 一致性检查。"],
        ["lambda","沟道长度调制系数 λ","1/V",false,"沟道长度调制系数 λ；请按器件数据手册填写，单位见标签。"],
      ],
      Capacitances: [
        ["ciss","输入电容 Ciss","F",false,"输入电容 Ciss；请按器件数据手册填写，单位见标签。"],
        ["coss","输出电容 Coss","F",false,"输出电容 Coss；请按器件数据手册填写，单位见标签。"],
        ["crss","反向传输电容 Crss","F",false,"反向传输电容 Crss；请按器件数据手册填写，单位见标签。"],
      ],
      "Body Diode": [
        ["vf","体二极管正向压降","V",false,"体二极管正向压降；请按器件数据手册填写，单位见标签。"],
        ["trr","反向恢复时间 trr","s",false,"反向恢复时间 trr；请按器件数据手册填写，单位见标签。 示例：20n。"],
      ],
      Ratings: [
        ["vds_max","最大漏源电压","V",false,"最大漏源电压；请按器件数据手册填写，单位见标签。 示例：650, 1200。"],
        ["id_max","最大漏极电流","A",false,"最大漏极电流；请按器件数据手册填写，单位见标签。"],
        ["tj_max","最高结温","°C",false,"最高结温；请按器件数据手册填写，单位见标签。 示例：150, 175。"],
      ],
    },
    "Op-Amp": {
      Electrical: [
        ["avol","开环增益","dB",true,"开环增益；请按器件数据手册填写，单位见标签。 示例：100, 120。"],
        ["gbw","增益带宽积 GBW","Hz",true,"增益带宽积 GBW；请按器件数据手册填写，单位见标签。 示例：1Meg, 10Meg。"],
        ["sr","转换速率 SR","V/µs",true,"转换速率 SR；请按器件数据手册填写，单位见标签。 示例：0.6, 13, 100。"],
        ["vos","输入失调电压","V",false,"输入失调电压；请按器件数据手册填写，单位见标签。 示例：2m, 1m, 50u。"],
        ["ib","输入偏置电流","A",false,"输入偏置电流；请按器件数据手册填写，单位见标签。 示例：45n, 1p。"],
        ["rout","输出电阻","Ω",false,"输出电阻；请按器件数据手册填写，单位见标签。 示例：40, 75。"],
        ["cmrr","共模抑制比 CMRR","dB",false,"共模抑制比 CMRR；请按器件数据手册填写，单位见标签。 示例：80, 100。"],
        ["psrr","电源抑制比 PSRR","dB",false,"电源抑制比 PSRR；请按器件数据手册填写，单位见标签。 示例：80, 100。"],
      ],
      Supply: [
        ["vcc","正电源电压","V",false,"正电源电压；请按器件数据手册填写，单位见标签。 示例：15, 5。"],
        ["vee","负电源电压","V",false,"负电源电压；请按器件数据手册填写，单位见标签。 示例：-15, 0。"],
        ["voh","输出高电平","V",false,"输出高电平；请按器件数据手册填写，单位见标签。 示例：14, 4.9。"],
        ["vol","输出低电平","V",false,"输出低电平；请按器件数据手册填写，单位见标签。 示例：-14, 0.1。"],
      ],
    },
    Comparator: {
      Electrical: [
        ["avol","开环增益","dB",true,"开环增益；请按器件数据手册填写，单位见标签。"],
        ["tpd","传播延迟","s",false,"传播延迟；请按器件数据手册填写，单位见标签。 示例：7n, 100n。"],
        ["vos","输入失调电压","V",false,"输入失调电压；请按器件数据手册填写，单位见标签。"],
        ["ib","输入偏置电流","A",false,"输入偏置电流；请按器件数据手册填写，单位见标签。"],
        ["rout","输出电阻","Ω",false,"输出电阻；请按器件数据手册填写，单位见标签。"],
      ],
      Supply: [
        ["vcc","电源电压","V",false,"电源电压；请按器件数据手册填写，单位见标签。 示例：5, 12。"],
        ["voh","输出高电平","V",false,"输出高电平；请按器件数据手册填写，单位见标签。"],
        ["vol","输出低电平","V",false,"输出低电平；请按器件数据手册填写，单位见标签。 示例：0.3。"],
      ],
    },
    "LDO Regulator": {
      Electrical: [
        ["vout","输出电压","V",true,"输出电压；请按器件数据手册填写，单位见标签。 示例：3.3, 5.0。"],
        ["vdo","压差","V",true,"压差；请按器件数据手册填写，单位见标签。 示例：300m, 100m。"],
        ["iq","静态电流","A",false,"静态电流；请按器件数据手册填写，单位见标签。 示例：50u, 1m。"],
        ["psrr","电源抑制比 PSRR","dB",false,"电源抑制比 PSRR；请按器件数据手册填写，单位见标签。 示例：60, 75。"],
        ["vout_acc","输出精度","%",false,"输出精度；请按器件数据手册填写，单位见标签。 示例：1, 2。"],
      ],
      Parasitics: [
        ["esr_min","稳定输出电容最小 ESR","Ω",false,"稳定输出电容最小 ESR；请按器件数据手册填写，单位见标签。 示例：10m。"],
        ["esr_max","稳定输出电容最大 ESR","Ω",false,"稳定输出电容最大 ESR；请按器件数据手册填写，单位见标签。 示例：1。"],
      ],
      Ratings: [
        ["vin_max","最大输入电压","V",false,"最大输入电压；请按器件数据手册填写，单位见标签。"],
        ["iout_max","最大输出电流","A",false,"最大输出电流；请按器件数据手册填写，单位见标签。 示例：300m, 1, 3。"],
      ],
    },
  };


  // ═══════════════════════════════════════════════════════════════
  // DERIVATION ENGINE
  // ═══════════════════════════════════════════════════════════════
  const Units = (() => {
    const displayScales = Object.freeze([
      [1e12, "T"],
      [1e9, "G"],
      [1e6, "Meg"],
      [1e3, "k"],
      [1, ""],
      [1e-3, "m"],
      [1e-6, "u"],
      [1e-9, "n"],
      [1e-12, "p"],
      [1e-15, "f"],
    ]);
    // LTspice 单位后缀（大小写不敏感）：T/G/Meg/K=千、M/m=毫、u/µ=微、n=纳、p=皮、f/F=飞法、mil=25.4µ
    // 与旧实现（M=兆、F=法拉）不同，现按 LTspice 语义解析，并对易误读的大写 M/F 给出提示。
    const scaleMap = Object.freeze({
      meg: 1e6,
      mil: 25.4e-6,
      t: 1e12,
      g: 1e9,
      k: 1e3,
      m: 1e-3,
      u: 1e-6,
      n: 1e-9,
      p: 1e-12,
      f: 1e-15,
      r: 1,
    });
    // RKM 记法：3k4 = 3.4k、4R7 = 4.7、R5 = 0.5、1M5 = 1.5m、1Meg5 = 1.5Meg
    const RKM_RE = /^([+-]?)(\d*)(meg|mil|[rkgmtunpf])(\d*)$/i;
    // 普通写法：可带 LTspice 后缀与尾部单位词（10uF、10kΩ、100F[=100fF]）
    const PLAIN_RE = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(meg|mil|[tgkmnpf])?(amp|amps|v|h|hz|f|ohm|ohms|Ω|s|a|w)?$/i;
    const PLAIN_RE_U = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(meg|mil|[tgkmuµnpf])?(amp|amps|v|h|hz|f|ohm|ohms|Ω|s|a|w)?$/i;
    function interpret(raw) {
      if (raw === undefined || raw === null) return { value: 0, note: "" };
      const text = raw.toString().trim().replace(/\s/g, "").replace(/[µμ]/g, "u");
      if (!text) return { value: 0, note: "" };
      let value = NaN;
      let suffix = "";
      const rkm = text.match(RKM_RE);
      if (rkm && (rkm[2] !== "" || rkm[4] !== "")) {
        const [, sign, intPart, suffixRaw, fracPart] = rkm;
        suffix = suffixRaw;
        const joined = `${sign}${intPart || "0"}.${fracPart || "0"}`;
        value = parseFloat(joined) * scaleMap[suffix.toLowerCase()];
      } else {
        const plain = text.match(PLAIN_RE_U) || text.match(PLAIN_RE);
        if (plain) {
          suffix = plain[2] || "";
          value = parseFloat(plain[1]) * (suffix ? scaleMap[suffix.toLowerCase()] : 1);
        } else {
          value = parseFloat(text);
        }
      }
      if (isNaN(value)) value = 0;
      let note = "";
      if (suffix === "M") {
        note = `"${text}" 中的大写 M 按 LTspice 规则表示毫（m，1e-3），已解析为 ${elementValue(value)}；兆请写 Meg（如 10Meg）`;
      } else if (suffix === "F") {
        note = `"${text}" 中的 F 按 LTspice 规则表示飞（f，1e-15），不是法拉，已解析为 ${elementValue(value)}`;
      }
      return { value, note };
    }
    function parse(raw) {
      return interpret(raw).value;
    }
    function notes(raw) {
      return interpret(raw).note;
    }
    function elementValue(value) {
      if (value === 0 || !isFinite(value) || isNaN(value)) return "0";
      const magnitude = Math.abs(value);
      const scale = displayScales.find(([factor]) => magnitude >= factor);
      if (!scale) return value.toExponential(3);
      const [factor, suffix] = scale;
      return parseFloat((value / factor).toPrecision(4)).toString() + suffix;
    }
    function modelValue(value) {
      if (value === 0 || !isFinite(value) || isNaN(value)) return "0";
      return value.toExponential(4);
    }
    return Object.freeze({ parse, notes, interpret, elementValue, modelValue });
  })();

  const parseSI = Units.parse;
  const formatSI = Units.elementValue;
  const formatSci = Units.modelValue;

  function sanitizeName(raw) {
    if (raw === undefined || raw === null) return "";
    let s = raw
      .toString()
      .replace(/[\r\n]+/g, " ")
      .trim()
      .replace(/[^A-Za-z0-9_.\-]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^[_.\-]+|[_.\-]+$/g, "");
    return s;
  }
  function sanitizeFilename(raw) {
    if (raw === undefined || raw === null) return "";
    return raw
      .toString()
      .replace(/[\r\n]+/g, " ")
      .trim()
      .replace(/[\/\\:*?"<>|]+/g, "_");
  }
  function sanitizeComment(raw) {
    if (raw === undefined || raw === null) return "";
    return raw
      .toString()
      .replace(/[\r\n]+/g, " ")
      .trim();
  }

  function diodeIs(vf, ifCurrent, n = 1.0, temp = 25) {
    const vt = 0.02585 * ((temp + 273.15) / 300);
    try {
      const isat = ifCurrent / (Math.exp(vf / (n * vt)) - 1);
      if (!isFinite(isat) || isat <= 0)
        return [1e-14, "⚠ Is derivation overflow — using 1e-14A"];
      const log = `Is derived: ${ifCurrent.toExponential(2)}A / (exp(${vf.toFixed(3)}/(${n.toFixed(
        2
      )}×${vt.toFixed(4)}V))-1) = ${isat.toExponential(3)}A`;
      return [isat, log];
    } catch (e) {
      return [1e-14, "⚠ Using default Is=1e-14A"];
    }
  }
  function mosfetKP(rdson, vgs, vth) {
    if (rdson <= 0 || vgs <= vth) return [0.1, "⚠ Invalid RDS(on) or Vgs≤Vth — using KP=0.1"];
    const kp = 1 / (rdson * (vgs - vth));
    const log = `KP = 1/(${rdson.toExponential(3)}Ω × (${vgs}-${vth}V)) = ${kp.toFixed(5)} A/V²`;
    return [kp, log];
  }
  function eslFromSRF(c, srf) {
    if (srf <= 0 || c <= 0) return [0, ""];
    const esl = 1 / (Math.pow(2 * Math.PI * srf, 2) * c);
    return [
      esl,
      `ESL derived: 1/((2π×${formatSI(srf)}Hz)²×${formatSI(c)}F) = ${formatSI(esl)}H`,
    ];
  }
  function cpFromSRF(l, srf) {
    if (srf <= 0 || l <= 0) return [0, ""];
    const cp = 1 / (Math.pow(2 * Math.PI * srf, 2) * l);
    return [
      cp,
      `Cp derived: 1/((2π×${formatSI(srf)}Hz)²×${formatSI(l)}H) = ${formatSI(cp)}F`,
    ];
  }
  function crystalParams(fs, rs, q) {
    const omega = 2 * Math.PI * fs;
    const lm = (rs * q) / omega;
    const cm = 1 / (omega * omega * lm);
    return [
      lm,
      cm,
      `Lm = (${rs}Ω × Q${q}) / (2π×${formatSI(fs)}Hz) = ${formatSI(lm)}H\n` +
        `Cm = 1/((2π×${formatSI(fs)}Hz)²×Lm) = ${formatSI(cm)}F`,
    ];
  }

  function getHeader(pn, mfr, type) {
    // 北京时间固定为 UTC+8；整体移动时间戳会自动处理跨日、跨月和跨年。
    const beijingTime = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const now = beijingTime.toISOString().replace("T", " ").slice(0, 19);
    const pnClean = sanitizeComment(pn);
    const mfrClean = sanitizeComment(mfr);
    return (
      `* ============================================\n` +
      `* 器件型号  : ${pnClean || "未命名"}\n` +
      `* 类型   : ${tr(type)
        .replace("Crystal", "晶体谐振器")
        .replace("Diode (TVS Diode)", "瞬态抑制二极管（TVS）")
        .replace("Diode (Rectifier)", "整流二极管")
        .replace("Diode (Photodiode)", "光电二极管")
        .replace("Diode (LED)", "发光二极管（LED）")}\n` +
      (mfrClean ? `* 制造商    : ${mfrClean}\n` : "") +
      `* 生成   : LTspice 模型构建器 · LTspice_help\n` +
      `* 时间   : ${now} \n` +
      `* ============================================\n`
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // MODEL GENERATORS  (公式与逻辑迁移自原项目，保持原样)
  // ═══════════════════════════════════════════════════════════════
  function genResistor(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "Resistor");
    let out = "";
    const R = parseSI(p.resistance);
    if (!(R > 0))
      return ["* ERROR: 电阻必须是正数\n", ["✗ Resistance is required and must be a positive number"]];
    const ls = parseSI(p.ls),
      cp = parseSI(p.cp);
    const tc1 = parseSI(p.tc1),
      tc2 = parseSI(p.tc2);
    const hasTc = tc1 !== 0 || tc2 !== 0;
    const tc1_model = tc1 * 1e-6;
    const tc2_model = tc2 * 1e-6;
    let tcAttr = "";
    if (hasTc) {
      tcAttr =
        tc2 !== 0
          ? ` tc=${tc1_model.toExponential(3)},${tc2_model.toExponential(3)}`
          : ` tc=${tc1_model.toExponential(3)}`;
      if (tc1 !== 0) logs.push(`✓ TC1 = ${tc1} ppm/°C → ${tc1_model.toExponential(3)} /°C`);
      if (tc2 !== 0) logs.push(`✓ TC2 = ${tc2} ppm/°C² → ${tc2_model.toExponential(3)} /°C²`);
      logs.push(`✓ 温漂用 LTspice 电阻元件标准参数 tc= 实现（以 27°C 标称阻值为基准）`);
    }
    logs.push(`✓ R = ${formatSI(R)}Ω`);
    const vc = parseFloat(p.vc);
    if (vc)
      logs.push(
        `ℹ Voltage coefficient = ${vc}ppm/V (reference only — not modelled; linear R element has no V-dependence)`
      );
    const name = sanitizeName(pn) || "R_MODEL";
    if (ls > 0 || cp > 0) {
      out += `.SUBCKT ${name} 1 2\n`;
      out += `* 寄生参数模型：Ls 串联（显式 Rser=0，关闭 LTspice 默认 1mΩ），Cp 并联在两个端口之间${hasTc ? "；温漂经 tc= 加在主电阻 Rmain 上" : ""}\n`;
      if (ls > 0) {
        out += `Lser 1 10 ${formatSI(ls)} Rser=0\n`;
        out += `Rmain 10 2 ${formatSI(R)}${tcAttr}\n`;
        logs.push(`✓ Ls = ${formatSI(ls)}H`);
      } else {
        out += `Rmain 1 2 ${formatSI(R)}${tcAttr}\n`;
      }
      if (cp > 0) {
        out += `Cpar 1 2 ${formatSI(cp)}\n`;
        logs.push(`✓ Cp = ${formatSI(cp)}F`);
      }
      out += `.ENDS ${name}\n`;
      out += `* 使用示例： X1 a b ${name}\n`;
    } else if (hasTc) {
      out += `* 温度系数电阻：tc1/tc2 已从 ppm 换算为 /°C、/°C²（LTspice R 元件 tc= 语法）\n`;
      if (tc1 === 0 && tc2 !== 0)
        out += `* 仅二阶项时仍需先写一阶项 0，即 tc=0,${tc2_model.toExponential(3)}\n`;
      out += `R1 in+ in- ${formatSI(R)}${tcAttr}\n`;
    } else {
      out += `* 普通固定电阻，可直接在原理图中放置\n`;
      out += `R1 in+ in- ${formatSI(R)}\n`;
    }
    if (p.pwr) logs.push(`✓ Power rating: ${p.pwr}W`);
    if (p.vmax)
      logs.push(`ℹ Max voltage rating: ${p.vmax}V (reference only — not enforced in simulation)`);
    return [hdr + out, logs.filter(Boolean)];
  }

  function genCapacitor(p, pn, mfr, type = "Ceramic") {
    const logs = [],
      hdr = getHeader(pn, mfr, `Capacitor (${type})`);
    let out = "";
    const C = parseSI(p.cap);
    if (!(C > 0))
      return [
        "* ERROR: 电容值必须填写且大于 0\n",
        ["✗ Capacitance is required and must be a positive number"],
      ];
    let esr = parseSI(p.esr),
      esl = parseSI(p.esl);
    const srf = parseSI(p.srf);
    logs.push(`✓ C = ${formatSI(C)}F`);
    if (p.dielectric)
      logs.push(
        `ℹ Dielectric: ${p.dielectric} (reference only — capacitance shown is nominal; ${p.dielectric} parts derate with DC bias/temp per datasheet)`
      );
    if (p.tcc)
      logs.push(
        `ℹ Temp coefficient = ${p.tcc}ppm/°C (reference only — not modelled; C is fixed vs. temp in this model)`
      );
    if (p.vcoeff)
      logs.push(
        `ℹ Voltage coefficient = ${p.vcoeff}% loss at rated V (reference only — not modelled; C is fixed vs. bias in this model)`
      );
    if (srf > 0 && esl === 0) {
      const [eslDerived, eslLog] = eslFromSRF(C, srf);
      esl = eslDerived;
      if (eslLog) logs.push(`✓ ${eslLog}`);
    }
    const name = sanitizeName(pn) || "C_MODEL";
    out += `.SUBCKT ${name} 1 2\n`;
    out += `* ESL、ESR 与主电容串联等效模型（电感显式 Rser=0，关闭 LTspice 默认 1mΩ）\n`;
    let inNode = 1;
    let nextN = 10;
    if (esl > 0) {
      out += `Lesl ${inNode} ${nextN} ${formatSI(esl)} Rser=0\n`;
      inNode = nextN++;
      logs.push(`✓ ESL = ${formatSI(esl)}H`);
    }
    if (esr > 0) {
      out += `Resr ${inNode} ${nextN} ${formatSI(esr)}\n`;
      inNode = nextN++;
      logs.push(`✓ ESR = ${formatSI(esr)}Ω`);
    }
    out += `Cmain ${inNode} 2 ${formatSI(C)}\n`;
    const leakage = parseSI(p.leakage);
    const vrated = parseFloat(p.vrated);
    if (leakage > 0) {
      const vr = vrated || 10;
      const rl = vr / leakage;
      out += `Rleak 1 2 ${formatSI(rl)}\n`;
      logs.push(`✓ Leakage @ ${vr}V → Rleak = ${formatSI(rl)}Ω`);
    } else if (vrated) {
      logs.push(
        `ℹ Voltage rating: ${vrated}V (reference only — no leakage current supplied, so no Rleak added)`
      );
    }
    if (p.ripple)
      logs.push(
        `ℹ Max ripple current: ${p.ripple}A RMS (reference only — thermal/lifetime rating, not an electrical element)`
      );
    out += `.ENDS ${name}\n`;
    out += `* 使用示例： X1 + - ${name}\n`;
    return [hdr + out, logs];
  }

  function genInductor(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "Inductor");
    let out = "";
    const L = parseSI(p.l);
    if (!(L > 0))
      return [
        "* ERROR: 电感值必须填写且大于 0\n",
        ["✗ Inductance is required and must be a positive number"],
      ];
    const dcr = parseSI(p.dcr),
      srf = parseSI(p.srf);
    const q = parseFloat(p.q) || 0,
      qf = parseSI(p.q_freq);
    logs.push(`✓ L = ${formatSI(L)}H`);
    let cp = 0;
    if (srf > 0) {
      const [cp2, l2] = cpFromSRF(L, srf);
      cp = cp2;
      if (l2) logs.push(`✓ ${l2}`);
    }
    let rp_par = 0;
    if (q > 0 && qf > 0) {
      const wl = 2 * Math.PI * qf * L;
      const targetR = wl / q; // 标称 Q 对应的等效串联损耗（含 DCR）：Q = ωL/Rs
      if (targetR > dcr) {
        // 并联损耗电阻 Rp 等效串联损耗为 (ωL)²/Rp；令 DCR + (ωL)²/Rp = ωL/Q
        rp_par = (wl * wl) / (targetR - dcr);
        const qCheck = wl / (dcr + (wl * wl) / rp_par);
        logs.push(
          `✓ Q=${q} @ ${formatSI(qf)}Hz → 等效串联损耗 ωL/Q = ${formatSI(targetR)}Ω（含 DCR）→ 并联损耗电阻 Rp=(ωL)²/(ωL/Q−DCR) = ${formatSI(rp_par)}Ω`
        );
        logs.push(`✓ 复核：ωL = ${formatSI(wl)}Ω，Q = ωL/(DCR+(ωL)²/Rp) = ${qCheck.toFixed(2)}（标称 ${q}），直流电阻不受 Rp 影响`);
      } else {
        logs.push(
          `⚠ DCR (${formatSI(dcr)}Ω) ≥ ωL/Q (${formatSI(targetR)}Ω)：无法用并联损耗电阻拟合 Q=${q}，高频损耗项未加入`
        );
      }
    }
    if (p.isat)
      logs.push(
        `ℹ Isat = ${p.isat}A (reference only — this is a linear inductor; saturation roll-off of L vs. current is not modelled)`
      );
    if (p.irms)
      logs.push(`ℹ Irms = ${p.irms}A (reference only — thermal rating, not an electrical element)`);
    const name = sanitizeName(pn) || "L_MODEL";
    out += `.SUBCKT ${name} 1 2\n`;
    out += `* 直流电阻 DCR 与主电感 L 串联（L 显式 Rser=0，关闭 LTspice 默认 1mΩ）；高频损耗用并联 Rp 表示（不增加直流电阻），可选自谐振寄生电容 Cp\n`;
    let inNode = 1,
      nextN = 10;
    if (dcr > 0) {
      out += `Rdcr ${inNode} ${nextN} ${formatSI(dcr)}\n`;
      inNode = nextN++;
      logs.push(`✓ DCR = ${formatSI(dcr)}Ω`);
    }
    out += `Lmain ${inNode} 2 ${formatSI(L)} Rser=0\n`;
    if (rp_par > 0) {
      out += `* Rp 为高频交流损耗的并联等效电阻；直流时被 Lmain 短路，故 DC 电阻 = DCR\n`;
      out += `Rp ${inNode} 2 ${formatSI(rp_par)}\n`;
    }
    if (cp > 0) {
      out += `Cpar 1 2 ${formatSI(cp)}\n`;
      logs.push(`✓ Cp (from SRF) = ${formatSI(cp)}F`);
    }
    out += `.ENDS ${name}\n`;
    out += `* 使用示例： X1 + - ${name}\n`;
    return [hdr + out, logs];
  }

  function genFerriteBead(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "Ferrite Bead");
    let out = "";
    const z100 = parseFloat(p.z100) || 600;
    const dcr = parseSI(p.dcr) || 0.3;
    const r100_inp = parseFloat(p.r100);
    const x100_inp = parseFloat(p.x100);
    let r100, x100;
    if (r100_inp > 0 && x100_inp > 0) {
      r100 = r100_inp;
      x100 = x100_inp;
    } else if (r100_inp > 0) {
      r100 = r100_inp;
      x100 = Math.sqrt(Math.max(0, z100 * z100 - r100 * r100));
    } else if (x100_inp > 0) {
      x100 = x100_inp;
      r100 = Math.sqrt(Math.max(0, z100 * z100 - x100 * x100));
    } else {
      r100 = z100 / Math.SQRT2;
      x100 = z100 / Math.SQRT2;
    }
    const omega0 = 2 * Math.PI * 100e6;
    const Rr = Math.max(1e-6, r100 - dcr);
    const Xr = Math.max(1e-6, x100);
    const rfb_val = (Rr * Rr + Xr * Xr) / Rr;
    const l_val = (Rr * Rr + Xr * Xr) / (Xr * omega0);
    const reZpar =
      (rfb_val * Math.pow(omega0 * l_val, 2)) / (rfb_val * rfb_val + Math.pow(omega0 * l_val, 2));
    const imZpar =
      (rfb_val * rfb_val * (omega0 * l_val)) / (rfb_val * rfb_val + Math.pow(omega0 * l_val, 2));
    const zCheck = Math.sqrt(Math.pow(dcr + reZpar, 2) + imZpar * imZpar);
    const name = sanitizeName(pn) || "FB_MODEL";
    logs.push(
      `✓ Z@100MHz = ${z100}Ω  →  R@100MHz = ${r100.toFixed(2)}Ω, X@100MHz = ${x100.toFixed(2)}Ω`
    );
    logs.push(
      `✓ DCR = ${formatSI(
        dcr
      )}Ω → Rdcr (Lfb shorts the parallel branch at DC, so model DC resistance = Rdcr exactly)`
    );
    logs.push(
      `✓ Parallel branch fit at 100MHz (target Rr=${Rr.toFixed(3)}Ω, Xr=${Xr.toFixed(3)}Ω): Rfb=${formatSI(
        rfb_val
      )}Ω, Lfb=${formatSI(l_val)}H`
    );
    logs.push(
      `✓ Check: model |Z|@100MHz = √((${dcr.toFixed(3)}+${reZpar.toFixed(
        3
      )})²+${imZpar.toFixed(3)}²) = ${zCheck.toFixed(2)}Ω (target ${z100}Ω)`
    );
    if (p.imax) logs.push(`ℹ Imax = ${p.imax}A (reference only — not enforced in simulation)`);
    if (p.vrated)
      logs.push(`ℹ Voltage rating = ${p.vrated}V (reference only — not enforced in simulation)`);
    out += `.SUBCKT ${name} 1 2\n`;
    out += `* 磁珠模型：Rdcr 与 Lfb、Rfb 的并联支路串联（Lfb 显式 Rser=0，关闭 LTspice 默认 1mΩ）。\n`;
    out += `* 直流时 Lfb 短接并联支路，因此模型的直流电阻等于\n`;
    out += `* Rdcr（R100 不参与直流电阻）。\n`;
    out += `* 在 100 MHz 处，根据 R100、X100 求解并联支路参数。\n`;
    out += `Rdcr 1 10 ${formatSI(dcr)}\n`;
    out += `Lfb 10 2 ${formatSI(l_val)} Rser=0\n`;
    out += `Rfb 10 2 ${formatSI(rfb_val)}\n`;
    out += `.ENDS ${name}\n`;
    out += `* 说明：此支路只在 100 MHz 处匹配目标阻抗；真实磁珠的\n`;
    out += `* 阻抗随频率变化，并非单极点曲线。\n`;
    out += `* 精确宽频仿真请使用制造商提供的 S 参数\n`;
    out += `* 或 SPICE 模型。\n`;
    out += `* 使用示例： X1 in out ${name}\n`;
    return [hdr + out, logs];
  }

  function genCrystal(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "Crystal");
    let out = "";
    const fs = parseSI(p.fs),
      rs = parseSI(p.rs) || 50,
      q = parseFloat(p.q) || 50000;
    let co = parseSI(p.co) || 4e-12;
    if (!(fs > 0))
      return ["* ERROR: 串联谐振频率必须填写且大于 0\n", ["✗ fs is required and must be a positive number"]];
    const [lm, cm, derLog] = crystalParams(fs, rs, q);
    logs.push(`✓ fs = ${formatSI(fs)}Hz, Q = ${q}, Rs = ${rs}Ω`);
    logs.push(`✓ ${derLog}`);
    const fp = parseSI(p.fp);
    if (fp > 0 && fp > fs) {
      const co_from_fp = cm / ((fp / fs) * (fp / fs) - 1);
      logs.push(
        `✓ Co check from fp: Co_derived = ${formatSI(co_from_fp)}F  (fp=${formatSI(
          fp
        )}Hz, Δf=${((fp - fs) / 1e3).toFixed(2)}kHz)`
      );
      if (parseSI(p.co) === 0) {
        co = co_from_fp;
        logs.push(`✓ Co set from fp derivation = ${formatSI(co)}F`);
      } else {
        const pct_err = (Math.abs(co - co_from_fp) / co_from_fp) * 100;
        if (pct_err > 20)
          logs.push(
            `⚠ Co mismatch: user-supplied ${formatSI(co)}F vs fp-derived ${formatSI(
              co_from_fp
            )}F (${pct_err.toFixed(1)}% diff)`
          );
        else
          logs.push(
            `✓ Co = ${formatSI(co)}F (fp-derived: ${formatSI(co_from_fp)}F, ${pct_err.toFixed(
              1
            )}% match)`
          );
      }
    } else {
      logs.push(`✓ Co = ${formatSI(co)}F (user-supplied; fp not provided for cross-check)`);
    }
    const name = sanitizeName(pn) || "XTAL";
    out += `.SUBCKT ${name} 1 2\n`;
    out += `* BVD 晶体等效模型（Lm 显式 Rser=0，关闭 LTspice 默认 1mΩ）\n`;
    out += `* 动态支路：Lm、Cm、Rs 串联（1→10→11→2）\n`;
    out += `* 并联静态电容：Co（1→2）\n`;
    out += `Lm 1 10 ${formatSI(lm)} Rser=0\n`;
    out += `Cm 10 11 ${formatSI(cm)}\n`;
    out += `Rs 11 2 ${formatSI(rs)}\n`;
    out += `Co 1 2 ${formatSI(co)}\n`;
    out += `.ENDS ${name}\n`;
    out += `* 使用示例： X1 xin xout ${name}\n`;
    return [hdr + out, logs];
  }

  function genDiode(p, pn, mfr, dtype = "Signal") {
    const logs = [],
      hdr = getHeader(pn, mfr, `Diode (${dtype})`);
    let out = "";
    let isVal = parseSI(p.is) || 1e-14;
    const nDefaults = { LED: 1.8, Schottky: 1.05, Rectifier: 1.75 };
    const n = parseFloat(p.n) || nDefaults[dtype] || 1.0;
    let rs = parseSI(p.rs);
    const cjo = parseSI(p.cjo),
      vj = parseFloat(p.vj) || 0.6;
    const tt = parseSI(p.tt);
    const bv = parseSI(p.bv) || 0;
    const ibv = parseSI(p.ibv) || 1e-3;
    const vf = parseFloat(p.vf) || 0;
    const ifT = parseSI(p.if_test);
    if (vf > 0 && ifT > 0 && parseSI(p.is) === 0) {
      const [derived, derLog] = diodeIs(vf, ifT, n);
      isVal = derived;
      logs.push(`✓ ${derLog}`);
    }
    logs.push(`✓ Is = ${isVal.toExponential(3)}A, N = ${n}`);
    const vclamp = parseFloat(p.vclamp);
    const iclamp = parseSI(p.iclamp);
    const isBidir = dtype === "TVS Diode" && p.bidirectional === "Yes";
    const vtCalc = 0.02585 * ((25 + 273.15) / 300); // 25°C 热电压（与 diodeIs 同口径）
    if (dtype === "TVS Diode" && bv > 0 && vclamp > 0 && iclamp > 0) {
      if (isBidir) {
        // 背靠背结构：钳位 = BV（一只反向击穿） + Vf(Iclamp)（另一只正向导通） + 2·Rs·Iclamp
        const vfAtClamp = n * vtCalc * Math.log(Math.max(iclamp / isVal, 1 + 1e-12));
        rs = Math.max(0, (vclamp - bv - vfAtClamp) / (2 * iclamp));
        logs.push(
          `✓ 双向 TVS：Vclamp = BV + Vf(${formatSI(iclamp)}A) + 2·Rs·Iclamp → Vf ≈ ${vfAtClamp.toFixed(
            3
          )}V，Rs = (${vclamp}V − ${bv}V − ${vfAtClamp.toFixed(3)}V) / (2×${formatSI(iclamp)}A) = ${formatSI(
            rs
          )}Ω（每管）`
        );
      } else {
        rs = Math.max(0, (vclamp - bv) / iclamp);
        logs.push(
          `✓ Rs derived from clamping spec: (${vclamp}V − ${bv}V) / ${formatSI(iclamp)}A = ${formatSI(
            rs
          )}Ω`
        );
      }
    }
    const mp = [`Is=${formatSci(isVal)}`];
    if (Math.abs(n - 1.0) > 0.01 || dtype === "LED" || dtype === "Schottky")
      mp.push(`N=${n.toFixed(3)}`);
    if (rs > 0) {
      mp.push(`Rs=${formatSci(rs)}`);
      logs.push(`✓ Rs = ${formatSI(rs)}Ω`);
    }
    if (cjo > 0) {
      mp.push(`Cjo=${formatSci(cjo)}`);
      logs.push(`✓ Cjo = ${formatSI(cjo)}F`);
    }
    if (vj !== 0.6) mp.push(`Vj=${vj.toFixed(3)}`);
    if (tt > 0) {
      mp.push(`TT=${formatSci(tt)}`);
      logs.push(`✓ TT = ${formatSI(tt)}s`);
    }
    if (bv > 0) {
      mp.push(`BV=${bv.toFixed(3)}`);
      logs.push(`✓ BV = ${bv}V`);
    }
    if (bv > 0 && ibv > 0) mp.push(`IBV=${formatSci(ibv)}`);
    if (p.if_max)
      logs.push(`ℹ If(max) = ${p.if_max}A (reference only — not enforced in simulation)`);
    if (p.vrrm) logs.push(`ℹ VRRM = ${p.vrrm}V (reference only — not enforced in simulation)`);
    if (p.wavelength)
      logs.push(
        `ℹ Wavelength = ${p.wavelength}nm (reference only — optical output is not modelled)`
      );
    if (p.peak_wavelength)
      logs.push(
        `ℹ Peak wavelength = ${p.peak_wavelength}nm (reference only — spectral response is not modelled)`
      );
    if (p.responsivity)
      logs.push(
        `ℹ Responsivity = ${p.responsivity}A/W (reference only — this model has no optical input; drive it with a current source shaped by your light waveform if you need that)`
      );
    if (dtype === "TVS Diode" && p.ppk)
      logs.push(`ℹ Peak power = ${p.ppk}W (reference only — not enforced in simulation)`);
    const name = sanitizeName(pn) || `D_${dtype.replace(/[\s/()]/g, "_")}`;
    if (isBidir) {
      out += `.SUBCKT ${name} 1 2\n`;
      out += `* 双向 TVS：两只齐纳结背靠背（共阴极）串联——任一极性均为「一只反向击穿 + 一只正向导通」，\n`;
      out += `* 钳位 ≈ BV + Vf(I) + 2·Rs·I（Rs 为每管串联电阻）；BV/IBV/Rs 已按 Vclamp@Iclamp 校准。\n`;
      out += `D1 1 3 ${name}_DZ\n`;
      out += `D2 2 3 ${name}_DZ\n`;
      out += `.ENDS ${name}\n\n`;
      out += `.MODEL ${name}_DZ D (${mp.join(" ")})\n`;
      logs.push(`✓ Bidirectional TVS subcircuit：背靠背共阴极双齐纳（D1/D2 共用节点 3）`);
      out += `* 使用示例： X1 anode cathode ${name}\n`;
    } else {
      out += `.MODEL ${name} D (${mp.join(" ")})\n`;
      out += `* 使用示例： D1 anode cathode ${name}\n`;
    }
    return [hdr + out, logs];
  }

  function genMosfet(p, pn, mfr, ch = "N-Channel", level = 3) {
    const logs = [],
      hdr = getHeader(pn, mfr, `MOSFET (${ch})`);
    let out = "";
    const isP = ch === "P-Channel";
    const vth = parseFloat(p.vth) || 2.5;
    const rdson = parseSI(p.rdson);
    if (!(rdson > 0))
      return [
        "* ERROR: 导通电阻 RDS(on) 必须填写且大于 0\n",
        ["✗ RDS(on) is required and must be a positive number"],
      ];
    const vgs_r = parseFloat(p.vgs_rdson) || 10;
    const lambda = parseFloat(p.lambda) || 0.02;
    const ciss = parseSI(p.ciss),
      coss = parseSI(p.coss),
      crss = parseSI(p.crss);
    const vf_bd = parseFloat(p.vf) || (isP ? 0.8 : 0.8);
    const trr = parseSI(p.trr) || 0;
    const vds_max = parseFloat(p.vds_max) || 100;
    const [kp, kpLog] = mosfetKP(rdson, vgs_r, vth);
    logs.push(`✓ ${kpLog}`);
    const id_rdson_val = parseSI(p.id_rdson);
    if (id_rdson_val > 0) {
      logs.push(
        `ℹ Id@RDS(on) = ${formatSI(
          id_rdson_val
        )}A (reference — KP derived from RDS(on) and Vgs only)`
      );
    }
    const BD_N = 1.5;
    let bd_is = 1e-14;
    if (vf_bd > 0) {
      const [derived_is] = diodeIs(vf_bd, 1.0, BD_N);
      if (derived_is > 0 && isFinite(derived_is)) bd_is = derived_is;
    }
    let cgs = 0,
      cgd = 0,
      cds = 0;
    if (ciss > 0 && crss > 0) {
      cgs = ciss - crss;
      logs.push(`✓ Cgs = Ciss-Crss = ${formatSI(cgs)}F`);
    }
    if (coss > 0 && crss > 0) {
      cds = coss - crss;
      logs.push(`✓ Cds = Coss-Crss = ${formatSI(cds)}F`);
    }
    if (crss > 0) {
      cgd = crss;
      logs.push(`✓ Cgd = Crss = ${formatSI(cgd)}F`);
    }
    if (p.qg)
      logs.push(
        `ℹ Qg (total gate charge) = ${p.qg}C (reference only — this model uses fixed Cgs/Cgd, not a Qg-derived nonlinear gate charge curve)`
      );
    if (p.rth_jc)
      logs.push(
        `ℹ Rth(j-c) = ${p.rth_jc}°C/W (reference only — no thermal network in this model)`
      );
    if (p.rth_cs)
      logs.push(
        `ℹ Rth(c-s) = ${p.rth_cs}°C/W (reference only — no thermal network in this model)`
      );
    if (p.id_max) logs.push(`ℹ Id(max) = ${p.id_max}A (reference only — not enforced in simulation)`);
    if (p.pd_max) logs.push(`ℹ Pd(max) = ${p.pd_max}W (reference only — not enforced in simulation)`);
    const mosType = isP ? "PMOS" : "NMOS";
    const vtoSign = isP ? -Math.abs(vth) : Math.abs(vth);
    const name = sanitizeName(pn) || `MOS_${ch.replace(/[\s-]/g, "_")}`;
    const modName = `${name}_MOS`;
    const bdName = `${name}_BD`;
    if (level === 1) {
      const mp = [`VTO=${vtoSign.toFixed(3)}`, `KP=${formatSci(kp)}`, `LAMBDA=${formatSci(lambda)}`];
      out += `.MODEL ${name} ${mosType} (LEVEL=1 ${mp.join(" ")})\n`;
      out += `* 使用示例： M1 drain gate source body ${name} W=1u L=1u\n`;
      out += `* 说明：瞬态仿真需要时，请手动添加 Cgs、Cgd、Cds 元件\n`;
      logs.push(`✓ Level 1 .MODEL — VTO=${vtoSign}V`);
    } else {
      out += `.SUBCKT ${name} D G S\n`;
      out += `* Level 3 MOSFET 子电路：开关器件、独立电容和体二极管\n`;
      out += `M1 D G S S ${modName} W=1u L=1u\n`;
      if (cgs > 0) out += `Cgs G S ${formatSI(cgs)}\n`;
      if (cgd > 0) out += `Cgd G D ${formatSI(cgd)}\n`;
      if (cds > 0) out += `Cds D S ${formatSI(cds)}\n`;
      const tt_bd = trr > 0 ? trr / 2.4 : 0;
      const bdP = [`Is=${formatSci(bd_is)}`, `N=${BD_N.toFixed(1)}`, `BV=${vds_max.toFixed(1)}`];
      if (tt_bd > 0) bdP.push(`TT=${formatSci(tt_bd)}`);
      if (isP) {
        out += `* P 沟道体二极管：阳极为 D，阴极为 S\n`;
        out += `Dbody D S ${bdName}\n`;
      } else {
        out += `* N 沟道体二极管：阳极为 S，阴极为 D\n`;
        out += `Dbody S D ${bdName}\n`;
      }
      out += `.ENDS ${name}\n\n`;
      out += `.MODEL ${modName} ${mosType} (LEVEL=3 VTO=${vtoSign.toFixed(3)} KP=${formatSci(
        kp
      )} LAMBDA=${formatSci(lambda)})\n`;
      out += `.MODEL ${bdName} D (${bdP.join(" ")})\n`;
      logs.push(
        `✓ Body diode: Is=${bd_is.toExponential(3)}A, N=${BD_N} (derived from Vf=${vf_bd}V @ 1A)`
      );
      logs.push(`✓ Level 3 subcircuit with explicit Cgs/Cgd/Cds and body diode`);
      out += `* 使用示例： X1 drain gate source ${name}\n`;
    }
    return [hdr + out, logs];
  }

  function genBJT(p, pn, mfr, type = "NPN") {
    const logs = [],
      hdr = getHeader(pn, mfr, `BJT (${type})`);
    let out = "";
    const bf = parseFloat(p.bf);
    if (!(bf > 0))
      return ["* ERROR: 正向电流增益 hFE 必须填写且大于 0\n", ["✗ BF (hFE) required and must be a positive number"]];
    const isVal = parseSI(p.is) || 1.81e-14;
    const vaf = parseFloat(p.vaf) || 0;
    const tf = parseSI(p.tf) || 0;
    const cje = parseSI(p.cje) || 0;
    const cjc = parseSI(p.cjc) || 0;
    const rc = parseSI(p.rc) || 0;
    const re = parseSI(p.re) || 0;
    const rb = parseSI(p.rb) || 0;
    const ikf = parseSI(p.ikf) || 0;
    const nf = parseFloat(p.nf) || 1.0;
    const modelType = type === "NPN" ? "NPN" : "PNP";
    const mp = [`BF=${bf.toFixed(2)}`, `IS=${formatSci(isVal)}`];
    if (vaf > 0) {
      mp.push(`VAF=${vaf.toFixed(2)}`);
      logs.push(`✓ VAF = ${vaf}V`);
    }
    if (ikf > 0) {
      mp.push(`IKF=${formatSci(ikf)}`);
      logs.push(`✓ IKF = ${formatSI(ikf)}A`);
    }
    if (Math.abs(nf - 1.0) > 0.01) {
      mp.push(`NF=${nf.toFixed(3)}`);
      logs.push(`✓ NF = ${nf}`);
    }
    if (tf > 0) {
      mp.push(`TF=${formatSci(tf)}`);
      logs.push(`✓ TF = ${formatSI(tf)}s`);
    }
    if (cje > 0) {
      mp.push(`CJE=${formatSci(cje)}`);
      logs.push(`✓ Cje = ${formatSI(cje)}F`);
    }
    if (cjc > 0) {
      mp.push(`CJC=${formatSci(cjc)}`);
      logs.push(`✓ Cjc = ${formatSI(cjc)}F`);
    }
    if (rc > 0) {
      mp.push(`RC=${formatSci(rc)}`);
      logs.push(`✓ Rc = ${formatSI(rc)}Ω`);
    }
    if (re > 0) mp.push(`RE=${formatSci(re)}`);
    if (rb > 0) mp.push(`RB=${formatSci(rb)}`);
    logs.push(`✓ BF = ${bf}`);
    logs.push(`✓ Is = ${isVal.toExponential(3)}A`);
    if (p.rth_jc)
      logs.push(
        `ℹ Rth(j-c) = ${p.rth_jc}°C/W (reference only — no thermal network in this model)`
      );
    if (p.vceo) logs.push(`ℹ VCEO = ${p.vceo}V (reference only — not enforced in simulation)`);
    if (p.ic_max) logs.push(`ℹ Ic(max) = ${p.ic_max}A (reference only — not enforced in simulation)`);
    const name = sanitizeName(pn) || `Q_${type}`;
    out += `.MODEL ${name} ${modelType} (\n`;
    out += `+ ${mp.join("\n+ ")}\n`;
    out += `+ )\n`;
    out += `* 使用示例： Q1 collector base emitter ${name}\n`;
    return [hdr + out, logs];
  }

  function genIGBT(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "IGBT");
    let out = "";
    const vth = parseFloat(p.vth) || 5.5;
    const vceSat = parseFloat(p.vce_sat) || 1.8;
    const ic = parseSI(p.ic_vce) || 25;
    const vge = parseFloat(p.vge) || 15;
    const vceMax = parseFloat(p.vce_max) || 600;
    const cies = parseSI(p.cies) || 0;
    const coes = parseSI(p.coes) || 0;
    const cres = parseSI(p.cres) || 0;
    const tf = parseSI(p.tf) || 0;
    const ovd = vge - vth;
    const vdsTest = vceSat * 0.5;
    const kp = ovd > 0 && vdsTest > 0 ? (2 * ic) / (vceSat * ovd) : 0.5;
    const name = sanitizeName(pn) || "IGBT_MODEL";
    logs.push(`✓ Vth = ${vth}V`);
    logs.push(`✓ Vce(sat) = ${vceSat}V @ Ic=${formatSI(ic)}A, Vge=${vge}V`);
    logs.push(
      `✓ KP = 2×${formatSI(ic)}A / (${vceSat}V×${ovd.toFixed(2)}V) = ${formatSci(
        kp
      )} A/V² (triode-region fit — MOSFET carries Ic at Vds≈${vdsTest.toFixed(
        3
      )}V, its share of Vce(sat))`
    );
    const idEst = kp * (ovd * vdsTest - 0.5 * vdsTest * vdsTest) * (1 + 0.01 * vdsTest);
    const errPct = ((idEst - ic) / ic) * 100;
    logs.push(
      `ℹ 近似复核：按 Level-3 三极管区估算 Ic(Vce=Vce_sat) ≈ ${idEst.toFixed(2)}A（目标 ${formatSI(
        ic
      )}A，偏差 ${errPct.toFixed(1)}%）；精确开关/热行为请用制造商模型`
    );
    if (p.ic_max) logs.push(`ℹ Ic(max) = ${p.ic_max}A (reference only — not enforced in simulation)`);
    if (p.pd_max) logs.push(`ℹ Pd(max) = ${p.pd_max}W (reference only — not enforced in simulation)`);
    out += `.SUBCKT ${name} C G E\n`;
    out += `* IGBT 近似模型：NMOS 开关、Vce(sat) 压降偏置和续流二极管\n`;
    out += `* 电压源近似表示 Vce(sat) 的膝点压降偏置\n`;
    out += `M1 C G 10 E NMOS_${name} W=1u L=1u\n`;
    out += `* Vsat 表示内部双极结的近似压降（约为 Vce_sat 的 50%）。\n`;
    out += `* 其余压降由 MOSFET 通道承担。\n`;
    out += `Vsat 10 E DC ${(vceSat * 0.5).toFixed(3)}\n`;
    if (cies > 0 && cres > 0) {
      const cgs_est = cies - cres;
      out += `Cge G E ${formatSI(cgs_est > 0 ? cgs_est : cies)}\n`;
      logs.push(`✓ Cge ≈ Cies-Cres = ${formatSI(cgs_est)}F`);
    }
    if (cres > 0) {
      out += `Cgc G C ${formatSI(cres)}\n`;
      logs.push(`✓ Cgc = Cres = ${formatSI(cres)}F`);
    }
    if (coes > 0 && cres > 0) {
      const cce = coes - cres;
      if (cce > 0) {
        out += `Cce C E ${formatSI(cce)}\n`;
      }
    }
    const tt_fwd = tf > 0 ? tf / 2.4 : 0;
    const fwdP = [`Is=1.0000e-14`, `BV=${vceMax.toFixed(1)}`];
    if (tt_fwd > 0) {
      fwdP.push(`TT=${formatSci(tt_fwd)}`);
      logs.push(`✓ Freewheeling diode TT ≈ Fall Time/2.4 = ${formatSI(tt_fwd)}s`);
    }
    out += `Dfwd E C D_${name}\n`;
    out += `.ENDS ${name}\n\n`;
    out += `.MODEL NMOS_${name} NMOS (LEVEL=3 VTO=${vth.toFixed(3)} KP=${formatSci(
      kp
    )} LAMBDA=0.01)\n`;
    out += `.MODEL D_${name} D (${fwdP.join(" ")})\n`;
    out += `* 说明：精确 IGBT 仿真请使用制造商提供的 SPICE 模型。\n`;
    out += `* 使用示例： X1 collector gate emitter ${name}\n`;
    return [hdr + out, logs];
  }

  function genSCR(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "SCR / Thyristor");
    let out = "";
    const vt = parseFloat(p.vt) || 1.0;
    const rs = parseSI(p.rs) || 0.025;
    const vdrm = parseFloat(p.vdrm) || 400;
    const ih = parseSI(p.ih) || 3e-3;
    const name = sanitizeName(pn) || "SCR_MODEL";
    const itest = parseSI(p.it_avg) || 1.0;
    const [isDerived, isLog] = diodeIs(Math.max(0.05, vt / 2), itest, 1.0);
    logs.push(`✓ Vt(on) = ${vt}V → per-junction ${isLog}`);
    logs.push(`✓ Rs(on) = ${formatSI(rs)}Ω (series slope resistance)`);
    logs.push(
      `ℹ VDRM = ${vdrm}V, Ih = ${formatSI(
        ih
      )}A (reference only — this simplified 2-transistor latch is not calibrated to reproduce exact blocking/holding thresholds; verify against manufacturer model if these matter for your simulation)`
    );
    if (p.il) logs.push(`ℹ Latching current = ${p.il}A (reference only — not modelled)`);
    if (p.itsm)
      logs.push(
        `ℹ Surge current (8.3ms) = ${p.itsm}A (reference only — not enforced in simulation)`
      );
    out += `.SUBCKT ${name} A G K\n`;
    out += `* PNPN 双晶体管晶闸管模型\n`;
    out += `* NPN（N1-P2-N2）：集电极=net1（N1），基极=net2（P2），发射极=K（N2）\n`;
    out += `* PNP（P1-N1-P2）：集电极=net2（P2），基极=net1（N1），发射极=net3（P1 经 Rser）\n`;
    out += `* 交叉耦合：NPN.C=PNP.B=net1；PNP.C=NPN.B=net2，形成锁存\n`;
    out += `* Rser 与阳极串联，表示通态斜率电阻\n`;
    out += `Rser A net3 ${formatSI(rs)}\n`;
    out += `Q_NPN net1 net2 K NPN_${name}\n`;
    out += `Q_PNP net2 net1 net3 PNP_${name}\n`;
    out += `* 门极电阻将触发信号耦合到 P2 节点；Rgk 提供静止时的门极下拉\n`;
    out += `Rg G net2 100\n`;
    out += `Rgk net2 K 10k\n`;
    out += `.ENDS ${name}\n\n`;
    out += `.MODEL NPN_${name} NPN (BF=20.00 IS=${formatSci(
      isDerived
    )} BR=2.00 CJC=5.0000e-11 CJE=5.0000e-11 TF=5.0000e-09)\n`;
    out += `.MODEL PNP_${name} PNP (BF=20.00 IS=${formatSci(
      isDerived
    )} BR=2.00 CJC=5.0000e-11 CJE=5.0000e-11 TF=5.0000e-09)\n`;
    out += `* 说明：精确晶闸管仿真请使用制造商提供的 SPICE 模型。\n`;
    out += `* 使用示例： X1 anode gate cathode ${name}\n`;
    return [hdr + out, logs];
  }

  function genTRIAC(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "TRIAC");
    let out = "";
    const vt = parseFloat(p.vt) || 1.15;
    const rs = parseSI(p.rs) || 0.018;
    const vdrm = parseFloat(p.vdrm) || 600;
    const ih = parseSI(p.ih) || 0;
    const name = sanitizeName(pn) || "TRIAC_MODEL";
    const halfName = `${name}_HALF`;
    const itest = parseSI(p.it_rms) || 1.0;
    const [isDerived, isLog] = diodeIs(Math.max(0.05, vt / 2), itest, 1.0);
    logs.push(`✓ Vt(on) = ${vt}V → per-junction ${isLog}`);
    logs.push(`✓ Rs(on) = ${formatSI(rs)}Ω (series slope resistance)`);
    logs.push(
      `ℹ VDRM = ${vdrm}V${
        ih > 0 ? `, Ih = ${formatSI(ih)}A` : ""
      } (reference only — this simplified 2-transistor latch is not calibrated to reproduce exact blocking/holding thresholds; verify against manufacturer model if these matter for your simulation)`
    );
    if (p.il) logs.push(`ℹ Latching current = ${p.il}A (reference only — not modelled)`);
    out += `.SUBCKT ${name} MT1 G MT2\n`;
    out += `* 双向晶闸管由两个反向并联的半波 SCR 子电路组成\n`;
    out += `X_SCR1 MT2 G MT1 ${halfName}\n`;
    out += `X_SCR2 MT1 G MT2 ${halfName}\n`;
    out += `.ENDS ${name}\n\n`;
    out += `.SUBCKT ${halfName} A G K\n`;
    out += `* 半波 SCR：PNPN 双晶体管结构，与单向 SCR 的连接方式相同\n`;
    out += `* NPN：集电极=net1（N1），基极=net2（P2），发射极=K；PNP：集电极=net2（P2），基极=net1（N1），发射极=net3\n`;
    out += `Rser A net3 ${formatSI(rs)}\n`;
    out += `Q_NPN net1 net2 K NPN_TR_${name}\n`;
    out += `Q_PNP net2 net1 net3 PNP_TR_${name}\n`;
    out += `Rg G net2 100\n`;
    out += `Rgk net2 K 10k\n`;
    out += `.ENDS ${halfName}\n\n`;
    out += `.MODEL NPN_TR_${name} NPN (BF=20.00 IS=${formatSci(
      isDerived
    )} BR=2.00 CJC=5.0000e-11 CJE=5.0000e-11 TF=5.0000e-09)\n`;
    out += `.MODEL PNP_TR_${name} PNP (BF=20.00 IS=${formatSci(
      isDerived
    )} BR=2.00 CJC=5.0000e-11 CJE=5.0000e-11 TF=5.0000e-09)\n`;
    out += `* 使用示例： X1 MT1 gate MT2 ${name}\n`;
    return [hdr + out, logs];
  }

  function genGaNFET(p, pn, mfr, level = 3) {
    const [spice, logs] = genMosfet(p, pn, mfr, "N-Channel", level);
    const annotated =
      spice.replace(`* Level 3 MOSFET 子电路`, `* Level 3 氮化镓场效应管子电路`) +
      `* GaN 说明：eGaN 不具有 PN 体二极管；当前模型仍复用 MOSFET 结构，\n` +
      `* 包含附加二极管，未独立建立真实的第三象限导通模型，请对照数据手册验证。\n`;
    return [annotated, logs];
  }

  function genSiCMosfet(p, pn, mfr, level = 3) {
    const [spice, logs] = genMosfet(p, pn, mfr, "N-Channel", level);
    if (p.tj_max)
      logs.push(
        `ℹ Tj(max) = ${p.tj_max}°C (reference only — no thermal network in this model)`
      );
    const annotated =
      spice.replace(`* Level 3 MOSFET 子电路`, `* Level 3 碳化硅 MOSFET 子电路`) +
      `* SiC 体二极管：Vf 通常较高，可达 2.5–4 V；具体值以数据手册为准。\n` +
      `* 请在体二极管参数页填写与数据手册对应的正向压降 Vf。\n`;
    return [annotated, logs];
  }

  function genVaristor(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "Varistor (MOV)");
    let out = "";
    const vnom = parseFloat(p.vnom) || 369;
    const vcl = parseFloat(p.vcl) || 710;
    const icl = parseSI(p.icl) || 100;
    const alphaIn = parseFloat(p.alpha);
    const alpha = alphaIn > 0 ? alphaIn : 40;
    const cap = parseSI(p.c);
    logs.push(`✓ Vnom = ${vnom}V（1mA 参考）, Vcl = ${vcl}V @ ${formatSI(icl)}A, α = ${alpha}`);
    // 幂律 + 泄漏支路：Bmov 为对称幂律电流，Rleak 使 Vnom 处漏电流约 1mA；
    // 幂律项按钳位点标定：I_pow(Vcl) = Icl − Vcl/Rleak。
    const iLeakAtVnom = 1e-3;
    const rLeak = vnom / iLeakAtVnom;
    const gLeak = 1 / rLeak;
    const iclPow = Math.max(0, icl - gLeak * vcl);
    const kVal = iclPow / Math.pow(vcl, alpha);
    const iAtVnom = iclPow * Math.pow(vnom / vcl, alpha) + gLeak * vnom;
    const iAtVcl = iclPow * Math.pow(vcl / vcl, alpha) + gLeak * vcl;
    logs.push(
      `✓ 幂律 I = sgn(V)·[I_ref·pow(|V|/Vcl, α)] + V/Rleak：I_ref = Icl − Vcl/Rleak = ${formatSI(
        iclPow
      )}A，k = I_ref/pow(Vcl, α) = ${kVal.toExponential(3)} A/V**α，Rleak = ${formatSI(rLeak)}Ω`
    );
    logs.push(
      `✓ 复核：I(${vnom}V) ≈ ${formatSI(iAtVnom)}A（Vnom 定义点 1mA），I(${vcl}V) = ${formatSI(
        iAtVcl
      )}A（目标 ${formatSI(icl)}A）`
    );
    if (p.vac)
      logs.push(`ℹ AC voltage rating = ${p.vac}V RMS (reference only — not enforced in simulation)`);
    if (p.energy)
      logs.push(`ℹ Energy rating = ${p.energy}J (reference only — not enforced in simulation)`);
    const name = sanitizeName(pn) || "MOV";
    out += `.SUBCKT ${name} 1 2\n`;
    out += `* 压敏电阻 MOV 行为模型：对称幂律 + 泄漏支路\n`;
    out += `* I(V) = sgn(V)·I_ref·pow(|V|/Vcl, α) + V/Rleak，α=${alpha}；I_ref 对应钳位点 (${vcl}V, ${formatSI(
      icl
    )}A)，Rleak 使 ${vnom}V 时漏电流约 1mA\n`;
    out += `Bmov 1 2 I=sgn(V(1,2))*${iclPow.toExponential(4)}*pow(abs(V(1,2))/${vcl.toFixed(
      3
    )},${alpha.toFixed(3)})\n`;
    out += `Rleak 1 2 ${formatSI(rLeak)}\n`;
    if (cap > 0) {
      out += `Cpar 1 2 ${formatSI(cap)}\n`;
      logs.push(`✓ C = ${formatSI(cap)}F (parallel)`);
    }
    out += `.ENDS ${name}\n`;
    out += `* 说明：单段幂律只保证 Vnom@1mA 与 Vcl@Icl 两个标定点；真实 MOV 动态响应、\n`;
    out += `* 能量吸收与老化未建模，精确浪涌仿真请使用制造商行为模型或实测 I-V 曲线拟合。\n`;
    out += `* 使用示例： X1 line neutral ${name}\n`;
    return [hdr + out, logs];
  }

  function genThermistor(p, pn, mfr, type = "NTC") {
    const logs = [],
      hdr = getHeader(pn, mfr, `Thermistor (${type})`);
    let out = "";
    const r25 = parseSI(p.r25) || 10e3;
    const bConst = parseFloat(p.b) || 3950;
    logs.push(`✓ R(25°C) = ${formatSI(r25)}Ω`);
    const name = sanitizeName(pn) || (type === "NTC" ? "NTC_THERM" : "PTC_THERM");
    out += `* ${type} 热敏电阻\n`;
    out += `* NTC 的 Beta 近似关系：R(T)=R25*exp(B*(1/T-1/298.15))；PTC 使用下方独立公式\n`;
    out += `* NTC 公式中的 T 使用开尔文；可用 .STEP TEMP 扫描摄氏环境温度\n`;
    out += `.SUBCKT ${name} 1 2\n`;
    if (type === "NTC") {
      logs.push(`✓ B = ${bConst}K`);
      out += `* NTC 公式： R = R25 × exp(B × (1/(T_K) − 1/298.15))\n`;
      out += `Rntc 1 2 {${r25.toExponential(4)}*exp(${bConst}*(1/(temp+273.15)-1/298.15))}\n`;
      const r0 = r25 * Math.exp(bConst * (1 / 273.15 - 1 / 298.15));
      const r100 = r25 * Math.exp(bConst * (1 / 373.15 - 1 / 298.15));
      logs.push(
        `ℹ R(0°C) = ${formatSI(r0)}Ω, R(25°C) = ${formatSI(r25)}Ω, R(100°C) = ${formatSI(
          r100
        )}Ω`
      );
      if (p.tol)
        logs.push(
          `ℹ Tolerance = ±${p.tol}% (reference only — this model uses the exact R25/B values, not a distribution)`
        );
    } else {
      const rmin = parseSI(p.rmin) || 60;
      const tc = parseFloat(p.tc) || 120;
      logs.push(`✓ Trip/Curie temp ≈ ${tc}°C`);
      const k = 0.5;
      out += `* PTC 指数上升近似： R = R25 × (1 + exp(k×(T − Tc)))\n`;
      out += `* 在 Tc 时 R=2×R25；上升系数 k=${k}；约增加 1000 倍所需的温升（相对 Tc）为 ${Math.round(
        Math.log(999) / k
      )}°C\n`;
      out += `Rptc 1 2 {${r25.toExponential(4)}*(1+exp((temp-${tc})*${k}))}\n`;
      const r_below = r25 * (1 + Math.exp((tc - 40 - tc) * k));
      const r_at_tc = r25 * (1 + Math.exp(0));
      const r_above = r25 * (1 + Math.exp((tc + 20 - tc) * k));
      logs.push(
        `ℹ R(Tc−40°C) = ${formatSI(r_below)}Ω ≈ R25, R(Tc) = ${formatSI(
          r_at_tc
        )}Ω, R(Tc+20°C) = ${formatSI(r_above)}Ω`
      );
      logs.push(
        `ℹ Rmin (datasheet) = ${formatSI(
          rmin
        )}Ω (reference only — real PPTC devices dip slightly below R25 before tripping; this single-family sigmoid anchors on R25 instead and doesn't reproduce that pre-trip dip)`
      );
    }
    out += `.ENDS ${name}\n`;
    out += `* 使用示例： X1 1 2 ${name}\n`;
    out += `* 温度扫描示例： .STEP TEMP -40 125 5\n`;
    return [hdr + out, logs];
  }

  function genOpamp(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "Op-Amp");
    let out = "";
    const avol_db = parseFloat(p.avol) || 100;
    const gbw = parseSI(p.gbw) || 1e6;
    const sr = parseFloat(p.sr) || 0.5;
    const vos = parseSI(p.vos) || 0;
    const ib = parseSI(p.ib) || 0;
    const rout = parseSI(p.rout) || 50;
    const avol = Math.pow(10, avol_db / 20);
    const fp = gbw / avol;
    const cp_val = 1 / (2 * Math.PI * fp * 1e6);
    logs.push(`✓ Avol = ${avol_db}dB = ${avol.toExponential(2)} V/V`);
    logs.push(`✓ GBW = ${(gbw / 1e6).toFixed(3)}MHz, fp = ${fp.toFixed(3)}Hz`);
    logs.push(`✓ Slew rate = ${sr}V/µs`);
    const name = sanitizeName(pn) || "OPAMP";
    out += `.SUBCKT ${name} INP INN VCC VEE OUT\n`;
    out += `* Boyle 风格运算放大器宏模型\n`;
    out += `* --- 输入失调电压源 ---\n`;
    if (vos > 0) {
      out += `Vos INP_int INP DC ${vos.toExponential(4)}\n`;
      logs.push(`✓ Vos = ${(vos * 1e3).toFixed(2)}mV`);
    }
    const inP = vos > 0 ? "INP_int" : "INP";
    out += `* --- 差分输入电阻（接在 Vos 节点之后）---\n`;
    out += `Rin ${inP} INN 2Meg\n`;
    if (ib > 0) {
      out += `Ib1 ${inP} 0 DC ${(ib / 2).toExponential(4)}\n`;
      out += `Ib2 INN 0 DC ${(ib / 2).toExponential(4)}\n`;
      logs.push(`✓ Ib = ${(ib * 1e9).toFixed(1)}nA`);
    }
    out += `* --- 跨导级（单一高阻节点，含主极点积分电容；DC 开环增益 = gm×Rp = Avol）---\n`;
    const sr_vs = sr * 1e6;
    const gm_val = avol / 1e6; // Rp=1Meg → gm·Rp = avol
    const i_sr = sr_vs * cp_val;
    out += `* gm = Avol / Rp = ${gm_val.toExponential(4)} A/V；Rp=1Meg 与 Cp 构成主极点 fp = ${fp.toFixed(3)}Hz\n`;
    out += `* B 源将节点电流限制在 ±SR·Cp = ±${i_sr.toExponential(3)}A → 该节点压摆率 = ${sr}V/µs，后级无再放大\n`;
    out += `Bgm 0 MID I=min(max(${gm_val.toExponential(4)}*(V(${inP})-V(INN)),${(-i_sr).toExponential(
      4
    )}),${i_sr.toExponential(4)})\n`;
    out += `Rp MID 0 1Meg\n`;
    out += `Cp MID 0 ${cp_val.toExponential(4)}\n`;
    logs.push(
      `✓ SR = ${sr}V/µs → I_slew = SR·Cp = ${i_sr.toExponential(3)}A（限流直接作用在输出高阻节点，输出压摆率 = ${sr}V/µs）`
    );
    out += `* --- 输出级 ---\n`;
    out += `Rout MID OUT ${formatSci(rout)}\n`;
    out += `* --- 供电连接：VCC、VEE 接入钳位与高阻支路 ---\n`;
    out += `* Rcm 为供电引脚提供高阻连接；钳位二极管限制输出电压范围\n`;
    out += `Rcm VCC VEE 100G\n`;
    out += `D_clampH OUT VCC D_CL_${name}\n`;
    out += `D_clampL VEE OUT D_CL_${name}\n`;
    out += `.ENDS ${name}\n\n`;
    out += `* 钳位用 LTspice 理想二极管模型（Ron/Roff/Vfwd/Epsilon，导通过渡连续、避免极小 N 带来的收敛风险）\n`;
    out += `.MODEL D_CL_${name} D (Ron=1u Roff=1G Vfwd=0 Epsilon=1m)\n`;
    const cmrr = parseFloat(p.cmrr);
    const psrr = parseFloat(p.psrr);
    if (cmrr > 0)
      logs.push(`ℹ CMRR = ${cmrr}dB (reference only — not modelled in this macromodel)`);
    if (psrr > 0)
      logs.push(`ℹ PSRR = ${psrr}dB (reference only — not modelled in this macromodel)`);
    if (p.vcc)
      logs.push(
        `ℹ Vcc = ${p.vcc}V (reference — output clamps near the VCC pin's actual simulated voltage, not a fixed value)`
      );
    if (p.vee)
      logs.push(
        `ℹ Vee = ${p.vee}V (reference — output clamps near the VEE pin's actual simulated voltage, not a fixed value)`
      );
    if (p.voh)
      logs.push(
        `ℹ Voh = ${p.voh}V (reference only — not separately enforced beyond the VCC clamp)`
      );
    if (p.vol)
      logs.push(
        `ℹ Vol = ${p.vol}V (reference only — not separately enforced beyond the VEE clamp)`
      );
    out += `* 使用示例： X1 INP INN VCC VEE OUT ${name}\n`;
    return [hdr + out, logs];
  }

  function genComparator(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "Comparator");
    let out = "";
    const avol_db = parseFloat(p.avol) || 100;
    const rout = parseSI(p.rout) || 200;
    const tpd = parseSI(p.tpd) || 1.3e-6;
    const vos = parseSI(p.vos) || 0;
    const avol = Math.pow(10, avol_db / 20);
    const fbw = 0.35 / tpd;
    const cp_val = 1 / (2 * Math.PI * fbw * 1e6);
    logs.push(`✓ Avol = ${avol_db}dB = ${avol.toExponential(2)} V/V`);
    logs.push(`✓ tpd = ${(tpd * 1e6).toFixed(2)}µs → fbw ≈ ${(fbw / 1e6).toFixed(3)}MHz`);
    logs.push(`✓ Rout = ${formatSI(rout)}Ω (open-drain output)`);
    const name = sanitizeName(pn) || "COMP";
    const ib_comp = parseSI(p.ib) || 0;
    out += `.SUBCKT ${name} INP INN VCC GND OUT\n`;
    out += `* 比较器宏模型：输出结构近似开漏，但没有真正的高阻关闭状态\n`;
    out += `* --- 输入失调电压（接在 Rin 之前，施加于差分输入端）---\n`;
    if (vos > 0) {
      out += `Vos INP_int INP DC ${vos.toExponential(4)}\n`;
      logs.push(`✓ Vos = ${(vos * 1e3).toFixed(2)}mV`);
    }
    const inP = vos > 0 ? "INP_int" : "INP";
    out += `Rin ${inP} INN 1Meg\n`;
    if (ib_comp > 0) {
      out += `Ib1 ${inP} 0 DC ${(ib_comp / 2).toExponential(4)}\n`;
      out += `Ib2 INN 0 DC ${(ib_comp / 2).toExponential(4)}\n`;
      logs.push(`✓ Ib = ${(ib_comp * 1e9).toFixed(1)}nA`);
    }
    out += `* --- 跨导与增益级 ---\n`;
    out += `Gm 0 MID ${inP} INN 1.0000e-03\n`;
    out += `Rp MID 0 1Meg\n`;
    out += `Cp MID 0 ${cp_val.toExponential(4)}\n`;
    out += `Egain 8 0 MID 0 ${(avol / 1000).toExponential(4)}\n`;
    out += `* --- 开漏近似输出级 ---\n`;
    out += `* 当 INP > INN 时：输出为高电平，通过 D_oh 接近 VCC\n`;
    out += `* 当 INP < INN 时：输出为低电平，通过 D_ol 接近 GND\n`;
    out += `* 说明：即使没有外部上拉，D_oh、D_ol 及内部驱动路径也会影响输出。\n`;
    out += `* 该结构仅近似开漏行为，与真实开漏输出不同：\n`;
    out += `* OUT 不会真正进入高阻状态；如需高阻关闭或线与连接，\n`;
    out += `* 应修改输出级，不能仅靠添加上拉电阻实现。\n`;
    out += `Rout 8 9 ${formatSci(rout)}\n`;
    out += `* 将节点 9 钳位到供电电压范围附近\n`;
    out += `D_oh 9 VCC D_OD_${name}\n`;
    out += `D_ol GND 9 D_OD_${name}\n`;
    out += `* 通过零伏电压源将节点 9 连接到 OUT\n`;
    out += `Vod 9 OUT DC 0\n`;
    out += `* 供电引脚通过高阻支路连接，减少浮空问题\n`;
    out += `Rcm VCC GND 100G\n`;
    out += `.ENDS ${name}\n\n`;
    out += `* 钳位用 LTspice 理想二极管模型（Ron/Roff/Vfwd/Epsilon，替代极小 N 的 PN 结近似）\n`;
    out += `.MODEL D_OD_${name} D (Ron=1u Roff=1G Vfwd=0 Epsilon=1m)\n`;
    if (p.vcc)
      logs.push(
        `ℹ Vcc = ${p.vcc}V (reference — open-drain output rides on whatever VCC/pull-up you wire externally, not a fixed value)`
      );
    if (p.voh)
      logs.push(
        `ℹ Voh = ${p.voh}V (reference only — determined by your external pull-up, not enforced here)`
      );
    if (p.vol)
      logs.push(
        `ℹ Vol = ${p.vol}V (reference only — not separately enforced beyond the GND clamp)`
      );
    out += `* 使用示例： X1 INP INN VCC GND OUT ${name}\n`;
    out += `* 可选外部上拉（不会使当前内部输出级变成高阻）： R_pull VCC OUT 10k\n`;
    return [hdr + out, logs];
  }

  function genLDO(p, pn, mfr) {
    const logs = [],
      hdr = getHeader(pn, mfr, "LDO Regulator");
    let out = "";
    const vout = parseFloat(p.vout) || 3.3;
    const vdo = parseSI(p.vdo) || 0.3;
    const iq = parseSI(p.iq) || 50e-6;
    const psrr = parseFloat(p.psrr) || 0;
    const imax = parseSI(p.iout_max) || 1.0;
    const vthMag = Math.max(0.5, vdo * 0.5);
    const vto_ldo = -vthMag;
    const kp_ldo = (2 * imax) / (vdo * vdo);
    const vgsMax = vdo + vthMag;
    const lambda_ldo = 0.02; // 沟道长度调制系数：让饱和区电流随 Vsd 微增，保证满载压差边界可启动并收敛
    logs.push(`✓ Vout = ${vout}V`);
    logs.push(`✓ Vdropout = ${(vdo * 1e3).toFixed(1)}mV @ ${formatSI(imax)}A`);
    logs.push(`✓ Iq = ${(iq * 1e6).toFixed(1)}µA`);
    if (psrr > 0)
      logs.push(
        `ℹ PSRR = ${psrr}dB (reference only — not modelled; this is a single-pole behavioral model with no ripple-rejection network)`
      );
    const vref = 1.25;
    const rfb2 = 100e3;
    const rfb1 = rfb2 * (vout / vref - 1);
    let rfb1_val;
    if (vout <= vref) {
      logs.push(
        `⚠ Vout (${vout}V) ≤ internal Vref (${vref}V). Model will short Rfb1 to 0; output set by error amp. Consider a different Vref or a resistor-programmable architecture.`
      );
      rfb1_val = 1.0;
    } else {
      rfb1_val = rfb1;
    }
    const name = sanitizeName(pn) || "LDO";
    out += `.SUBCKT ${name} IN OUT GND\n`;
    out += `* LDO 行为模型：基准电压、误差放大器和 PMOS 调整管\n`;
    out += `* 输出电压关系：Vout = Vref × (1 + Rfb1/Rfb2) = ${vref}V × (1 + ${rfb1_val.toExponential(
      3
    )}/${rfb2.toExponential(3)}) = ${vout}V\n`;
    out += `* --- 固定基准电压 ---\n`;
    out += `Vref 1 GND DC ${vref.toFixed(4)}\n`;
    out += `* --- 反馈分压器（稳压时节点 2 的 Vfb 接近 Vref）---\n`;
    out += `Rfb1 OUT 2 ${rfb1_val.toExponential(4)}\n`;
    out += `Rfb2 2 GND ${rfb2.toExponential(4)}\n`;
    out += `* --- 误差放大器（跨导 10 mA/V，驱动 PMOS 栅极节点 3）---\n`;
    out += `* 反馈极性：Vref>Vfb → 从节点 3 抽取电流 → V(3) 下降 → Vgs 更负 → PMOS 导通增强 → Vout 上升\n`;
    out += `Gea 0 3 2 1 1.0000e-02\n`;
    out += `Rea 3 0 1Meg\n`;
    out += `Cea 3 0 10n\n`;
    out += `* --- 栅极驱动钳位：Vsg = V(IN)−V(3) ≤ Vdo+|Vth| = ${vgsMax.toFixed(
      3
    )}V ---\n`;
    out += `* 限制误差放大器输出范围：V(IN)−${vgsMax.toFixed(
      3
    )}V ≤ V(3) ≤ V(IN)，避免节点 3 摆到非物理电压；\n`;
    out += `* 满载时 Vov=Vdo、Vsd=Vdo 给出 I = KP·Vdo²/2 = Iout_max，压差 Vdo 因此真正约束输出。\n`;
    out += `Vgmax IN 6 DC ${vgsMax.toFixed(4)}\n`;
    out += `DclampL 6 3 DCL_${name}\n`;
    out += `DclampH 3 IN DCL_${name}\n`;
    out += `* --- PMOS 调整管（W=100u、L=100u，W/L=1，与 KP 推导假设一致）---\n`;
    out += `* 栅极=节点 3（误差放大器输出），源极=IN，漏极=OUT，体极=IN\n`;
    out += `M1 OUT 3 IN IN PMOS_LDO_${name} W=100u L=100u\n`;
    out += `* --- 静态电流支路 ---\n`;
    out += `Iq IN GND DC ${iq.toExponential(4)}\n`;
    out += `.ENDS ${name}\n\n`;
    out += `.MODEL PMOS_LDO_${name} PMOS (LEVEL=1 VTO=${vto_ldo.toFixed(
      4
    )} KP=${formatSci(kp_ldo)} LAMBDA=${lambda_ldo.toFixed(2)})\n`;
    out += `* 钳位用 LTspice 理想二极管模型（Ron=1m Roff=1G Vfwd=0 Epsilon=10m，无陡峭 PN 结指数）\n`;
    out += `.MODEL DCL_${name} D (Ron=1m Roff=1G Vfwd=0 Epsilon=10m)\n`;
    logs.push(
      `✓ PMOS VTO = ${vto_ldo.toFixed(4)}V, KP = 2×${formatSI(imax)}A / (${(
        vdo * 1e3
      ).toFixed(0)}mV)² = ${formatSI(kp_ldo)} A/V², LAMBDA = ${lambda_ldo.toFixed(2)} V⁻¹`
    );
    logs.push(
      `✓ 栅极钳位：Vsg,max = Vdo+|Vth| = ${vgsMax.toFixed(
        3
      )}V（节点 3 下限 V(IN)−${vgsMax.toFixed(3)}V；理想二极管钳位，饱和区含 LAMBDA 保证满载可启动）`
    );
    out += `* 稳定性与输出电容及 ESR 有关；当前简化模型不能代替真实环路稳定性验证。\n`;
    if (p.esr_min || p.esr_max)
      logs.push(
        `ℹ Stable output-cap ESR window: ${p.esr_min || "?"}Ω–${
          p.esr_max || "?"
        }Ω (reference only — this single-pole model has no loop-gain/phase-margin network, so instability from ESR outside this window is not reproduced; verify with the manufacturer's model if loop stability matters)`
      );
    if (p.vout_acc)
      logs.push(
        `ℹ Output accuracy = ±${p.vout_acc}% (reference only — Vout above is exact/nominal, not a distribution)`
      );
    if (p.vin_max)
      logs.push(`ℹ Vin(max) = ${p.vin_max}V (reference only — not enforced in simulation)`);
    out += `* 使用示例： X1 IN OUT GND ${name}\n`;
    return [hdr + out, logs];
  }

  const GENERATOR_REGISTRY = Object.freeze({
    Resistor: { generate: genResistor },
    "Capacitor (Ceramic)": { generate: genCapacitor, family: "Ceramic" },
    "Capacitor (Electrolytic)": { generate: genCapacitor, family: "Electrolytic" },
    "Capacitor (Film)": { generate: genCapacitor, family: "Film" },
    Inductor: { generate: genInductor },
    "Ferrite Bead": { generate: genFerriteBead },
    "Crystal (XTAL)": { generate: genCrystal },
    "Varistor (MOV)": { generate: genVaristor },
    "Thermistor (NTC)": { generate: genThermistor, family: "NTC" },
    "Thermistor (PTC)": { generate: genThermistor, family: "PTC" },
    "Diode (Signal)": { generate: genDiode, family: "Signal" },
    "Diode (Schottky)": { generate: genDiode, family: "Schottky" },
    "Diode (Zener)": { generate: genDiode, family: "Zener" },
    "TVS Diode": { generate: genDiode, family: "TVS Diode" },
    "Rectifier Diode": { generate: genDiode, family: "Rectifier" },
    LED: { generate: genDiode, family: "LED" },
    Photodiode: { generate: genDiode, family: "Photodiode" },
    "BJT (NPN)": { generate: genBJT, family: "NPN" },
    "BJT (PNP)": { generate: genBJT, family: "PNP" },
    "MOSFET (N-Channel)": { generate: genMosfet, family: "N-Channel", usesLevel: true },
    "MOSFET (P-Channel)": { generate: genMosfet, family: "P-Channel", usesLevel: true },
    IGBT: { generate: genIGBT },
    "SCR / Thyristor": { generate: genSCR },
    TRIAC: { generate: genTRIAC },
    "GaN FET": { generate: genGaNFET, usesLevel: true },
    "SiC MOSFET": { generate: genSiCMosfet, usesLevel: true },
    "Op-Amp": { generate: genOpamp },
    Comparator: { generate: genComparator },
    "LDO Regulator": { generate: genLDO },
  });

  function routeGenerate(comp, params, pn, mfr, level) {
    const entry =
      GENERATOR_REGISTRY[comp] ||
      (comp.includes("Capacitor")
        ? {
            generate: genCapacitor,
            family: comp.replace("Capacitor ", "").replace(/[()]/g, "").trim(),
          }
        : null);
    if (!entry) return [`* 器件 "${tr(comp)}" 的模型暂未实现\n`, ["⚠ Not yet implemented"]];
    const args = [params, pn, mfr];
    if (entry.family !== undefined) args.push(entry.family);
    if (entry.usesLevel) args.push(level);
    const [spice, logs] = entry.generate(...args);
    // 输入单位易误读（大写 M/F）：在日志顶部给出显式提示，不静默按 LTspice 语义吞掉
    const warnings = [];
    for (const value of Object.values(params || {})) {
      if (typeof value !== "string") continue;
      const note = Units.notes(value);
      if (note && !warnings.includes(note)) warnings.push(note);
    }
    if (!warnings.length) return [spice, logs];
    return [spice, [...warnings.map((n) => `⚠ 单位提示：${n}`), ...logs]];
  }

  const EXAMPLES = {
    Resistor: {
      part_number: "RC0402FR-0710KL",
      manufacturer: "Yageo",
      resistance: "10k",
      tc1: "100",
      tc2: "0",
      vc: "10",
      ls: "1n",
      cp: "0.1p",
      pwr: "0.063",
      vmax: "50",
    },
    "Capacitor (Ceramic)": {
      part_number: "GRM188R71H104KA93D",
      manufacturer: "Murata",
      cap: "100n",
      dielectric: "X7R",
      tcc: "15",
      vcoeff: "20",
      esr: "100m",
      esl: "800p",
      srf: "55Meg",
      vrated: "50",
    },
    "Capacitor (Electrolytic)": {
      part_number: "UKW1H102MHD",
      manufacturer: "Nichicon",
      cap: "1000u",
      esr: "55m",
      esl: "20n",
      leakage: "50u",
      vrated: "50",
      ripple: "1.34",
    },
    "Capacitor (Film)": {
      part_number: "MKS2B034701A00KSSD",
      manufacturer: "WIMA",
      cap: "470n",
      tcc: "200",
      esr: "10m",
      esl: "5n",
      srf: "10Meg",
      vrated: "63",
    },
    Inductor: {
      part_number: "LQH32CN100K23L",
      manufacturer: "Murata",
      l: "10u",
      dcr: "52m",
      q: "35",
      q_freq: "796k",
      srf: "27Meg",
      isat: "1.2",
      irms: "1.0",
    },
    "Ferrite Bead": {
      part_number: "BLM21PG601SN1D",
      manufacturer: "Murata",
      z100: "600",
      dcr: "300m",
      r100: "500",
      x100: "330",
      imax: "3.0",
      vrated: "50",
    },
    "Crystal (XTAL)": {
      part_number: "ABM8-8.000MHZ-B2-T",
      manufacturer: "Abracon",
      fs: "8Meg",
      fp: "8.002Meg",
      rs: "50",
      q: "80000",
      co: "4p",
    },
    "Varistor (MOV)": {
      part_number: "V14E275P",
      manufacturer: "Littelfuse",
      vnom: "369",
      vcl: "710",
      icl: "100",
      alpha: "40",
      c: "180p",
      vac: "275",
      energy: "40",
    },
    "Thermistor (NTC)": {
      part_number: "NTCLE100E3103JB0",
      manufacturer: "Vishay",
      r25: "10k",
      b: "3977",
      tol: "5",
    },
    "Thermistor (PTC)": {
      part_number: "PTGL05AS101B2B51B0",
      manufacturer: "Murata",
      r25: "100",
      rmin: "60",
      tc: "120",
    },
    "Diode (Signal)": {
      part_number: "1N4148",
      manufacturer: "Vishay",
      is: "2.52e-9",
      n: "1.752",
      rs: "0.568",
      vf: "0.72",
      if_test: "10m",
      cjo: "4p",
      vj: "0.6",
      tt: "5.76n",
      bv: "100",
    },
    "Diode (Schottky)": {
      part_number: "BAT54",
      manufacturer: "ONSemi",
      is: "10u",
      n: "1.05",
      rs: "30m",
      vf: "0.32",
      if_test: "100m",
      cjo: "15p",
      vj: "0.42",
      bv: "30",
      vrrm: "30",
    },
    "Diode (Zener)": {
      part_number: "BZX84C5V1",
      manufacturer: "Nexperia",
      bv: "5.1",
      ibv: "5m",
      rs: "40",
      is: "1e-14",
      cjo: "100p",
      vj: "0.6",
      pwr: "0.3",
    },
    "TVS Diode": {
      part_number: "SMBJ12A",
      manufacturer: "Littelfuse",
      bv: "13.3",
      vclamp: "19.9",
      iclamp: "31.1",
      bidirectional: "No",
      c: "100p",
      ppk: "600",
    },
    "Rectifier Diode": {
      part_number: "1N4007",
      manufacturer: "ONSemi",
      is: "7.63e-9",
      n: "1.77",
      rs: "42m",
      vf: "1.1",
      if_test: "1",
      cjo: "26p",
      tt: "5.7u",
      bv: "1000",
      if_max: "1",
    },
    LED: {
      part_number: "HSMG-C190",
      manufacturer: "Broadcom",
      vf: "2.1",
      if_test: "20m",
      n: "1.85",
      rs: "3",
      cjo: "30p",
      if_max: "30m",
      wavelength: "569",
    },
    Photodiode: {
      part_number: "VEMD2000X01",
      manufacturer: "Vishay",
      is: "2n",
      n: "1.0",
      rs: "10",
      responsivity: "0.62",
      cjo: "6p",
      vj: "0.5",
      bv: "60",
      peak_wavelength: "900",
    },
    "BJT (NPN)": {
      part_number: "2N2222A",
      manufacturer: "ONSemi",
      bf: "225",
      is: "1.81e-14",
      vaf: "74.3",
      ikf: "200m",
      nf: "1.0",
      cje: "22p",
      cjc: "8p",
      tf: "350p",
      rc: "0.3",
      re: "0.1",
      rb: "5",
      rth_jc: "83.3",
      vceo: "40",
      ic_max: "0.6",
    },
    "BJT (PNP)": {
      part_number: "2N2907A",
      manufacturer: "ONSemi",
      bf: "200",
      is: "1.5e-14",
      vaf: "50",
      ikf: "100m",
      nf: "1.0",
      cje: "18p",
      cjc: "6p",
      tf: "500p",
      rc: "0.4",
      re: "0.2",
      rb: "10",
      vceo: "-60",
      ic_max: "0.6",
    },
    "MOSFET (N-Channel)": {
      part_number: "IRF540N",
      manufacturer: "Infineon",
      vth: "3.2",
      rdson: "44m",
      vgs_rdson: "10",
      id_rdson: "28",
      lambda: "0.02",
      ciss: "1700p",
      coss: "310p",
      crss: "130p",
      qg: "72n",
      vf: "1.0",
      trr: "110n",
      rth_jc: "1.0",
      rth_cs: "0.5",
      vds_max: "100",
      id_max: "33",
      pd_max: "130",
    },
    "MOSFET (P-Channel)": {
      part_number: "IRF9540N",
      manufacturer: "Infineon",
      vth: "2.8",
      rdson: "117m",
      vgs_rdson: "10",
      id_rdson: "23",
      lambda: "0.02",
      ciss: "1800p",
      coss: "420p",
      crss: "150p",
      vf: "1.0",
      trr: "160n",
      vds_max: "100",
      id_max: "23",
      pd_max: "140",
    },
    IGBT: {
      part_number: "IRG4PC40W",
      manufacturer: "Infineon",
      vth: "5.5",
      vce_sat: "1.85",
      ic_vce: "20",
      vge: "15",
      tf: "50n",
      cies: "1590p",
      coes: "180p",
      cres: "45p",
      vce_max: "600",
      ic_max: "20",
      pd_max: "100",
    },
    "SCR / Thyristor": {
      part_number: "MCR100-8",
      manufacturer: "ONSemi",
      vt: "1.0",
      rs: "25m",
      vdrm: "600",
      ih: "3m",
      il: "5m",
      it_avg: "0.8",
      itsm: "10",
    },
    TRIAC: {
      part_number: "BTA16-600B",
      manufacturer: "STMicroelectronics",
      vt: "1.15",
      rs: "18m",
      vdrm: "600",
      ih: "35m",
      il: "70m",
      it_rms: "16",
    },
    "GaN FET": {
      part_number: "GS61008P",
      manufacturer: "GaN Systems",
      vth: "1.4",
      rdson: "7m",
      vgs_rdson: "6",
      id_rdson: "30",
      lambda: "0.01",
      ciss: "460p",
      coss: "105p",
      crss: "9p",
      vds_max: "100",
      id_max: "30",
    },
    "SiC MOSFET": {
      part_number: "C3M0065090D",
      manufacturer: "Wolfspeed",
      vth: "2.5",
      rdson: "65m",
      vgs_rdson: "20",
      id_rdson: "36",
      lambda: "0.008",
      ciss: "940p",
      coss: "100p",
      crss: "6p",
      vf: "3.7",
      trr: "19n",
      vds_max: "900",
      id_max: "36",
      tj_max: "150",
    },
    "Op-Amp": {
      part_number: "LM358",
      manufacturer: "Texas Instruments",
      avol: "100",
      gbw: "1Meg",
      sr: "0.6",
      vos: "2m",
      ib: "45n",
      rout: "40",
      cmrr: "80",
      psrr: "100",
      vcc: "32",
      vee: "0",
      voh: "30.5",
      vol: "0.05",
    },
    Comparator: {
      part_number: "LM393",
      manufacturer: "Texas Instruments",
      avol: "100",
      tpd: "1.3u",
      vos: "5m",
      ib: "250n",
      rout: "200",
      vcc: "36",
      voh: "36",
      vol: "0.4",
    },
    "LDO Regulator": {
      part_number: "AMS1117-3.3",
      manufacturer: "AMS / Diodes Inc.",
      vout: "3.3",
      vdo: "1.1",
      iq: "5m",
      psrr: "75",
      vout_acc: "1",
      esr_min: "22m",
      esr_max: "2",
      vin_max: "15",
      iout_max: "1",
    },
  };

  const catalog = Object.freeze({
    categories: COMPONENTS,
    parameters: PARAMS,
    examples: EXAMPLES,
  });
  const generators = Object.freeze({
    genResistor,
    genCapacitor,
    genInductor,
    genFerriteBead,
    genCrystal,
    genDiode,
    genMosfet,
    genBJT,
    genIGBT,
    genSCR,
    genTRIAC,
    genGaNFET,
    genSiCMosfet,
    genOpamp,
    genComparator,
    genLDO,
    genVaristor,
    genThermistor,
  });
  return Object.freeze({
    catalog,
    Units,
    registry: GENERATOR_REGISTRY,
    generators,
    ZH,
    LOG_ZH,
    COMPONENTS,
    PARAMS,
    EXAMPLES,
    tr,
    trLog,
    parseSI,
    formatSI,
    formatSci,
    sanitizeName,
    sanitizeFilename,
    sanitizeComment,
    getHeader,
    diodeIs,
    mosfetKP,
    eslFromSRF,
    cpFromSRF,
    crystalParams,
    routeGenerate,
    generate: routeGenerate,
    ...generators,
  });
})();
