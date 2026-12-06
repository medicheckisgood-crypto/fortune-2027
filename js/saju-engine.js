/* 3단계: 브라우저 내장 표준 API 및 천문 절기 수식 기반 순수 JS 사주 계산 엔진 (외부 전송 0건) */
(function (global) {
  'use strict';

  const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const STEMS_HJ = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const STEM_EL = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  const STEM_CHARACTER = [
    '갑목(甲木) · 곧게 뻗어 오르는 큰 나무의 기운',
    '을목(乙木) · 유연하게 적응하며 피어나는 화초의 기운',
    '병화(丙火) · 세상을 밝게 비추는 태양의 기운',
    '정화(丁火) · 은은하고 따뜻하게 집중하는 등불의 기운',
    '무토(戊土) · 묵직하게 중심을 지키는 큰 산의 기운',
    '기토(己土) · 만물을 포용하고 길러내는 대지의 기운',
    '경금(庚金) · 단단한 결단력으로 길을 여는 바위의 기운',
    '신금(辛金) · 섬세하고 정교하게 빛나는 보석의 기운',
    '임수(壬水) · 넓고 깊게 흐르며 지혜를 모으는 큰 바다의 기운',
    '계수(癸水) · 촉촉하게 스며들어 생명을 깨우는 단비의 기운'
  ];

  const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const BRANCHES_HJ = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const BRANCH_EL = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];

  // 지지별 지장간 오행 비율 (정밀 오행 분포 산출용)
  const HIDDEN_STEMS = [
    [['수', 100]],                         // 자
    [['토', 60], ['수', 30], ['금', 10]],  // 축
    [['목', 60], ['화', 30], ['토', 10]],  // 인
    [['목', 100]],                         // 묘
    [['토', 60], ['목', 30], ['수', 10]],  // 진
    [['화', 60], ['금', 30], ['토', 10]],  // 사
    [['화', 70], ['토', 30]],              // 오
    [['토', 60], ['화', 30], ['목', 10]],  // 미
    [['금', 60], ['수', 30], ['토', 10]],  // 신
    [['금', 100]],                         // 유
    [['토', 60], ['금', 30], ['화', 10]],  // 술
    [['수', 70], ['목', 30]]               // 해
  ];

  const TEN_GOD_NAMES = [
    '비견(주체성·독립)',
    '겁재(추진력·경쟁)',
    '식신(표현·여유)',
    '상관(창의·변화)',
    '편재(확장·활동재)',
    '정재(안정·실속재)',
    '편관(도전·책임)',
    '정관(명예·성실)',
    '편인(직관·기획)',
    '정인(학업·귀인)'
  ];

  const LUCKY_BY_ELEMENT = {
    '목': { color: '포레스트 그린 · 청록', nums: '3, 8', routine: '아침 기상 후 가벼운 스트레칭과 눈의 피로를 푸는 휴식이 활력을 높여줍니다.' },
    '화': { color: '코랄 · 테라코타 레드', nums: '2, 7', routine: '규칙적인 수면 시간을 지키고 낮 동안 햇빛을 받으며 가볍게 걷는 습관이 좋습니다.' },
    '토': { color: '웜 베이지 · 머스타드', nums: '5, 10', routine: '일정한 식사 시간을 유지하고 식후 20분 정도 천천히 산책하며 소화 리듬을 챙기세요.' },
    '금': { color: '퓨어 화이트 · 실버', nums: '4, 9', routine: '실내 온·습도를 쾌적하게 유지하고 깊은 호흡을 동반한 유산소 운동을 권장합니다.' },
    '수': { color: '딥 네이비 · 블루', nums: '1, 6', routine: '충분한 수분 섭취와 저녁 시간 족욕·반신욕으로 에너지를 차분히 재충전해 보세요.' }
  };

  // 브라우저 내장 중국/한국 음력 달력 포맷터
  const lunarFormatter = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });

  function getLunarPartsFromSolar(y, m, d) {
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const parts = lunarFormatter.formatToParts(dt);
    let relatedYear = y;
    let monthStr = '';
    let day = 1;
    for (const p of parts) {
      if (p.type === 'relatedYear') relatedYear = parseInt(p.value, 10);
      if (p.type === 'month') monthStr = p.value;
      if (p.type === 'day') day = parseInt(p.value, 10);
    }
    const isLeap = monthStr.includes('bis');
    const month = parseInt(monthStr.replace('bis', ''), 10);
    return { year: relatedYear, month, isLeap, day };
  }

  function convertLunarToSolar(ly, lm, ld, isLeap) {
    const startMs = Date.UTC(ly, lm - 1, ld) - 15 * 86400000;
    for (let i = 0; i <= 85; i++) {
      const cur = new Date(startMs + i * 86400000);
      const sy = cur.getUTCFullYear();
      const sm = cur.getUTCMonth() + 1;
      const sd = cur.getUTCDate();
      const lp = getLunarPartsFromSolar(sy, sm, sd);
      if (lp.year === ly && lp.month === lm && lp.day === ld && lp.isLeap === isLeap) {
        return { y: sy, m: sm, d: sd };
      }
    }
    return null;
  }

  // 한국 서머타임 시행 구간 판별
  function isKoreaDST(y, m, d) {
    const md = m * 100 + d;
    if (y === 1948 && md >= 601 && md <= 912) return true;
    if (y === 1949 && md >= 403 && md <= 910) return true;
    if (y === 1950 && md >= 401 && md <= 909) return true;
    if (y === 1951 && md >= 506 && md <= 908) return true;
    if (y === 1955 && md >= 505 && md <= 908) return true;
    if (y === 1956 && md >= 520 && md <= 929) return true;
    if (y === 1957 && md >= 505 && md <= 921) return true;
    if (y === 1958 && md >= 504 && md <= 920) return true;
    if (y === 1959 && md >= 503 && md <= 919) return true;
    if (y === 1960 && md >= 501 && md <= 917) return true;
    if (y === 1987 && md >= 510 && md <= 1010) return true;
    if (y === 1988 && md >= 508 && md <= 1008) return true;
    return false;
  }

  // 1954.03.21 ~ 1961.08.09 동경 127.5도 표준시 사용 구간 판별
  function isKoreaUTC830(y, m, d) {
    const ymd = y * 10000 + m * 100 + d;
    return ymd >= 19540321 && ymd <= 19610809;
  }

  // J2000 태양 황경 기반 12절기 절입 시각(UTC ms) 산출
  function getSolarTermUTC(year, termIndex) {
    const targetLon = (315 + termIndex * 30) % 360;
    const approxMonth = ((termIndex + 1) % 12) + 1;
    const approxYear = termIndex === 11 ? year + 1 : year;
    let jd = Date.UTC(approxYear, approxMonth - 1, 6, 0, 0, 0) / 86400000 + 2440587.5;

    for (let i = 0; i < 6; i++) {
      const T = (jd - 2451545.0) / 36525.0;
      const L0 = (280.46646 + 36000.76983 * T + 0.0003032 * T * T) % 360;
      const M = ((357.52911 + 35999.05029 * T - 0.0001537 * T * T) * Math.PI) / 180;
      const C =
        (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
        (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
        0.000289 * Math.sin(3 * M);
      const omega = ((125.04 - 1934.136 * T) * Math.PI) / 180;
      let appLon = (L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) % 360;
      if (appLon < 0) appLon += 360;
      let diff = targetLon - appLon;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      jd += (diff / 360) * 365.2422;
    }
    return (jd - 2440587.5) * 86400000;
  }

  function getTenGod(meStem, targetStem) {
    const meEl = Math.floor(meStem / 2);
    const tgEl = Math.floor(targetStem / 2);
    const rel = (tgEl - meEl + 5) % 5;
    const sameYY = meStem % 2 === targetStem % 2 ? 0 : 1;
    return TEN_GOD_NAMES[rel * 2 + sameYY];
  }

  function calculate(params) {
    const {
      name,
      gender,
      calType,
      year,
      month,
      day,
      timeStr,
      regionOffset,
      timeUnknown
    } = params;

    // 1. 양력 변환
    let solar = { y: year, m: month, d: day };
    if (calType === 'lunar' || calType === 'leap') {
      const converted = convertLunarToSolar(year, month, day, calType === 'leap');
      if (!converted) {
        return { error: '입력하신 음력(또는 윤달) 날짜가 달력에 존재하지 않습니다. 날짜를 다시 확인해 주세요.' };
      }
      solar = converted;
    } else {
      const testDt = new Date(Date.UTC(year, month - 1, day));
      if (
        testDt.getUTCFullYear() !== year ||
        testDt.getUTCMonth() + 1 !== month ||
        testDt.getUTCDate() !== day
      ) {
        return { error: '존재하지 않는 양력 날짜입니다. 월과 일을 다시 확인해 주세요.' };
      }
    }

    // 2. 시간 보정 (표준시 · 서머타임 · 출생 지역 경도)
    const [rawH, rawM] = timeUnknown ? [12, 0] : timeStr.split(':').map(Number);
    let offsetMin = 0;
    const notes = [];

    if (isKoreaUTC830(solar.y, solar.m, solar.d)) {
      const adj = Number(regionOffset) + 30;
      offsetMin += adj;
      notes.push(`1954~61 표준시 보정(${adj >= 0 ? '+' : ''}${adj}분)`);
    } else {
      offsetMin += Number(regionOffset);
      if (Number(regionOffset) !== 0) {
        notes.push(`자연시 보정(${regionOffset}분)`);
      } else {
        notes.push('표준시 그대로 적용');
      }
    }

    if (!timeUnknown && isKoreaDST(solar.y, solar.m, solar.d)) {
      offsetMin -= 60;
      notes.push('서머타임(-60분)');
    }

    const rawUtcMs = Date.UTC(solar.y, solar.m - 1, solar.d, rawH - 9, rawM, 0);
    const corrUtcMs = rawUtcMs + offsetMin * 60000;
    const corrKst = new Date(corrUtcMs + 9 * 3600000);

    const cy = corrKst.getUTCFullYear();
    const cm = corrKst.getUTCMonth() + 1;
    const cd = corrKst.getUTCDate();
    const ch = corrKst.getUTCHours();
    const cmin = corrKst.getUTCMinutes();

    // 3. 년주 및 월주 (입춘 및 12절기 절입 시각 기준)
    const ipchunUtc = getSolarTermUTC(cy, 0);
    const sajuYear = rawUtcMs < ipchunUtc ? cy - 1 : cy;

    let monthBranchIdx = 2;
    const termTimes = [];
    for (let t = 0; t < 12; t++) {
      termTimes.push(getSolarTermUTC(sajuYear, t));
    }
    for (let t = 11; t >= 0; t--) {
      if (rawUtcMs >= termTimes[t]) {
        monthBranchIdx = (t + 2) % 12;
        break;
      }
    }

    const yearStemIdx = (((sajuYear - 4) % 10) + 10) % 10;
    const yearBranchIdx = (((sajuYear - 4) % 12) + 12) % 12;

    const monthStartStem = ((yearStemIdx % 5) * 2 + 2) % 10;
    const monthOrder = (monthBranchIdx - 2 + 12) % 12;
    const monthStemIdx = (monthStartStem + monthOrder) % 10;

    // 4. 일주 (1900-01-01 = 갑술일 60갑자 인덱스 10 기준)
    const baseUtc = Date.UTC(1900, 0, 1);
    const targetDayUtc = Date.UTC(cy, cm - 1, cd);
    const diffDays = Math.round((targetDayUtc - baseUtc) / 86400000);
    const day60 = (((10 + diffDays) % 60) + 60) % 60;
    const dayStemIdx = day60 % 10;
    const dayBranchIdx = day60 % 12;

    // 5. 시주 (시간 미상 시 null 처리, 야자시 23:00~23:59 지원)
    let hourPillar = null;
    let isYajasi = false;
    if (!timeUnknown) {
      let hourBranchIdx;
      let hourStemIdx;
      if (ch === 23) {
        isYajasi = true;
        hourBranchIdx = 0;
        const nextDayStem = (dayStemIdx + 1) % 10;
        hourStemIdx = ((nextDayStem % 5) * 2) % 10;
      } else {
        hourBranchIdx = Math.floor((ch + 1) / 2) % 12;
        const hourStartStem = ((dayStemIdx % 5) * 2) % 10;
        hourStemIdx = (hourStartStem + hourBranchIdx) % 10;
      }
      hourPillar = {
        stemIdx: hourStemIdx,
        branchIdx: hourBranchIdx,
        hangul: `${STEMS[hourStemIdx]}${BRANCHES[hourBranchIdx]}`,
        hanja: `${STEMS_HJ[hourStemIdx]}${BRANCHES_HJ[hourBranchIdx]}`,
        element: `${STEM_EL[hourStemIdx]} · ${BRANCH_EL[hourBranchIdx]}`
      };
    }

    const makePillar = (sIdx, bIdx) => ({
      stemIdx: sIdx,
      branchIdx: bIdx,
      hangul: `${STEMS[sIdx]}${BRANCHES[bIdx]}`,
      hanja: `${STEMS_HJ[sIdx]}${BRANCHES_HJ[bIdx]}`,
      element: `${STEM_EL[sIdx]} · ${BRANCH_EL[bIdx]}`
    });

    const pillars = {
      hour: hourPillar,
      day: makePillar(dayStemIdx, dayBranchIdx),
      month: makePillar(monthStemIdx, monthBranchIdx),
      year: makePillar(yearStemIdx, yearBranchIdx)
    };

    // 6. 오행 분포 (천간 100 + 지지 지장간 100 가중치 합산)
    const elRaw = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    const stemsList = [yearStemIdx, monthStemIdx, dayStemIdx];
    const branchesList = [yearBranchIdx, monthBranchIdx, dayBranchIdx];
    if (hourPillar) {
      stemsList.push(hourPillar.stemIdx);
      branchesList.push(hourPillar.branchIdx);
    }

    stemsList.forEach((s) => {
      elRaw[STEM_EL[s]] += 100;
    });
    branchesList.forEach((b) => {
      HIDDEN_STEMS[b].forEach(([el, weight]) => {
        elRaw[el] += weight;
      });
    });

    const totalScore = Object.values(elRaw).reduce((a, b) => a + b, 0);
    const elements = {};
    let sumPct = 0;
    const keys = ['목', '화', '토', '금', '수'];
    keys.forEach((k, idx) => {
      if (idx < keys.length - 1) {
        const pct = Math.round((elRaw[k] / totalScore) * 100);
        elements[k] = pct;
        sumPct += pct;
      } else {
        elements[k] = Math.max(0, 100 - sumPct);
      }
    });

    const sortedEls = Object.entries(elements).sort((a, b) => b[1] - a[1]);
    const strongEl = sortedEls[0][0];
    const weakEl = sortedEls[sortedEls.length - 1][0];

    // 7. 2027년 정미년(丁=3, 未=7) 세운 십성 및 합충
    const seunStemGod = getTenGod(dayStemIdx, 3);
    const seunBranchGod = getTenGod(dayStemIdx, 5);
    const relations = [];
    if (branchesList.includes(6)) relations.push('오미합(화합)');
    if (branchesList.includes(3) || branchesList.includes(11)) relations.push('해묘미 삼합(협력)');
    if (branchesList.includes(1)) relations.push('축미충(변화)');
    if (branchesList.includes(10)) relations.push('술미형(조율)');
    if (relations.length === 0) relations.push('안정·조화 흐름');

    // 8. 2027년 1~12월 월별 리듬 지수 계산
    const monthPillars2027 = [
      [9, 1], [8, 2], [9, 3], [0, 4], [1, 5], [2, 6],
      [3, 7], [4, 8], [5, 9], [6, 10], [7, 11], [8, 0]
    ];
    const monthlyScores = monthPillars2027.map(([ms, mb], i) => {
      let score = 74;
      if (STEM_EL[ms] === weakEl || BRANCH_EL[mb] === weakEl) score += 13;
      if (STEM_EL[ms] === strongEl && elements[strongEl] >= 40) score -= 7;
      if ((dayBranchIdx + mb) % 12 === 1) score += 7;
      if (Math.abs(dayBranchIdx - mb) === 6) score -= 6;
      score += ((day60 * (i + 3)) % 7) - 3;
      return {
        month: i + 1,
        pillar: `${STEMS[ms]}${BRANCHES[mb]}월`,
        score: Math.max(60, Math.min(96, score))
      };
    });

    const rankedMonths = [...monthlyScores].sort((a, b) => b.score - a.score);
    const peakMonths = [rankedMonths[0].month, rankedMonths[1].month];
    const restMonths = [rankedMonths[11].month, rankedMonths[10].month];

    return {
      error: null,
      meta: {
        name: name || '나',
        gender,
        calType,
        inputDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        solarDate: `${solar.y}년 ${solar.m}월 ${solar.d}일`,
        solarYear: solar.y,
        timeUnknown,
        correctedTime: timeUnknown
          ? '시간 미상'
          : `${String(ch).padStart(2, '0')}:${String(cmin).padStart(2, '0')}`,
        offsetNote: notes.join(' + ') + (isYajasi ? ' · 야자시 기준' : '')
      },
      pillars,
      dayMaster: {
        stemIdx: dayStemIdx,
        hangul: STEMS[dayStemIdx],
        hanja: STEMS_HJ[dayStemIdx],
        element: STEM_EL[dayStemIdx],
        characterText: STEM_CHARACTER[dayStemIdx]
      },
      elements,
      strongEl,
      weakEl,
      lucky: LUCKY_BY_ELEMENT[weakEl],
      seun2027: {
        stemGod: seunStemGod,
        branchGod: seunBranchGod,
        relations: relations.join(', ')
      },
      monthlyScores,
      peakMonths,
      restMonths
    };
  }

  global.SajuEngine = { calculate };
})(window);