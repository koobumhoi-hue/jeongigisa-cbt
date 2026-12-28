// 전기기사 필기 5과목 핵심 이론 카드 + 동적 숫자 변형 문제 생성 엔진
const SUBJECT_NAMES = {
  em: '1과목 · 전자기학',
  power: '2과목 · 전력공학',
  machine: '3과목 · 전기기기',
  circuit: '4과목 · 회로·제어',
  kec: '5과목 · KEC 규정'
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const fmt = (n, digits = 2) => {
  const rounded = Number(Number(n).toFixed(digits));
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
};

function buildNumericChoices(correctVal, rawDistractors, unit = '', digits = 2) {
  const correctStrVal = fmt(correctVal, digits);
  const seen = new Set([correctStrVal]);
  const distractors = [];
  for (const d of rawDistractors) {
    if (!Number.isFinite(d) || d <= 0) continue;
    const s = fmt(d, digits);
    if (!seen.has(s)) {
      seen.add(s);
      distractors.push(s);
    }
    if (distractors.length === 3) break;
  }
  const mults = [0.5, 1.5, 2, 0.75, 1.25, 1.732];
  let idx = 0;
  while (distractors.length < 3) {
    const candidate = fmt(correctVal * mults[idx % mults.length] + (idx > 5 ? idx : 0), digits);
    if (Number(candidate) > 0 && !seen.has(candidate)) {
      seen.add(candidate);
      distractors.push(candidate);
    }
    idx++;
  }
  const suffix = unit ? ` ${unit}` : '';
  const correctFull = `${correctStrVal}${suffix}`;
  const all = shuffle([correctFull, ...distractors.map((v) => `${v}${suffix}`)]);
  return { choices: all, answerIdx: all.indexOf(correctFull) };
}

function buildTextChoices(correctStr, wrongList) {
  const seen = new Set([correctStr]);
  const picked = [];
  for (const w of wrongList) {
    if (!seen.has(w)) {
      seen.add(w);
      picked.push(w);
    }
    if (picked.length === 3) break;
  }
  const all = shuffle([correctStr, ...picked]);
  return { choices: all, answerIdx: all.indexOf(correctStr) };
}

// ============================================================================
// 과목별 이론·공식 카드 & 동적 문제 생성기 (5과목 × 5핵심단원 = 25종 + KEC 1분 OX 12종)
// ============================================================================
const GENERATORS = [
  // ==================== 1. 전자기학 (em) ====================
  {
    id: 'em_coulomb',
    subj: 'em',
    topic: '쿨롱의 법칙과 정전력',
    theoryTitle: '쿨롱의 법칙 (두 점전하 사이의 힘)',
    theoryFormula: 'F = (1 / 4πε₀) × (Q₁·Q₂ / r²) = 9×10⁹ × (Q₁·Q₂ / r²) [N]\n전계의 세기 E = F / Q = 9×10⁹ × (Q / r²) [V/m]',
    theoryDesc: '진공 중 비례상수 1/(4πε₀) ≈ 9×10⁹ 이며, 거리 r의 제곱에 반비례합니다. 전위가 r에 반비례하는 것과 반드시 구분하세요.',
    hint: 'F = 9×10⁹ × (Q₁ × Q₂) / r² [N] (단위 주의: 1 μC = 10⁻⁶ C)',
    gen() {
      const q1 = pick([10, 20, 30, 40, 50, 60]);
      const q2 = pick([10, 20, 30, 50]);
      const r = pick([0.3, 0.5, 1, 2, 3]);
      const f = (9e-3 * q1 * q2) / (r * r);
      const { choices, answerIdx } = buildNumericChoices(f, [
        (9e-3 * q1 * q2) / r,
        f * 10,
        f / 9,
        (q1 * q2) / (r * r)
      ], 'N');
      return {
        type: 'mcq',
        text: `진공 중에서 Q₁ = ${q1} [μC], Q₂ = ${q2} [μC]인 두 점전하가 거리 r = ${r} [m] 떨어져 있을 때 작용하는 정전력 F는 약 몇 [N]인가?`,
        choices,
        answerIdx,
        formula: `F = 9×10⁹ × (${q1}×10⁻⁶ × ${q2}×10⁻⁶) / (${r})²\n  = (9×10⁻³ × ${q1 * q2}) / ${fmt(r * r)} = ${fmt(f)} [N]`,
        tip: `계산기 단축 팁: 두 전하가 모두 [μC]이면 (10⁻⁶)² = 10⁻¹²이므로 9×10⁹과 합쳐 9×10⁻³ × Q₁ × Q₂ ÷ r² 만 누르면 지수 실수를 없앨 수 있습니다.`
      };
    }
  },
  {
    id: 'em_cap',
    subj: 'em',
    topic: '평행판 콘덴서 정전에너지',
    theoryTitle: '정전용량과 콘덴서 축적 에너지',
    theoryFormula: 'C = ε₀·εs·(S / d) [F]\nW = ½ C V² = ½ Q V = Q² / (2C) [J]',
    theoryDesc: '전압 V가 일정할 때 비유전율 εs인 유전체를 채우면 정전용량 C와 에너지 W는 εs배 증가하고, 전하량 Q가 일정(전원 분리)하면 에너지는 1/εs배로 감소합니다.',
    hint: 'W = ½ × C × V² [J] (1 μF = 10⁻⁶ F)',
    gen() {
      const cMicro = pick([2, 4, 5, 10, 20, 50]);
      const v = pick([100, 200, 300, 400, 500]);
      const w = 0.5 * cMicro * 1e-6 * v * v;
      const { choices, answerIdx } = buildNumericChoices(w, [
        cMicro * 1e-6 * v * v,
        0.5 * cMicro * 1e-6 * v,
        w * 10,
        w / 2
      ], 'J', 3);
      return {
        type: 'mcq',
        text: `정전용량 C = ${cMicro} [μF]인 평행판 콘덴서에 직류 전압 V = ${v} [V]를 인가하여 충전했을 때 축적되는 정전에너지 W는 몇 [J]인가?`,
        choices,
        answerIdx,
        formula: `W = ½ × C × V²\n  = 0.5 × (${cMicro} × 10⁻⁶) × (${v})² = ${fmt(w, 3)} [J]`,
        tip: `1/2을 빼먹거나 V를 제곱하지 않는 함정 보기가 반드시 출제됩니다. 단위 에너지 밀도 w = ½εE² [J/m³]도 함께 기억하세요.`
      };
    }
  },
  {
    id: 'em_ampere',
    subj: 'em',
    topic: '전류에 의한 자계(비오-사바르)',
    theoryTitle: '직선전류 vs 원형코일 중심 자계의 세기',
    theoryFormula: '① 무한장 직선전류: H = I / (2πr) [AT/m]\n② 원형코일 중심: H = N·I / (2a) [AT/m]\n③ 무한장 솔레노이드 내부: H = n·I [AT/m]',
    theoryDesc: '직선 도선은 분모에 π가 들어가고(2πr), 원형 코일은 도선 자체가 원이므로 자계 공식 분모에는 π가 들어가지 않습니다(2a)!',
    hint: '원형코일 중심 자계 H = (N × I) / (2 × 반지름 a) [AT/m] — 분모에 π 없음!',
    gen() {
      const n = pick([1, 2, 5, 10, 20]);
      const i = pick([2, 4, 5, 6, 10, 12]);
      const aCm = pick([5, 10, 20, 25, 50]);
      const a = aCm / 100;
      const h = (n * i) / (2 * a);
      const { choices, answerIdx } = buildNumericChoices(h, [
        (n * i) / (2 * Math.PI * a),
        (n * i) / a,
        (n * i) / (4 * a)
      ], 'AT/m');
      return {
        type: 'mcq',
        text: `반지름 a = ${aCm} [cm], 권수 N = ${n} [회]인 원형 코일에 I = ${i} [A]의 전류가 흐를 때, 원형 코일 중심에서의 자계의 세기 H는 몇 [AT/m]인가?`,
        choices,
        answerIdx,
        formula: `반지름 a = ${aCm} cm = ${a} [m]\n원형코일 중심 자계 H = (N × I) / (2a) = (${n} × ${i}) / (2 × ${a}) = ${fmt(h)} [AT/m]`,
        tip: `암기 비법: "원이면 π 없고(I/2a), 직선이면 π 있다(I/2πr)!" 또한 반지름 [cm]를 반드시 [m]로 환산해야 합니다.`
      };
    }
  },
  {
    id: 'em_force',
    subj: 'em',
    topic: '평행 도선 간 전자력',
    theoryTitle: '평행 왕복 직선 도선에 작용하는 힘',
    theoryFormula: 'F / l = (μ₀·I₁·I₂) / (2πr) = (2 × I₁ × I₂ / r) × 10⁻⁷ [N/m]',
    theoryDesc: '같은 방향 전류는 흡인력(당김), 반대 방향 전류는 반발력(밀어냄)이 작용합니다. (전류와 달리 점전하는 같은 부호끼리 반발하므로 정반대!)',
    hint: '단위 길이당 힘 F/l = 2 × 10⁻⁷ × (I₁ × I₂) / r [N/m]',
    gen() {
      const i1 = pick([50, 100, 150, 200]);
      const i2 = pick([100, 200, 300, 400]);
      const rCm = pick([10, 20, 40, 50]);
      const r = rCm / 100;
      const fl = (2e-7 * i1 * i2) / r;
      const { choices, answerIdx } = buildNumericChoices(fl, [
        (2e-7 * i1 * i2) / (r * r),
        fl * 10,
        fl * Math.PI
      ], 'N/m', 4);
      return {
        type: 'mcq',
        text: `공기 중에서 간격 ${rCm} [cm]로 평행하게 놓인 두 무한장 직선 도선에 각각 ${i1} [A]와 ${i2} [A]의 전류가 흐를 때, 단위 길이(1m)당 작용하는 전자력의 크기는 몇 [N/m]인가?`,
        choices,
        answerIdx,
        formula: `간격 r = ${rCm} cm = ${r} [m]\nF/l = 2×10⁻⁷ × (I₁ × I₂) / r = 2×10⁻⁷ × (${i1} × ${i2}) / ${r} = ${fmt(fl, 4)} [N/m]`,
        tip: `μ₀ = 4π×10⁻⁷을 대입하면 2π와 약분되어 2×10⁻⁷ × I₁I₂ / r 만 남습니다. 분모는 r²이 아니라 r(1승)입니다!`
      };
    }
  },
  {
    id: 'em_inductor',
    subj: 'em',
    topic: '자기인덕턴스와 자속쇄교수',
    theoryTitle: '자기인덕턴스(L)와 축적 자기에너지',
    theoryFormula: 'N·Φ = L·I  ⇒  L = N·Φ / I = N² / Rm [H]\n자기에너지 W = ½ L I² [J]',
    theoryDesc: '코일의 자기인덕턴스 L은 권수 N의 제곱(N²)에 비례하고 자기저항 Rm에 반비례합니다.',
    hint: 'L = (권수 N × 자속 Φ) / 전류 I [H]',
    gen() {
      const n = pick([200, 400, 500, 800, 1000]);
      const i = pick([2, 4, 5, 8, 10]);
      const phiMilli = pick([0.5, 1, 2, 4, 5]); // mWb
      const l = (n * phiMilli * 1e-3) / i;
      const { choices, answerIdx } = buildNumericChoices(l, [
        (n * n * phiMilli * 1e-3) / i,
        (phiMilli * 1e-3 * i) / n,
        l * 10
      ], 'H', 3);
      return {
        type: 'mcq',
        text: `권수 N = ${n} [회]인 코일에 I = ${i} [A]의 전류를 흘렸더니 Φ = ${phiMilli} [mWb]의 자속이 쇄교하였다. 이 코일의 자기인덕턴스 L은 몇 [H]인가?`,
        choices,
        answerIdx,
        formula: `N·Φ = L·I 에서\nL = (N × Φ) / I = (${n} × ${phiMilli}×10⁻³) / ${i} = ${fmt(l, 3)} [H]`,
        tip: `자속 Φ가 주어졌을 때는 N×Φ = L×I (N은 1승!)를 쓰고, 자기저항 Rm이나 퍼미언스 P가 주어졌을 때만 L = N²/Rm (N² 비례)을 사용합니다!`
      };
    }
  },

  // ==================== 2. 전력공학 (power) ====================
  {
    id: 'pw_short',
    subj: 'power',
    topic: '%임피던스와 3상 단락용량',
    theoryTitle: '%임피던스(%Z)와 3상 단락용량·단락전류',
    theoryFormula: '%Z = (I·Z / E) × 100 = (Pn[kVA] × Z[Ω]) / (10 × V²[kV])\n3상 단락용량 Ps = (100 / %Z) × Pn\n3상 단락전류 Is = (100 / %Z) × In = Ps / (√3·Vn)',
    theoryDesc: '차단기(CB)의 정격차단용량은 3상 단락용량 Ps 이상으로 선정합니다. 단락용량 Ps 공식에는 √3이 들어가지 않습니다!',
    hint: '3상 단락용량 Ps = (100 / 합성 %Z) × 기준용량 Pn [MVA]',
    gen() {
      const pn = pick([10, 20, 50, 100]);
      const vn = pick([22.9, 66, 154]);
      const pz = pick([4, 5, 8, 10, 12.5, 20, 25]);
      const ps = (100 / pz) * pn;
      const { choices, answerIdx } = buildNumericChoices(ps, [
        Math.sqrt(3) * ps,
        (pz / 100) * pn,
        ps / Math.sqrt(3)
      ], 'MVA');
      return {
        type: 'mcq',
        text: `기준용량 ${pn} [MVA], 기준전압 ${vn} [kV]인 3상 송전계통에서 전원으로부터 고장점까지의 합성 %임피던스가 ${pz} [%]일 때, 고장점의 3상 단락용량은 몇 [MVA]인가?`,
        choices,
        answerIdx,
        formula: `Ps = (100 / %Z) × Pn = (100 / ${pz}) × ${pn} = ${fmt(ps)} [MVA]`,
        tip: `기준전압 ${vn}kV는 함정 조건입니다! 단락용량 Ps는 기준전압과 무관하게 (100/%Z)×Pn 으로 바로 구하며, 단락전류 Is를 물을 때만 Ps/(√3·Vn)으로 나눕니다.`
      };
    }
  },
  {
    id: 'pw_pf',
    subj: 'power',
    topic: '역률 개선용 콘덴서 용량',
    theoryTitle: '역률 개선용 전력용 콘덴서(Qc) 용량',
    theoryFormula: 'Qc = P × (tanθ₁ - tanθ₂) [kvar]\n   = P × [ √(1 - cos²θ₁)/cosθ₁ - √(1 - cos²θ₂)/cosθ₂ ]',
    theoryDesc: '필기·실기 모두 초빈출 공식입니다. 자주 나오는 역률 삼각비(cosθ=0.6 → tanθ=4/3=1.333, cosθ=0.8 → tanθ=3/4=0.75, cosθ=1.0 → tanθ=0)를 외워두면 암산으로 풀립니다!',
    hint: 'Qc = 유효전력 P[kW] × (tanθ₁ - tanθ₂) [kvar]',
    gen() {
      const combos = [
        { pf1: 60, t1: 4 / 3, pf2: 80, t2: 0.75, label: '4/3 - 3/4 = 7/12 ≈ 0.5833' },
        { pf1: 60, t1: 4 / 3, pf2: 100, t2: 0, label: '4/3 - 0 ≈ 1.333' },
        { pf1: 80, t1: 0.75, pf2: 100, t2: 0, label: '0.75 - 0 = 0.75' }
      ];
      const c = pick(combos);
      const p = pick([120, 240, 300, 360, 480, 600]);
      const qc = p * (c.t1 - c.t2);
      const { choices, answerIdx } = buildNumericChoices(qc, [
        p * ((c.pf2 - c.pf1) / 100),
        p / (c.pf2 / 100) - p / (c.pf1 / 100),
        qc * 0.5
      ], 'kvar', 1);
      return {
        type: 'mcq',
        text: `유효전력 ${p} [kW], 지상 역률 ${c.pf1} [%]로 운전 중인 부하에 병렬로 전력용 콘덴서를 설치하여 합성 역률을 ${c.pf2} [%]로 개선하고자 한다. 필요한 콘덴서 용량은 약 몇 [kvar]인가?`,
        choices,
        answerIdx,
        formula: `cosθ₁ = ${c.pf1 / 100} → tanθ₁ = ${fmt(c.t1, 3)},  cosθ₂ = ${c.pf2 / 100} → tanθ₂ = ${fmt(c.t2, 3)}\nQc = P × (tanθ₁ - tanθ₂) = ${p} × (${c.label}) = ${fmt(qc, 1)} [kvar]`,
        tip: `부하가 "[kVA]"로 주어지면 반드시 cosθ₁을 먼저 곱해 유효전력 P[kW]로 바꾼 뒤 (tanθ₁ - tanθ₂)를 곱해야 합니다!`
      };
    }
  },
  {
    id: 'pw_sag',
    subj: 'power',
    topic: '송전선로의 이도(Sag)',
    theoryTitle: '가공전선로의 이도(D)와 전선의 실제 길이(L)',
    theoryFormula: '이도 D = (w · S²) / (8 · T) [m]\n전선 실제 길이 L = S + (8 · D²) / (3 · S) [m]',
    theoryDesc: 'S: 경간(철탑 간 거리)[m], w: 전선 1m당 합성하중[kg/m], T: 수평장력[kg]. 이도는 경간의 제곱(S²)에 비례하고 장력(T)에 반비례합니다.',
    hint: '이도 D = (하중 w × 경간 S²) / (8 × 수평장력 T) [m]',
    gen() {
      const s = pick([160, 200, 240, 300]);
      const w = pick([1, 1.5, 2]);
      const t = pick([1000, 1500, 2000, 2400]);
      const d = (w * s * s) / (8 * t);
      const { choices, answerIdx } = buildNumericChoices(d, [
        (w * s * s) / (4 * t),
        (w * s) / (8 * t) * 100,
        d * 2
      ], 'm', 2);
      return {
        type: 'mcq',
        text: `경간 S = ${s} [m]인 가공송전선로에서 전선 1 [m]당 하중이 w = ${w} [kg/m]이고 수평장력이 T = ${t} [kg]일 때, 전선의 이도(弛度, D)는 몇 [m]인가?`,
        choices,
        answerIdx,
        formula: `D = (w × S²) / (8 × T)\n  = (${w} × ${s}²) / (8 × ${t}) = ${fmt(d, 2)} [m]`,
        tip: `이도 공식의 분모 상수는 8 (D = wS²/8T), 실제 길이 공식은 8/3 (L = S + 8D²/3S), 평균 높이는 h = H - (2/3)D 입니다.`
      };
    }
  },
  {
    id: 'pw_vdrop',
    subj: 'power',
    topic: '3상 3선식 선로 전압강하',
    theoryTitle: '배전방식별 전압강하 공식 비교',
    theoryFormula: '① 단상 2선식: e = 2 I (R·cosθ + X·sinθ)\n② 단상 3선식(중성선 0): e = 1 I (R·cosθ + X·sinθ)\n③ 3상 3선식(선간): e = √3 I (R·cosθ + X·sinθ)',
    theoryDesc: '계수만 다릅니다! 단상 2선식(왕복 2선 → 2), 3상 3선식(선간전압 기준 → √3), 단상 3선식(1선 기준 → 1).',
    hint: '3상 3선식 전압강하 e = √3 × I × (R·cosθ + X·sinθ) [V]',
    gen() {
      const i = pick([50, 80, 100, 120, 150]);
      const r = pick([0.4, 0.5, 0.8, 1.0]);
      const x = pick([0.3, 0.5, 0.6, 1.0]);
      const cos = 0.8, sin = 0.6;
      const e = Math.sqrt(3) * i * (r * cos + x * sin);
      const { choices, answerIdx } = buildNumericChoices(e, [
        i * (r * cos + x * sin),
        2 * i * (r * cos + x * sin),
        3 * i * (r * cos + x * sin)
      ], 'V', 1);
      return {
        type: 'mcq',
        text: `전선 한 가닥의 저항이 ${r} [Ω], 리액턴스가 ${x} [Ω]인 3상 3선식 배전선로 말단에 선전류 ${i} [A], 지상 역률 cosθ = 0.8인 부하가 연결되어 있을 때 선간 전압강하는 약 몇 [V]인가?`,
        choices,
        answerIdx,
        formula: `cosθ = 0.8 이므로 sinθ = √(1 - 0.8²) = 0.6\ne = √3 × I × (R·cosθ + X·sinθ)\n  = 1.732 × ${i} × (${r}×0.8 + ${x}×0.6) ≈ ${fmt(e, 1)} [V]`,
        tip: `역률 0.8이 나오면 sinθ = 0.6은 자동으로 짝꿍입니다. 3상 3선식 선간 전압강하는 앞에 반드시 √3을 곱합니다!`
      };
    }
  },
  {
    id: 'pw_demand',
    subj: 'power',
    topic: '수용률·부등률과 변압기 용량',
    theoryTitle: '수용률 · 부등률 · 부하율 3대 지표',
    theoryFormula: '수용률 = (최대수요전력 / 총 설비용량) × 100%\n부등률 = (각 부하 최대수요전력의 합 / 합성 최대수요전력) ≥ 1\n합성 최대수요전력(변압기 용량) = (설비용량 × 수용률) / 부등률',
    theoryDesc: '부등률은 항상 1 이상이며, 부등률이 클수록 변압기 설비용량을 작게 할 수 있어 경제적입니다.',
    hint: '합성 최대수요전력 = (총 설비용량 × 수용률) ÷ 부등률',
    gen() {
      const cap = pick([300, 500, 600, 800, 1000]);
      const dFactor = pick([50, 60, 70, 80]);
      const divFactor = pick([1.2, 1.25, 1.5, 1.6]);
      const pMax = (cap * (dFactor / 100)) / divFactor;
      const { choices, answerIdx } = buildNumericChoices(pMax, [
        cap * (dFactor / 100) * divFactor,
        cap * (dFactor / 100),
        (cap / (dFactor / 100)) / divFactor
      ], 'kW', 1);
      return {
        type: 'mcq',
        text: `총 설비용량이 ${cap} [kW]인 수용가군에서 수용률이 ${dFactor} [%], 부등률이 ${divFactor}일 때, 필요한 변압기의 합성 최대수요전력은 몇 [kW]인가?`,
        choices,
        answerIdx,
        formula: `합성 최대수요전력 = (총 설비용량 × 수용률) / 부등률\n  = (${cap} × ${dFactor / 100}) / ${divFactor} = ${fmt(pMax, 1)} [kW]`,
        tip: `부등률을 분자에 곱해서 틀리는 경우가 많습니다. "부등률이 클수록 필요한 변압기 용량이 줄어든다 → 분모로 나눈다!"로 외우세요.`
      };
    }
  },

  // ==================== 3. 전기기기 (machine) ====================
  {
    id: 'mc_dc',
    subj: 'machine',
    topic: '직류기 유기기전력(중권/파권)',
    theoryTitle: '직류 발전기의 유기기전력 E',
    theoryFormula: 'E = (p / a) · Z · Φ · (N / 60) [V]\n· 중권(병렬권): 병렬회로수 a = p (극수와 같음, 대전류·저전압용)\n· 파권(직렬권): 병렬회로수 a = 2 (극수 무관 항상 2, 고전압·소전류용)',
    theoryDesc: '중권은 p/a = 1로 약분되고, 파권은 p/2가 남습니다. "중권은 아파(a=p), 파권은 이(a=2)!"로 외우면 평생 안 잊어버립니다.',
    hint: 'E = (p / a) × Z × Φ × (N / 60) [V]  (중권 a=p, 파권 a=2)',
    gen() {
      const p = pick([4, 6, 8]);
      const isWave = Math.random() < 0.5;
      const winding = isWave ? '파권' : '중권';
      const a = isWave ? 2 : p;
      const z = pick([300, 400, 480, 600]);
      const phi = pick([0.02, 0.03, 0.04, 0.05]);
      const n = pick([600, 900, 1200, 1500]);
      const e = (p / a) * z * phi * (n / 60);
      const wrongA = isWave ? p : 2;
      const { choices, answerIdx } = buildNumericChoices(e, [
        (p / wrongA) * z * phi * (n / 60),
        e * 60,
        e / 2
      ], 'V', 1);
      return {
        type: 'mcq',
        text: `극수 ${p}극, 전기자 총 도체수 ${z}, 1극당 자속 ${phi} [Wb]인 직류 발전기의 전기자 권선이 "${winding}"이고 ${n} [rpm]으로 회전할 때 유기기전력은 몇 [V]인가?`,
        choices,
        answerIdx,
        formula: `${winding}이므로 병렬회로수 a = ${a}\nE = (p / a) × Z × Φ × (N / 60) = (${p} / ${a}) × ${z} × ${phi} × (${n} / 60) = ${fmt(e, 1)} [V]`,
        tip: `중권(a=p=${p})과 파권(a=2)을 반대로 넣은 값(${fmt((p / wrongA) * z * phi * (n / 60), 1)}V)이 항상 오답 보기로 기다리고 있으니 권선법을 먼저 밑줄 치세요!`
      };
    }
  },
  {
    id: 'mc_im',
    subj: 'machine',
    topic: '유도전동기 슬립과 회전속도',
    theoryTitle: '3상 유도전동기 동기속도 · 슬립 · 비례관계',
    theoryFormula: '동기속도 Ns = 120f / p [rpm]\n슬립 s = (Ns - N) / Ns  ⇒  N = Ns(1 - s)\n회전자 주파수 f₂ = s · f [Hz]\n2차 입력 : 2차 동손 : 기계적 출력 = P₂ : Pc₂ : Po = 1 : s : (1 - s)',
    theoryDesc: '유도전동기 출제율 1위 공식 세트입니다. 2차 효율 η₂ = Po / P₂ = 1 - s 입니다.',
    hint: 'Ns = 120f / p,  N = Ns × (1 - s),  회전자 주파수 f₂ = s × f',
    gen() {
      const p = pick([4, 6, 8, 12]);
      const f = 60;
      const ns = (120 * f) / p;
      const sPct = pick([2.5, 3, 4, 5]);
      const s = sPct / 100;
      const n = ns * (1 - s);
      const f2 = s * f;
      const correctStr = `N = ${fmt(n)} rpm, f₂ = ${fmt(f2)} Hz`;
      const { choices, answerIdx } = buildTextChoices(correctStr, [
        `N = ${fmt(n)} rpm, f₂ = ${fmt((1 - s) * f)} Hz`,
        `N = ${fmt((ns / 2) * (1 - s))} rpm, f₂ = ${fmt(f2)} Hz`,
        `N = ${fmt(ns * (1 + s))} rpm, f₂ = ${fmt(f2)} Hz`,
        `N = ${ns} rpm, f₂ = ${fmt(f2)} Hz`
      ]);
      return {
        type: 'mcq',
        text: `${p}극, 60 [Hz] 3상 유도전동기가 슬립 ${sPct} [%]로 운전될 때 회전속도 N과 회전자 유기기전력의 주파수 f₂는?`,
        choices,
        answerIdx,
        formula: `Ns = (120 × 60) / ${p} = ${ns} [rpm]\nN = ${ns} × (1 - ${s}) = ${fmt(n)} [rpm]\nf₂ = s × f = ${s} × 60 = ${fmt(f2)} [Hz]`,
        tip: `회전자가 동기속도에 가깝게 돌기 때문에 상대 속도 차이(슬립 s)만큼만 자속을 끊어 회전자 주파수 f₂ = s·f는 1~3Hz 수준으로 작게 나옵니다.`
      };
    }
  },
  {
    id: 'mc_tr_eff',
    subj: 'machine',
    topic: '변압기 최대효율 부하율',
    theoryTitle: '변압기 손실과 최대효율 조건',
    theoryFormula: '전손실 = 철손(Pi, 무부하손·고정손) + m²·동손(Pc, 전부하 동손)\n최대효율 조건: 철손 = 그 부하에서의 동손  ⇒  Pi = m² · Pc\n∴ 최대효율 부하율 m = √(Pi / Pc)',
    theoryDesc: '철손은 부하와 무관하게 일정하고, 동손은 부하율 m의 제곱(m²)에 비례합니다. 루트(√)를 씌우는 것을 잊지 마세요!',
    hint: '최대효율이 되는 부하율 m = √(철손 Pi / 전부하 동손 Pc) × 100 [%]',
    gen() {
      const ratios = [
        { mPct: 50, pi: 100, pc: 400 },
        { mPct: 50, pi: 250, pc: 1000 },
        { mPct: 60, pi: 360, pc: 1000 },
        { mPct: 70, pi: 490, pc: 1000 },
        { mPct: 75, pi: 450, pc: 800 },
        { mPct: 80, pi: 640, pc: 1000 }
      ];
      const item = pick(ratios);
      const { choices, answerIdx } = buildNumericChoices(item.mPct, [
        (item.pi / item.pc) * 100,
        Math.sqrt(item.pc / item.pi) * 100,
        100 - item.mPct
      ], '%', 1);
      return {
        type: 'mcq',
        text: `전부하 동손이 ${item.pc} [W]이고 철손(무부하손)이 ${item.pi} [W]인 변압기가 최대효율로 운전되는 부하율은 몇 [%]인가?`,
        choices,
        answerIdx,
        formula: `최대효율 조건: Pi = m² × Pc\nm = √(Pi / Pc) = √(${item.pi} / ${item.pc}) = ${item.mPct / 100} → ${item.mPct} [%]`,
        tip: `루트(√)를 씌우지 않은 Pi/Pc = ${fmt((item.pi / item.pc) * 100, 1)}%가 항상 함정 보기로 나옵니다. 동손은 I²R(제곱 비례)이므로 부하율 m을 구할 땐 반드시 √를 씌웁니다!`
      };
    }
  },
  {
    id: 'mc_autotr',
    subj: 'machine',
    topic: '단권변압기 자기용량·부하용량',
    theoryTitle: '단권변압기 자기용량(등가용량) vs 부하용량',
    theoryFormula: '자기용량 Ps / 부하용량 PL = (VH - VL) / VH = 1 - (VL / VH)\n(VH: 고압측 전압, VL: 저압측 전압)',
    theoryDesc: '승압이든 강압이든 분모에는 무조건 더 큰 전압(VH, 고압측 전압)이 들어갑니다!',
    hint: '자기용량 Ps = 부하용량 PL × (고압 VH - 저압 VL) / 고압 VH',
    gen() {
      const vPairs = [[3000, 3300], [6000, 6600], [200, 220], [100, 110], [3000, 3750], [6000, 7500]];
      const [vl, vh] = pick(vPairs);
      const pl = pick([55, 110, 165, 220, 330, 100, 150]);
      const ps = (pl * (vh - vl)) / vh;
      const { choices, answerIdx } = buildNumericChoices(ps, [
        (pl * (vh - vl)) / vl,
        pl * (vl / vh),
        (pl * vh) / (vh - vl)
      ], 'kVA');
      const svg = `
        <svg width="160" height="86" viewBox="0 0 160 86" style="color:var(--text);">
          <line x1="12" y1="34" x2="70" y2="34" stroke="currentColor" stroke-width="1.6"/>
          <line x1="12" y1="74" x2="148" y2="74" stroke="currentColor" stroke-width="1.6"/>
          <text x="36" y="57" text-anchor="middle" font-size="12" fill="currentColor">${vl}V</text>
          <rect x="64" y="12" width="12" height="22" rx="3" fill="none" stroke="#2563eb" stroke-width="1.8"/>
          <rect x="64" y="36" width="12" height="36" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/>
          <line x1="70" y1="12" x2="148" y2="12" stroke="#2563eb" stroke-width="1.8"/>
          <text x="118" y="44" text-anchor="middle" font-size="12" font-weight="bold" fill="#2563eb">${vh}V</text>
          <text x="118" y="62" text-anchor="middle" font-size="12" fill="currentColor">${pl}kVA</text>
        </svg>`;
      return {
        type: 'mcq',
        text: `1차 전압 ${vl} [V]를 2차 전압 ${vh} [V]로 승압하여 ${pl} [kVA]의 단상 부하에 전력을 공급하는 단권변압기의 자기용량은 약 몇 [kVA]인가?`,
        svg,
        choices,
        answerIdx,
        formula: `Ps / PL = (VH - VL) / VH = (${vh} - ${vl}) / ${vh}\n∴ 자기용량 Ps = ${pl} × (${vh - vl} / ${vh}) = ${fmt(ps)} [kVA]`,
        tip: `분모에 낮은 전압(${vl}V)을 넣으면 ${fmt((pl * (vh - vl)) / vl)}kVA가 나와 오답이 됩니다. "단권변압기 분모는 무조건 큰 전압(VH)!"`
      };
    }
  },
  {
    id: 'mc_vconn',
    subj: 'machine',
    topic: '변압기 V-V 결선 출력과 이용률',
    theoryTitle: '단상변압기 2대에 의한 V-V 결선',
    theoryFormula: 'V결선 3상 출력 Pv = √3 × P₁ [kVA] (P₁: 단상변압기 1대 용량)\n· 변압기 이용률 = √3·P₁ / (2·P₁) = √3 / 2 ≈ 86.6%\n· Δ결선 대비 출력비 = √3·P₁ / (3·P₁) = 1 / √3 ≈ 57.7%',
    theoryDesc: '이용률(86.6%)과 Δ→V 고장 시 출력비(57.7%) 두 숫자와 Pv = √3·P₁ 공식은 매 회차 단골입니다.',
    hint: 'V결선 최대 출력 Pv = √3 × (변압기 1대 용량 P₁) [kVA]',
    gen() {
      const p1 = pick([10, 15, 20, 30, 50, 75, 100]);
      const pv = Math.sqrt(3) * p1;
      const { choices, answerIdx } = buildNumericChoices(pv, [
        2 * p1,
        3 * p1,
        (2 / Math.sqrt(3)) * p1
      ], 'kVA', 1);
      return {
        type: 'mcq',
        text: `용량 ${p1} [kVA]인 단상 변압기 3대로 Δ-Δ 결선하여 운전 중 1대가 고장 나 제거하고 나머지 2대로 V-V 결선 운전할 때 공급 가능한 최대 3상 출력은 약 몇 [kVA]인가?`,
        choices,
        answerIdx,
        formula: `Pv = √3 × P₁ = 1.732 × ${p1} ≈ ${fmt(pv, 1)} [kVA]\n(2대 합계 용량 ${2 * p1}kVA의 86.6%만 활용 가능)`,
        tip: `${p1}kVA 2대라고 해서 단순 합인 ${2 * p1}kVA를 고르면 안 됩니다! 위상차 때문에 √3 × ${p1} = ${fmt(pv, 1)}kVA가 최대 출력입니다.`
      };
    }
  },

  // ==================== 4. 회로이론 및 제어공학 (circuit) ====================
  {
    id: 'ck_thevenin',
    subj: 'circuit',
    topic: '테브난 등가회로',
    theoryTitle: '테브난(Thevenin) 정리와 최대전력전달',
    theoryFormula: '① Vth: 부하 단자 a-b를 개방했을 때의 단자 전압\n② Rth: 전압원은 단락(0Ω), 전류원은 개방(∞Ω)하고 a-b에서 바라본 합성저항\n③ 최대전력 전달 조건: RL = Rth 일 때 Pmax = Vth² / (4·Rth)',
    theoryDesc: '개방된 단자와 직렬로 연결된 저항에는 전류가 흐르지 않아 Vth 계산 시 전압강하가 0이지만, Rth 계산 시에는 반드시 더해줍니다.',
    hint: '전압원을 단락시키면 R₁과 R₂는 병렬, R₃는 직렬!  Vth는 R₁-R₂ 전압분배 법칙!',
    gen() {
      const pairs = [[3, 6, 2], [4, 12, 3], [6, 12, 4], [5, 20, 4], [10, 10, 5], [12, 6, 4]];
      const [r1, r2, rp] = pick(pairs);
      const r3 = pick([2, 3, 4, 5, 6]);
      const k = pick([2, 3, 4, 5, 6]);
      const v = k * (r1 + r2);
      const vth = k * r2;
      const rth = rp + r3;
      const correctStr = `Rth = ${rth} Ω, Vth = ${vth} V`;
      const { choices, answerIdx } = buildTextChoices(correctStr, [
        `Rth = ${rp} Ω, Vth = ${vth} V`,
        `Rth = ${rth} Ω, Vth = ${k * r1} V`,
        `Rth = ${r1 + r2 + r3} Ω, Vth = ${vth} V`,
        `Rth = ${r1 + r3} Ω, Vth = ${v} V`
      ]);
      const svg = `
        <svg width="182" height="88" viewBox="0 0 182 88" style="color:var(--text);">
          <circle cx="26" cy="46" r="14" fill="none" stroke="currentColor" stroke-width="1.6"/>
          <text x="26" y="50" text-anchor="middle" font-size="12" fill="currentColor">${v}V</text>
          <line x1="26" y1="32" x2="26" y2="16" stroke="currentColor" stroke-width="1.6"/>
          <line x1="26" y1="16" x2="48" y2="16" stroke="currentColor" stroke-width="1.6"/>
          <rect x="48" y="10" width="28" height="12" fill="none" stroke="#2563eb" stroke-width="1.8"/>
          <text x="62" y="34" text-anchor="middle" font-size="12" fill="currentColor">${r1}Ω</text>
          <line x1="76" y1="16" x2="114" y2="16" stroke="currentColor" stroke-width="1.6"/>
          <line x1="95" y1="16" x2="95" y2="33" stroke="currentColor" stroke-width="1.6"/>
          <rect x="89" y="33" width="12" height="24" fill="none" stroke="#2563eb" stroke-width="1.8"/>
          <text x="74" y="49" text-anchor="middle" font-size="12" fill="currentColor">${r2}Ω</text>
          <line x1="95" y1="57" x2="95" y2="74" stroke="currentColor" stroke-width="1.6"/>
          <rect x="114" y="10" width="28" height="12" fill="none" stroke="#2563eb" stroke-width="1.8"/>
          <text x="128" y="34" text-anchor="middle" font-size="12" fill="currentColor">${r3}Ω</text>
          <line x1="142" y1="16" x2="158" y2="16" stroke="currentColor" stroke-width="1.6"/>
          <circle cx="161" cy="16" r="2.5" fill="currentColor"/>
          <text x="172" y="20" text-anchor="middle" font-size="12" fill="currentColor">a</text>
          <line x1="26" y1="60" x2="26" y2="74" stroke="currentColor" stroke-width="1.6"/>
          <line x1="26" y1="74" x2="158" y2="74" stroke="currentColor" stroke-width="1.6"/>
          <circle cx="161" cy="74" r="2.5" fill="currentColor"/>
          <text x="172" y="78" text-anchor="middle" font-size="12" fill="currentColor">b</text>
        </svg>`;
      return {
        type: 'mcq',
        text: `그림의 회로에서 전압원 V = ${v} [V], R₁ = ${r1} [Ω], R₂ = ${r2} [Ω], R₃ = ${r3} [Ω]일 때, 단자 a-b에서 본 테브난 등가저항 Rth와 등가전압 Vth는?`,
        svg,
        choices,
        answerIdx,
        formula: `Rth = (R₁ ∥ R₂) + R₃ = (${r1}×${r2})/(${r1}+${r2}) + ${r3} = ${rp} + ${r3} = ${rth} [Ω]\nVth = V × R₂ / (R₁ + R₂) = ${v} × ${r2} / ${r1 + r2} = ${vth} [V]`,
        tip: `a-b가 열려 있으므로 R₃에는 전류가 안 흘러 Vth는 R₂ 양단 전압과 같고, a-b 쪽에서 들여다본 저항 Rth에는 R₃가 직렬 포함됩니다.`
      };
    }
  },
  {
    id: 'ck_3phase',
    subj: 'circuit',
    topic: '대칭 3상 교류(Y/Δ결선)',
    theoryTitle: '3상 Y결선 vs Δ결선 전압·전류·전력',
    theoryFormula: '· Y결선: Vl = √3·Vp (위상 30° 앞섬),  Il = Ip\n· Δ결선: Vl = Vp,  Il = √3·Ip (선전류가 30° 뒤짐)\n· 3상 소비전력(Y·Δ 공통): P = √3·Vl·Il·cosθ = 3·Vp·Ip·cosθ = 3·Ip²·R [W]',
    theoryDesc: '동일 임피던스 부하를 Y결선에서 Δ결선으로 바꾸면 선전류와 소비전력은 정확히 3배가 됩니다!',
    hint: 'Δ결선은 상전압 = 선간전압(Vp = Vl),  상전류 Ip = Vl / |Z|,  선전류 Il = √3 × Ip',
    gen() {
      const triples = [[3, 4, 5], [6, 8, 10], [8, 6, 10], [9, 12, 15], [12, 16, 20]];
      const [r, x, z] = pick(triples);
      const vl = pick([200, 220, 380, 440]);
      const ip = vl / z;
      const il = Math.sqrt(3) * ip;
      const { choices, answerIdx } = buildNumericChoices(il, [
        ip,
        vl / (Math.sqrt(3) * z),
        3 * ip
      ], 'A');
      return {
        type: 'mcq',
        text: `선간전압 ${vl} [V]인 대칭 3상 교류 전원에 한 상의 임피던스가 Z = ${r} + j${x} [Ω]인 평형 Δ결선 부하를 연결했을 때 선전류 Il은 약 몇 [A]인가?`,
        choices,
        answerIdx,
        formula: `|Z| = √(${r}² + ${x}²) = ${z} [Ω]\nΔ결선 상전류 Ip = Vl / |Z| = ${vl} / ${z} = ${fmt(ip)} [A]\n선전류 Il = √3 × Ip = 1.732 × ${fmt(ip)} ≈ ${fmt(il)} [A]`,
        tip: `Y결선이면 Il = Vl/(√3·|Z|)이지만, Δ결선은 한 상에 선간전압 Vl이 그대로 걸리고 선전류는 상전류의 √3배입니다!`
      };
    }
  },
  {
    id: 'ck_rlc',
    subj: 'circuit',
    topic: 'RLC 직렬공진과 선택도(Q)',
    theoryTitle: 'RLC 직렬 공진주파수와 전압확대율(선택도 Q)',
    theoryFormula: '공진 조건: ω₀L = 1/(ω₀C)  ⇒  f₀ = 1 / (2π√(LC)) [Hz]\n직렬공진 선택도 Q = ω₀L / R = (1 / R) × √(L / C)\n(병렬공진 Q는 역수인 R × √(C / L) 이므로 직렬·병렬 반대 주의!)',
    theoryDesc: 'RLC 직렬 공진 시 임피던스 Z = R로 최소가 되어 전류는 최대(V/R), 역률 cosθ = 1이 되며 L과 C에는 인가전압의 Q배 전압이 걸립니다.',
    hint: 'RLC 직렬회로 선택도(첨예도) Q = (1 / R) × √(L / C)',
    gen() {
      const r = pick([2, 4, 5, 10, 20]);
      const lMilli = pick([10, 40, 90, 160]); // mH
      const cMicro = pick([10, 25, 40, 100]); // uF
      const q = (1 / r) * Math.sqrt((lMilli * 1e-3) / (cMicro * 1e-6));
      const { choices, answerIdx } = buildNumericChoices(q, [
        r * Math.sqrt((cMicro * 1e-6) / (lMilli * 1e-3)),
        (1 / r) * ((lMilli * 1e-3) / (cMicro * 1e-6)),
        q * r
      ], '', 2);
      return {
        type: 'mcq',
        text: `R = ${r} [Ω], L = ${lMilli} [mH], C = ${cMicro} [μF]인 RLC 직렬 공진회로의 선택도(첨예도, Q)는 얼마인가?`,
        choices,
        answerIdx,
        formula: `Q = (1 / R) × √(L / C)\n  = (1 / ${r}) × √(${lMilli}×10⁻³ / ${cMicro}×10⁻⁶) = ${fmt(q, 2)}`,
        tip: `mH(10⁻³) ÷ μF(10⁻⁶) = 10³ = 1000 입니다. 즉 루트 안은 (${lMilli} × 1000 / ${cMicro})로 계산하면 훨씬 빠릅니다!`
      };
    }
  },
  {
    id: 'ck_laplace',
    subj: 'circuit',
    topic: '라플라스 최종값 정리',
    theoryTitle: '라플라스 변환 초기값 · 최종값 정리',
    theoryFormula: '· 초기값 정리: f(0⁺) = lim(t→0) f(t) = lim(s→∞) s · F(s)\n· 최종값 정리: f(∞)  = lim(t→∞) f(t) = lim(s→0) s · F(s)',
    theoryDesc: 't 영역과 s 영역의 극한(0 ↔ ∞)은 서로 반대이고, 반드시 F(s) 앞에 s를 하나 곱한 뒤 극한을 취해야 합니다!',
    hint: '최종값 f(∞) = lim(s→0) [ s × F(s) ] — 분모의 s를 먼저 약분한 뒤 s = 0 대입!',
    gen() {
      const a = pick([2, 3, 4, 5, 6]);
      const b = pick([10, 12, 15, 20, 24, 30]);
      const val = b / a;
      const { choices, answerIdx } = buildNumericChoices(val, [
        b,
        a / b,
        a * b
      ], '', 2);
      return {
        type: 'mcq',
        text: `어떤 시간 함수 f(t)의 라플라스 변환이 F(s) = ${b} / [ s(s + ${a}) ] 일 때, f(t)의 최종값 lim(t→∞) f(t)는 얼마인가?`,
        choices,
        answerIdx,
        formula: `최종값 정리: f(∞) = lim(s→0) [ s · F(s) ]\n  = lim(s→0) [ s × ${b} / { s(s + ${a}) } ] = lim(s→0) [ ${b} / (s + ${a}) ] = ${b} / ${a} = ${fmt(val, 2)}`,
        tip: `F(s)에 바로 s=0을 넣는 것이 아니라 s·F(s)로 분모의 s를 약분시킨 다음 남은 s 자리에 0을 대입합니다.`
      };
    }
  },
  {
    id: 'ck_control',
    subj: 'circuit',
    topic: '제어공학 2차계 감쇠비·고유주파수',
    theoryTitle: '2차 제어계 표준 특성방정식',
    theoryFormula: '특성방정식: s² + 2·ζ·ωn·s + ωn² = 0\n· ωn: 고유각주파수 [rad/s] (상수항의 제곱근!)\n· ζ(제타): 감쇠비 (0 < ζ < 1 부족감쇠, ζ = 1 임계감쇠, ζ = 0 무감쇠 진동)',
    theoryDesc: '제어공학 매 회차 출제 유형입니다. 상수항에서 ωn을 먼저 구하고, s의 계수 = 2ζωn에 대입해 ζ를 구합니다.',
    hint: 's² + (2ζωn)s + ωn² = 0 과 계수를 비교하세요! 상수항 = ωn²',
    gen() {
      const wn = pick([4, 5, 6, 8, 10]);
      const zeta = pick([0.4, 0.5, 0.6, 0.75, 0.8, 1.0]);
      const coeffS = 2 * zeta * wn;
      const constTerm = wn * wn;
      const correctStr = `ωn = ${wn} rad/s, ζ = ${zeta}`;
      const { choices, answerIdx } = buildTextChoices(correctStr, [
        `ωn = ${wn} rad/s, ζ = ${fmt(zeta * 2)}`,
        `ωn = ${constTerm} rad/s, ζ = ${zeta}`,
        `ωn = ${wn / 2} rad/s, ζ = ${zeta}`,
        `ωn = ${wn} rad/s, ζ = ${fmt(coeffS / constTerm)}`
      ]);
      return {
        type: 'mcq',
        text: `2차 제어계의 특성방정식이 s² + ${fmt(coeffS)}s + ${constTerm} = 0 일 때, 고유각주파수 ωn과 감쇠비 ζ는 각각 얼마인가?`,
        choices,
        answerIdx,
        formula: `표준형 s² + 2ζωn·s + ωn² = 0 과 비교하면:\n① ωn² = ${constTerm}  ⇒  ωn = √${constTerm} = ${wn} [rad/s]\n② 2ζωn = ${fmt(coeffS)}  ⇒  ζ = ${fmt(coeffS)} / (2 × ${wn}) = ${zeta}`,
        tip: `2ζωn에서 앞의 '2'로 나누는 것을 깜빡해 ζ를 2배(${fmt(zeta * 2)})로 고르는 실수가 가장 많습니다!`
      };
    }
  },
  {
    id: 'ck_routh',
    subj: 'circuit',
    topic: '루스(Routh) 안정도 판별법 [필수계산]',
    theoryTitle: '3차 특성방정식 루스(Routh) 안정 조건',
    theoryFormula: 's³ + a₂s² + a₁s + K = 0 이 안정하기 위한 조건:\n① 모든 계수가 양수(> 0)이고 누락된 항이 없을 것  ⇒  K > 0\n② (내항의 곱) > (외항의 곱)  ⇒  a₂ · a₁ > 1 · K\n∴ 0 < K < a₁ · a₂',
    theoryDesc: '전기갤 공지글 필수 빈출 계산! 3차식은 루스 표를 끝까지 그릴 필요 없이 "0 < 상수항 K < (가운데 두 계수의 곱)" 공식으로 5초 컷 가능합니다.',
    hint: '3차식 s³ + a₂s² + a₁s + K = 0 의 안정 범위: 0 < K < (a₂ × a₁)',
    gen() {
      const a2 = pick([2, 3, 4, 5, 6, 8]);
      const a1 = pick([3, 4, 5, 6, 7, 10]);
      const prod = a2 * a1;
      const correctStr = `0 < K < ${prod}`;
      const { choices, answerIdx } = buildTextChoices(correctStr, [
        `0 < K < ${a2 + a1}`,
        `K > ${prod}`,
        `0 < K < ${prod * 2}`,
        `- ${prod} < K < ${prod}`
      ]);
      return {
        type: 'mcq',
        text: `제어계의 특성방정식이 s³ + ${a2}s² + ${a1}s + K = 0 으로 주어질 때, 이 제어계가 안정하기 위한 이득 K의 범위는?`,
        choices,
        answerIdx,
        formula: `루스 표 1열: 1, ${a2}, (${a2}×${a1} - K)/${a2}, K\n모든 1열 원소가 양수여야 하므로:\n① K > 0\n② ${a2} × ${a1} - K > 0  ⇒  K < ${prod}\n∴ 0 < K < ${prod}`,
        tip: `3차 특성방정식(최고차항 계수 1)은 "내항의 곱(${a2}×${a1}=${prod}) > 외항의 곱(1×K)"만 외우면 5초 만에 풀립니다!`
      };
    }
  },
  {
    id: 'ck_harmonics',
    subj: 'circuit',
    topic: 'RL 직렬 고조파 전류 실효값 [필수계산]',
    theoryTitle: '비정현파(고조파) RL 직렬회로 전류 실효값',
    theoryFormula: '전압 v(t) = V₀ + √2 V₁ sin(ωt) + √2 V₃ sin(3ωt) + ...\n· 제n고조파 리액턴스: Xn = n · ωL (주파수에 비례해 n배 커짐!)\n· 제n고조파 전류 실효값: In = Vn / √(R² + (n·ωL)²)\n· 합성 전류 실효값: I = √(I₀² + I₁² + I₃² + ...)',
    theoryDesc: '전기갤 공지글 필수 빈출 계산! sin 앞의 최대값(Vm)을 √2로 나누어 실효값으로 바꾼 뒤, 제3고조파에서는 리액턴스 ωL에 반드시 3을 곱해야 합니다!',
    hint: '① 각 고조파 전압 최대값을 √2로 나눠 실효값 V₁, V₃ 구하기 ② 제3고조파 리액턴스는 3×ωL! ③ I = √(I₁² + I₃²)',
    gen() {
      // Pick R and wL so both (R, wL) and (R, 3*wL) or clean numbers work cleanly
      const cases = [
        { r: 4, wl: 1, v1: 100, v3: 50 },  // Z1=sqrt(17), Z3=5
        { r: 3, wl: 4, v1: 100, v3: 150 }, // Z1=5 -> I1=20; Z3=sqrt(9+144)=sqrt(153)
        { r: 6, wl: 8, v1: 100, v3: 100 }, // Z1=10 -> I1=10
        { r: 8, wl: 2, v1: 100, v3: 100 }, // Z3=sqrt(64+36)=10 -> I3=10
        { r: 4, wl: 3, v1: 50, v3: 90 }    // Z1=5 -> I1=10
      ];
      const c = pick(cases);
      const z1 = Math.sqrt(c.r * c.r + c.wl * c.wl);
      const z3 = Math.sqrt(c.r * c.r + (3 * c.wl) * (3 * c.wl));
      const i1 = c.v1 / z1;
      const i3 = c.v3 / z3;
      const iTotal = Math.sqrt(i1 * i1 + i3 * i3);
      const wrongNo3 = Math.sqrt(i1 * i1 + Math.pow(c.v3 / z1, 2));
      const wrongPeak = iTotal * Math.sqrt(2);
      const { choices, answerIdx } = buildNumericChoices(iTotal, [
        wrongNo3,
        wrongPeak,
        i1 + i3
      ], 'A', 2);
      return {
        type: 'mcq',
        text: `저항 R = ${c.r} [Ω], 기본파 유도리액턴스 ωL = ${c.wl} [Ω]인 RL 직렬회로에 비정현파 전압 v(t) = ${c.v1}√2 sin(ωt) + ${c.v3}√2 sin(3ωt) [V]를 인가할 때 흐르는 전류의 실효값은 약 몇 [A]인가?`,
        choices,
        answerIdx,
        formula: `① 기본파: V₁ = ${c.v1}V, |Z₁| = √(${c.r}² + ${c.wl}²) = ${fmt(z1)}Ω  ⇒  I₁ = ${c.v1}/${fmt(z1)} = ${fmt(i1)} [A]\n② 제3고조파: V₃ = ${c.v3}V, |Z₃| = √(${c.r}² + (3×${c.wl})²) = ${fmt(z3)}Ω  ⇒  I₃ = ${c.v3}/${fmt(z3)} = ${fmt(i3)} [A]\n③ 전류 실효값 I = √(I₁² + I₃²) ≈ ${fmt(iTotal)} [A]`,
        tip: `두 가지 함정: ① sin 앞의 ${c.v1}√2는 최대값이므로 실효값은 √2로 나눈 ${c.v1}V입니다. ② 제3고조파에서는 리액턴스가 3ωL = ${3 * c.wl}Ω이 됩니다!`
      };
    }
  },
  {
    id: 'ck_block',
    subj: 'circuit',
    topic: '블록선도 폐루프 전달함수 [필수계산]',
    theoryTitle: '부의 궤환(Negative Feedback) 폐루프 전달함수',
    theoryFormula: '전향경로 전달함수 G(s), 궤환경로 전달함수 H(s)일 때:\n· 부(-)궤환: C(s)/R(s) = G(s) / [ 1 + G(s)·H(s) ]\n· 정(+)궤환: C(s)/R(s) = G(s) / [ 1 - G(s)·H(s) ]',
    theoryDesc: '전기갤 공지글 필수 빈출 계산! 부궤환(-)은 분모 부호가 반대인 플러스(1 + GH), 정궤환(+)은 분모가 마이너스(1 - GH)가 됩니다.',
    hint: '부(-)궤환 전달함수 M(s) = G / (1 + G·H)  — 분모의 부호가 + 임에 주의!',
    gen() {
      const g = pick([2, 4, 5, 10, 20]);
      const h = pick([0.1, 0.2, 0.4, 0.5, 1]);
      const isNeg = Math.random() < 0.75;
      const denom = isNeg ? (1 + g * h) : Math.abs(1 - g * h) || 1;
      if (!isNeg && 1 - g * h === 0) {
        return this.gen();
      }
      const val = isNeg ? g / (1 + g * h) : g / (1 - g * h);
      const wrongSign = isNeg && (1 - g * h > 0) ? g / (1 - g * h) : g * (1 + g * h);
      const { choices, answerIdx } = buildNumericChoices(Math.abs(val), [
        Math.abs(wrongSign),
        g * h,
        1 / (1 + g * h)
      ], '', 2);
      return {
        type: 'mcq',
        text: `전향경로 이득 G = ${g}, 궤환경로 이득 H = ${h}인 "${isNeg ? '부(-)궤환' : '정(+)궤환'}" 제어계의 전체 폐루프 전달함수 크기 |C/R|는 얼마인가?`,
        choices,
        answerIdx,
        formula: `${isNeg ? '부(-)궤환이므로 분모는 1 + G·H' : '정(+)궤환이므로 분모는 1 - G·H'}:\nC/R = ${g} / (1 ${isNeg ? '+' : '-'} ${g}×${h}) = ${g} / ${fmt(isNeg ? 1 + g * h : 1 - g * h)} = ${fmt(Math.abs(val))}`,
        tip: `피드백 합산점의 부호가 (-)이면 공식 분모는 (+), 합산점 부호가 (+)이면 공식 분모는 (-)로 항상 반대 부호가 들어갑니다!`
      };
    }
  },
  {
    id: 'ck_inv_laplace',
    subj: 'circuit',
    topic: '라플라스 역변환(부분분수) [필수계산]',
    theoryTitle: '라플라스 역변환과 부분분수 전개 (헤비사이드)',
    theoryFormula: 'F(s) = K / [ (s + a)(s + b) ] = A/(s + a) + B/(s + b)\n· A = F(s)에서 (s+a) 가리고 s = -a 대입 = K / (b - a)\n· B = F(s)에서 (s+b) 가리고 s = -b 대입 = K / (a - b)\n⇒ f(t) = A·e⁻ᵃᵗ + B·e⁻ᵇᵗ',
    theoryDesc: '전기갤 공지글 필수 빈출 계산! 손으로 가리고 s = -a를 대입하는 헤비사이드 부분분수법만 익히면 모든 역변환 문제가 15초 안에 풀립니다.',
    hint: '(s+a)를 손으로 가리고 나머지 식에 s = -a 를 대입하면 e⁻ᵃᵗ 의 계수가 나옵니다!',
    gen() {
      const a = pick([1, 2, 3]);
      const b = a + pick([1, 2, 3]);
      const mult = pick([1, 2, 3, 4]);
      const k = (b - a) * mult;
      const cA = mult;
      const cB = -mult;
      const aTerm = cA === 1 ? `e⁻${a === 1 ? '' : a}ᵗ` : `${cA}e⁻${a === 1 ? '' : a}ᵗ`;
      const bTerm = `${Math.abs(cB) === 1 ? '' : Math.abs(cB)}e⁻${b}ᵗ`;
      const correctStr = `${aTerm} - ${bTerm}`;
      const { choices, answerIdx } = buildTextChoices(correctStr, [
        `${aTerm} + ${bTerm}`,
        `${bTerm} - ${aTerm}`,
        `${k}e⁻${a === 1 ? '' : a}ᵗ - ${k}e⁻${b}ᵗ`,
        `eᵃᵗ - eᵇᵗ`
      ]);
      return {
        type: 'mcq',
        text: `F(s) = ${k} / [ (s + ${a})(s + ${b}) ] 를 라플라스 역변환하여 시간함수 f(t)를 구하면?`,
        choices,
        answerIdx,
        formula: `F(s) = A/(s + ${a}) + B/(s + ${b})\n① A = [ ${k} / (s + ${b}) ]_(s=-${a}) = ${k} / (${b} - ${a}) = ${cA}\n② B = [ ${k} / (s + ${a}) ]_(s=-${b}) = ${k} / (-${b} + ${a}) = ${cB}\n∴ f(t) = ${correctStr}`,
        tip: `(s + ${a}) 분모는 e⁻${a === 1 ? '' : a}ᵗ (지수에 마이너스!)로 역변환됩니다. t=0을 대입했을 때 f(0) = ${cA} - ${cA} = 0 이 되는지로 검산할 수도 있습니다!`
      };
    }
  },

  // ==================== 5. 전기설비기술기준 KEC (kec) ====================
  {
    id: 'kec_voltage',
    subj: 'kec',
    topic: 'KEC 전압 구분(저압·고압·특고압)',
    theoryTitle: 'KEC 112 전압의 구분 (DC / AC)',
    theoryFormula: '· 저압: 직류(DC) 1,500 V 이하 / 교류(AC) 1,000 V 이하\n· 고압: 직류 1,500 V 초과 ~ 7,000 V 이하 / 교류 1,000 V 초과 ~ 7,000 V 이하\n· 특고압: 직류·교류 모두 7,000 V 초과',
    theoryDesc: '구 판단기준(DC 750V, AC 600V)은 폐지되었습니다. KEC 1순위 암기 수치입니다!',
    hint: 'KEC 저압: DC 1,500V 이하, AC 1,000V 이하 / 고압 상한: 7,000V 이하',
    gen() {
      const askHigh = Math.random() < 0.5;
      if (!askHigh) {
        const correct = '직류 1,500V 이하, 교류 1,000V 이하';
        const { choices, answerIdx } = buildTextChoices(correct, [
          '직류 750V 이하, 교류 600V 이하',
          '직류 1,000V 이하, 교류 1,500V 이하',
          '직류 1,500V 이하, 교류 600V 이하'
        ]);
        return {
          type: 'mcq',
          text: `한국전기설비규정(KEC)에서 정의하는 "저압"의 전압 범위로 옳은 것은?`,
          choices,
          answerIdx,
          formula: `KEC 112 (전압의 구분):\n저압 → 직류 1,500 V 이하, 교류 1,000 V 이하`,
          tip: `직류가 교류보다 기준 전압이 500V 더 높습니다(DC 1,500V / AC 1,000V). 구 기준(750V/600V) 보기에 절대 속지 마세요!`
        };
      } else {
        const correct = '직류 1,500V 초과 7,000V 이하, 교류 1,000V 초과 7,000V 이하';
        const { choices, answerIdx } = buildTextChoices(correct, [
          '직류 750V 초과 7,000V 이하, 교류 600V 초과 7,000V 이하',
          '직류 1,500V 초과 6,600V 이하, 교류 1,000V 초과 6,600V 이하',
          '직류 1,000V 초과 7,000V 이하, 교류 1,500V 초과 7,000V 이하'
        ]);
        return {
          type: 'mcq',
          text: `한국전기설비규정(KEC)에서 정의하는 "고압"의 전압 범위로 옳은 것은?`,
          choices,
          answerIdx,
          formula: `KEC 112 (전압의 구분):\n고압 → 직류 1,500 V 초과 ~ 7,000 V 이하 / 교류 1,000 V 초과 ~ 7,000 V 이하`,
          tip: `고압의 상한선은 직류·교류 모두 7,000V 이하이며, 7,000V를 초과하면 특고압입니다.`
        };
      }
    }
  },
  {
    id: 'kec_insul',
    subj: 'kec',
    topic: 'KEC 저압 전로 절연저항 기준',
    theoryTitle: 'KEC 132.1 저압 전로의 절연저항 표',
    theoryFormula: '· SELV 및 PELV: 시험전압 DC 250V → 절연저항 0.5 MΩ 이상\n· FELV, 500V 이하 일반 저압전로: 시험전압 DC 500V → 절연저항 1.0 MΩ 이상\n· 500V 초과 저압전로: 시험전압 DC 1,000V → 절연저항 1.0 MΩ 이상',
    theoryDesc: '과거 0.1 / 0.2 / 0.4 MΩ 표는 완전히 폐지되었습니다! KEC는 0.5 / 1.0 / 1.0 MΩ 3단계만 기억하면 됩니다.',
    hint: 'SELV/PELV만 DC 250V · 0.5MΩ이고, 나머지 일반 저압전로는 모두 1.0 MΩ 이상!',
    gen() {
      const cases = [
        { name: 'SELV 및 PELV 회로', testV: 250, ins: '0.5 MΩ' },
        { name: '사용전압 380V(500V 이하)인 일반 3상 저압 전로', testV: 500, ins: '1.0 MΩ' },
        { name: '사용전압 600V(500V 초과)인 저압 전로', testV: 1000, ins: '1.0 MΩ' }
      ];
      const c = pick(cases);
      const correct = `시험전압 DC ${c.testV}V, 절연저항 ${c.ins} 이상`;
      const { choices, answerIdx } = buildTextChoices(correct, [
        `시험전압 DC ${c.testV}V, 절연저항 0.2 MΩ 이상`,
        `시험전압 DC ${c.testV}V, 절연저항 0.4 MΩ 이상`,
        `시험전압 DC ${c.testV === 500 ? 250 : 500}V, 절연저항 ${c.ins === '0.5 MΩ' ? '1.0 MΩ' : '0.5 MΩ'} 이상`
      ]);
      return {
        type: 'mcq',
        text: `KEC에 따라 "${c.name}"의 절연성능을 확인할 때 적용하는 직류 시험전압과 절연저항 기준값으로 옳은 것은?`,
        choices,
        answerIdx,
        formula: `KEC 표 132.1-1:\n${c.name} → 직류 시험전압 ${c.testV} [V], 절연저항 ${c.ins} 이상`,
        tip: `암기 팁: 시험전압은 250V / 500V / 1,000V 2배씩 커지고, 절연저항은 0.5 / 1.0 / 1.0 MΩ 입니다!`
      };
    }
  },
  {
    id: 'kec_pe',
    subj: 'kec',
    topic: '보호도체(PE) 최소 단면적 산정',
    theoryTitle: 'KEC 142.3.2 보호도체(접지선) 최소 단면적 (같은 재질)',
    theoryFormula: '상도체 단면적 S [mm²] 기준 (선도체와 보호도체가 같은 재질일 때):\n· S ≤ 16 mm²         ⇒ 보호도체 = S [mm²]\n· 16 < S ≤ 35 mm²    ⇒ 보호도체 = 16 [mm²]\n· S > 35 mm²         ⇒ 보호도체 = S / 2 [mm²]',
    theoryDesc: 'KEC에서 가장 자주 나오는 계산형 규정 문제입니다! 16 이하 그대로, 16~35 사이 무조건 16, 35 초과 절반(S/2)!',
    hint: 'S ≤ 16 이면 S,  16 < S ≤ 35 이면 16 mm²,  S > 35 이면 S / 2',
    gen() {
      const s = pick([6, 10, 16, 25, 35, 50, 70, 95, 120]);
      const pe = s <= 16 ? s : (s <= 35 ? 16 : s / 2);
      const { choices, answerIdx } = buildNumericChoices(pe, [
        s / 2,
        16,
        s,
        25
      ], 'mm²', 1);
      return {
        type: 'mcq',
        text: `KEC 접지설비 규정에서 설비의 상도체(구리) 단면적이 S = ${s} [mm²]일 때, 같은 재질(구리)을 사용하는 보호도체(PE)의 최소 단면적 기준값은 몇 [mm²]인가? (단, 표에 의한 간편 산정법 적용)`,
        choices,
        answerIdx,
        formula: `상도체 S = ${s} mm²:\n· S ≤ 16 → S  /  16 < S ≤ 35 → 16  /  S > 35 → S/2\n∴ 보호도체 최소 단면적 = ${fmt(pe, 1)} [mm²]`,
        tip: `특히 S = 25 mm²일 때 절반인 12.5 mm²가 아니라 16 mm²라는 점, S = 70 mm²일 때는 절반인 35 mm²라는 점이 단골 출제 포인트입니다.`
      };
    }
  },
  {
    id: 'kec_burial',
    subj: 'kec',
    topic: '지중전선 매설깊이 & 옥내배선 굵기',
    theoryTitle: 'KEC 지중전선로 매설깊이 및 옥내배선 최소 굵기',
    theoryFormula: '· 지중전선 직접매설/관로식 깊이: 중량물 압력 우려 있음 1.0 m 이상 / 기타 0.6 m 이상\n· 저압 옥내배선(구리) 최소 단면적: 전력(조명·동력) 2.5 mm² / 신호·제어 1.5 mm²\n· 인체감전보호용 누전차단기(RCD): 정격감도전류 30 mA 이하, 동작시간 0.03초 이내',
    theoryDesc: '구 기준 지중 매설깊이 1.2m가 KEC에서 1.0m로 개정되었고, 구 기준 단선 지름 1.6mm가 단면적 2.5mm²로 바뀌었습니다.',
    hint: '중량물 압력 우려 장소 지중 매설깊이 = 1.0 m 이상 / 압력 우려 없는 곳 = 0.6 m 이상',
    gen() {
      const askWire = Math.random() < 0.5;
      if (!askWire) {
        const heavy = Math.random() < 0.5;
        const ans = heavy ? 1.0 : 0.6;
        const { choices, answerIdx } = buildNumericChoices(ans, [1.2, heavy ? 0.6 : 1.0, 1.5, 0.8], 'm', 1);
        return {
          type: 'mcq',
          text: `KEC에 따라 지중전선로를 매설할 때, 차량 기타 중량물의 압력을 받을 우려가 "${heavy ? '있는' : '없는'}" 장소의 최소 매설 깊이는 몇 [m] 이상인가?`,
          choices,
          answerIdx,
          formula: `KEC 334.1 (지중전선로의 시설):\n중량물 압력 우려 있음 → 1.0 m 이상,  압력 우려 없음 → 0.6 m 이상`,
          tip: `옛날 기출문제집의 '1.2m' 해설을 보면 구 기준입니다. KEC는 1.0m / 0.6m 입니다!`
        };
      } else {
        const power = Math.random() < 0.5;
        const ans = power ? 2.5 : 1.5;
        const { choices, answerIdx } = buildNumericChoices(ans, [power ? 1.5 : 2.5, 4.0, 6.0, 0.75], 'mm²', 2);
        return {
          type: 'mcq',
          text: `KEC 저압 옥내배선 규정에서 "${power ? '조명 및 동력용 일반 전력회로' : '전광표시·출퇴표시·제어회로용 배선'}"에 사용하는 구리 절연전선의 최소 단면적은 몇 [mm²] 이상인가?`,
          choices,
          answerIdx,
          formula: `KEC 표 232.11-1:\n일반 전력(조명·동력) 회로 구리선 → 2.5 mm² 이상 (알루미늄 16 mm²)\n신호·제어 회로 구리선 → 1.5 mm² 이상`,
          tip: `일반 콘센트·조명·동력 옥내배선 구리선은 2.5 mm² 이상이 기본입니다.`
        };
      }
    }
  },
  {
    id: 'kec_ground_wire',
    subj: 'kec',
    topic: '접지도체 최소 굵기 & 절연내력 시험',
    theoryTitle: 'KEC 접지도체 최소 단면적 & 절연내력 시험시간',
    theoryFormula: '· 땅속 매설 접지도체(기계적 보호X, 부식방지O): 구리 16 mm², 철 16 mm²(아연도금)\n· 피뢰시스템 연결 접지도체: 구리 16 mm², 알루미늄 25 mm², 철 50 mm²\n· 전로 및 변압기 절연내력 시험 전압 인가 시간: 연속 10분간',
    theoryDesc: '피뢰시스템 접속 접지도체 "구리 16 / 알루미늄 25 / 철 50 mm²"와 절연내력 시험 "연속 10분간"은 단답형으로도 그대로 나옵니다.',
    hint: '피뢰시스템이 접속되는 접지도체 최소 단면적: 구리 16 mm², 알루미늄 25 mm², 철 50 mm²',
    gen() {
      const mat = pick([
        { name: '구리(Cu)', area: 16 },
        { name: '알루미늄(Al)', area: 25 },
        { name: '철(Fe)', area: 50 }
      ]);
      const { choices, answerIdx } = buildNumericChoices(mat.area, [6, 10, 16, 25, 35, 50], 'mm²', 0);
      return {
        type: 'mcq',
        text: `KEC 규정에서 피뢰시스템이 설치된 설비의 접지도체로 "${mat.name}"을 사용할 때 요구되는 최소 단면적은 몇 [mm²]인가?`,
        choices,
        answerIdx,
        formula: `KEC 142.3.1 (피뢰시스템 접속 접지도체):\n구리 16 mm² 이상 / 알루미늄 25 mm² 이상 / 철 50 mm² 이상`,
        tip: `"구리 16 · 알루미늄 25 · 철 50" 세 숫자를 세트로 묶어 외워두면 매우 편합니다!`
      };
    }
  }
];

// ============================================================================
// KEC 1분 OX 스피드 암기 덱 (12개 핵심 개정 포인트)
// ============================================================================
const KEC_OX_ITEMS = [
  {
    t: 'KEC에서 저압의 범위는 직류 1,500 [V] 이하, 교류 1,000 [V] 이하이다.',
    f: 'KEC에서 저압의 범위는 직류 750 [V] 이하, 교류 600 [V] 이하이다.',
    rule: 'KEC 112: 저압은 DC 1,500V 이하, AC 1,000V 이하 (고압은 이를 초과 ~ 7,000V 이하)',
    tip: 'DC 750V / AC 600V는 폐지된 구 기준입니다.'
  },
  {
    t: '지중전선로를 중량물의 압력을 받을 우려가 있는 장소에 직접 매설할 때 매설 깊이는 1.0 [m] 이상이어야 한다.',
    f: '지중전선로를 중량물의 압력을 받을 우려가 있는 장소에 직접 매설할 때 매설 깊이는 1.2 [m] 이상이어야 한다.',
    rule: 'KEC 334.1: 압력 우려 있음 1.0 m 이상 / 압력 우려 없음 0.6 m 이상',
    tip: '구 기준 1.2 m가 KEC에서 1.0 m로 완화·개정되었습니다.'
  },
  {
    t: '사용전압 380 [V]인 일반 저압 전로의 절연저항 측정 시 시험전압은 DC 500 [V]이고 절연저항은 1.0 [MΩ] 이상이어야 한다.',
    f: '사용전압 220 [V]인 일반 저압 전로의 절연저항은 KEC 기준상 0.2 [MΩ] 이상이면 적합하다.',
    rule: 'KEC 표 132.1-1: SELV·PELV 0.5 MΩ / 500V 이하 일반 1.0 MΩ / 500V 초과 1.0 MΩ',
    tip: '구 기준(0.1 / 0.2 / 0.4 MΩ) 함정에 주의하세요!'
  },
  {
    t: '인체 감전보호용 누전차단기(RCD)는 정격감도전류 30 [mA] 이하, 동작시간 0.03 [초] 이내의 것을 사용한다.',
    f: '인체 감전보호용 누전차단기(RCD)는 정격감도전류 100 [mA] 이하, 동작시간 0.1 [초] 이내의 것을 사용한다.',
    rule: 'KEC 211.2: 인체감전보호용 누전차단기 → 30 mA 이하, 0.03초 이내',
    tip: '필기·실기 공통 1순위 암기 수치입니다.'
  },
  {
    t: '저압 옥내배선의 일반 전력회로(조명·동력)에 사용하는 구리 절연전선의 최소 단면적은 2.5 [mm²] 이상이다.',
    f: '저압 옥내배선의 일반 전력회로(조명·동력)에 사용하는 구리 절연전선은 1.5 [mm²] 이상이면 모두 사용 가능하다.',
    rule: 'KEC 표 232.11-1: 일반 전력회로 구리 2.5 mm² 이상 / 신호·제어회로 구리 1.5 mm² 이상',
    tip: '1.5 mm²는 표시·제어회로용입니다.'
  },
  {
    t: '상도체(구리)의 단면적이 25 [mm²]일 때, 간편 산정표에 의한 구리 보호도체(PE)의 최소 단면적은 16 [mm²]이다.',
    f: '상도체(구리)의 단면적이 25 [mm²]일 때, 간편 산정표에 의한 구리 보호도체(PE)의 최소 단면적은 절반인 12.5 [mm²]이다.',
    rule: 'KEC 표 142.3-1: S ≤ 16 → S  /  16 < S ≤ 35 → 16 mm²  /  S > 35 → S/2',
    tip: '16 초과 35 이하 구간은 절반이 아니라 무조건 16 mm²입니다!'
  },
  {
    t: '고압 및 특고압 전로·변압기의 절연내력 시험 시 시험전압을 연속하여 10분간 가하여 견디어야 한다.',
    f: '고압 및 특고압 전로·변압기의 절연내력 시험 시 시험전압을 연속하여 1분간만 가하여 견디면 된다.',
    rule: 'KEC 133: 전로 및 기기의 절연내력 시험전압 연속 10분간 인가',
    tip: '절연내력 시험 시간은 항상 "연속 10분간"입니다.'
  },
  {
    t: '보호도체(PE)의 식별 색상은 녹색-노란색 두 가지 색의 조합(복합색)으로 표시해야 한다.',
    f: 'KEC에서 중성선(N)의 식별 색상은 회색이고, 보호도체(PE)는 청색으로 표시한다.',
    rule: 'KEC 122.5: 상도체(갈·흑·회), 중성선 N(청색), 보호도체 PE(녹색-노란색 교차)',
    tip: '갈-흑-회(L1-L2-L3), 청색(N), 녹/노(PE) 색상 규정은 매 회차 출제됩니다!'
  },
  {
    t: '3상 4선식 배전선로에서 상도체 L1, L2, L3의 표준 식별 색상은 각각 갈색, 흑색, 회색이다.',
    f: 'KEC에서 3상 교류 상도체 L1, L2, L3의 표준 식별 색상은 흑색, 적색, 청색이다.',
    rule: 'KEC 122.5: L1(갈색) - L2(흑색) - L3(회색) - N(청색)',
    tip: '옛날 흑·적·청·백 색상은 폐지되었고 KEC에서는 "갈·흑·회 + 청(N)"입니다!'
  },
  {
    t: '피뢰시스템이 접속되는 접지도체를 철(강재)로 시공할 경우 최소 단면적은 50 [mm²] 이상이어야 한다.',
    f: '피뢰시스템이 접속되는 접지도체는 구리·알루미늄·철 재질에 관계없이 모두 16 [mm²] 이상이면 된다.',
    rule: 'KEC 142.3.1: 피뢰시스템 연결 접지도체 → 구리 16 mm², 알루미늄 25 mm², 철 50 mm²',
    tip: '구리 16 / 알루미늄 25 / 철 50 세트를 꼭 구분하세요.'
  },
  {
    t: '금속관 배선이나 합성수지관 배선 시 관 안에는 전선의 접속점이 없도록 시설해야 한다.',
    f: '합성수지관(CD관·PVC관) 배선의 경우 절연테이프로 3회 이상 감으면 관 내부에서 전선을 직접 접속할 수 있다.',
    rule: 'KEC 232.12 / 232.13: 전선관 내부에는 전선의 접속점을 두어서는 안 된다 (아울렛박스·풀박스 내부에서만 접속)',
    tip: '모든 관 배선은 관 내부 전선 접속 절대 금지(박스 내부 접속 원칙)입니다.'
  },
  {
    t: '저압 가공전선이 도로를 횡단하는 경우 지표상 높이는 6 [m] 이상이어야 한다.',
    f: '저압 가공전선이 도로를 횡단하는 경우 지표상 높이는 5 [m] 이상이면 된다.',
    rule: 'KEC 332: 저압·고압 가공전선 높이 → 도로 횡단 6 m 이상, 일반 장소 5 m 이상 (철도·궤도 횡단 6.5 m 이상)',
    tip: '일반 5m, 도로 횡단 6m, 철도 횡단 6.5m 순서로 기억하세요.'
  }
];

function generateKecOx() {
  const item = pick(KEC_OX_ITEMS);
  const isTrue = Math.random() < 0.5;
  return {
    id: 'kec_ox_mode',
    subj: 'kec',
    topic: 'KEC 1분 OX 최신 규정',
    type: 'ox',
    hint: '구 판단기준(750/600V, 1.2m, 0.1~0.4MΩ, 흑적청백)과 최신 KEC 개정 수치를 비교해 보세요!',
    text: isTrue ? item.t : item.f,
    choices: ['⭕ O (맞음)', '❌ X (틀림)'],
    answerIdx: isTrue ? 0 : 1,
    formula: item.rule,
    tip: item.tip
  };
}
