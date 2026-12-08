/* 4단계 완성판: 입력 폼 검증, 사주 엔진 실행, 개인별 운세 콘텐츠 매트릭스 및 오행·연령별 건강정보 렌더링 */
document.addEventListener('DOMContentLoaded', () => {
  const yearSelect = document.getElementById('birthYear');
  const monthSelect = document.getElementById('birthMonth');
  const daySelect = document.getElementById('birthDay');
  const timeUnknownCheck = document.getElementById('timeUnknown');
  const birthTimeSelect = document.getElementById('birthTime');
  const fortuneForm = document.getElementById('fortuneForm');
  const inputView = document.getElementById('inputView');
  const resultView = document.getElementById('resultView');
  const btnBackToInput = document.getElementById('btnBackToInput');

  // 연도(1930~2026), 월(1~12), 일(1~31) 옵션 초기화
  for (let y = 2026; y >= 1930; y--) {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = `${y}년`;
    if (y === 1985) opt.selected = true;
    yearSelect.appendChild(opt);
  }

  for (let m = 1; m <= 12; m++) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = `${m}월`;
    if (m === 6) opt.selected = true;
    monthSelect.appendChild(opt);
  }

  for (let d = 1; d <= 31; d++) {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = `${d}일`;
    if (d === 15) opt.selected = true;
    daySelect.appendChild(opt);
  }

  // '태어난 시간 모름' 체크 시 시간 선택 비활성화
  timeUnknownCheck.addEventListener('change', () => {
    birthTimeSelect.disabled = timeUnknownCheck.checked;
  });

  // 폼 제출 및 사주·운세 계산 실행
  fortuneForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const rawName = document.getElementById('userName').value.trim();
    const gender = document.querySelector('input[name="gender"]:checked').value;
    const calType = document.querySelector('input[name="calType"]:checked').value;
    const year = parseInt(yearSelect.value, 10);
    const month = parseInt(monthSelect.value, 10);
    const day = parseInt(daySelect.value, 10);
    const timeUnknown = timeUnknownCheck.checked;
    const timeStr = birthTimeSelect.value;
    const regionOffset = parseInt(document.getElementById('birthRegion').value, 10);

    const res = window.SajuEngine.calculate({
      name: rawName || '나',
      gender,
      calType,
      year,
      month,
      day,
      timeStr,
      regionOffset,
      timeUnknown
    });

    if (res.error) {
      alert(res.error);
      return;
    }

    const texts = window.FortuneData.generate(res);
    renderResult(res, texts);

    inputView.classList.remove('active');
    resultView.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 다시 입력하기 버튼
  btnBackToInput.addEventListener('click', () => {
    resultView.classList.remove('active');
    inputView.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function renderResult(res, texts) {
    const calMap = { solar: '양력', lunar: '음력(평달)', leap: '음력(윤달)' };
    const genderLabel = res.meta.gender === 'M' ? '남성' : '여성';
    const timeLabel = res.meta.timeUnknown
      ? '태어난 시간 미상'
      : `${birthTimeSelect.options[birthTimeSelect.selectedIndex].text.split(' ')[0]} (보정 ${res.meta.correctedTime})`;

    document.getElementById('resUserBadge').textContent = `${res.meta.name}님의 2027년 사주 명반`;
    document.getElementById('resCalcBadge').textContent = res.meta.timeUnknown ? '3주 정밀 산출 완료' : '4주 8글자 산출 완료';
    document.getElementById('resHeadline').textContent = `${res.dayMaster.characterText.split('·')[1].trim()}으로 맞이하는 2027 정미년`;

    const birthDesc =
      res.meta.calType === 'solar'
        ? `양력 ${res.meta.solarDate} · ${timeLabel} · ${genderLabel}`
        : `${calMap[res.meta.calType]} ${res.meta.inputDate} (양력 ${res.meta.solarDate}) · ${timeLabel} · ${genderLabel}`;
    document.getElementById('resBirthSummary').textContent = birthDesc;
    document.getElementById('resCorrectionNote').textContent = `* 계산 기준: ${res.meta.offsetNote}`;

    // 4주(또는 3주) 명반 렌더링
    const hourBox = document.getElementById('pillarHourBox');
    if (res.pillars.hour) {
      hourBox.style.opacity = '1';
      document.getElementById('pillarHour').innerHTML = `${res.pillars.hour.hangul}<small>${res.pillars.hour.hanja}</small>`;
      document.getElementById('pillarHourEl').textContent = res.pillars.hour.element;
    } else {
      hourBox.style.opacity = '0.7';
      document.getElementById('pillarHour').innerHTML = `미상<small>--</small>`;
      document.getElementById('pillarHourEl').textContent = '3주 기준';
    }

    document.getElementById('pillarDay').innerHTML = `${res.pillars.day.hangul}<small>${res.pillars.day.hanja}</small>`;
    document.getElementById('pillarDayEl').textContent = res.pillars.day.element;

    document.getElementById('pillarMonth').innerHTML = `${res.pillars.month.hangul}<small>${res.pillars.month.hanja}</small>`;
    document.getElementById('pillarMonthEl').textContent = res.pillars.month.element;

    document.getElementById('pillarYear').innerHTML = `${res.pillars.year.hangul}<small>${res.pillars.year.hanja}</small>`;
    document.getElementById('pillarYearEl').textContent = res.pillars.year.element;

    // 일간 & 2027 세운 기운
    document.getElementById('resDayMaster').textContent = res.dayMaster.characterText;
    document.getElementById('resSeunRelation').textContent = `${res.seun2027.stemGod} · ${res.seun2027.branchGod} (${res.seun2027.relations})`;

    // 오행 분포 그래프
    document.getElementById('elementsTitle').textContent = res.meta.timeUnknown
      ? '오행 에너지 분포 (3주 6글자 · 지장간 가중치 반영)'
      : '오행 에너지 분포 (4주 8글자 · 지장간 가중치 반영)';

    const elMap = [
      ['목', 'Wood'],
      ['화', 'Fire'],
      ['토', 'Earth'],
      ['금', 'Metal'],
      ['수', 'Water']
    ];
    elMap.forEach(([ko, en]) => {
      const val = res.elements[ko];
      document.getElementById(`bar${en}`).style.width = `${val}%`;
      document.getElementById(`pct${en}`).textContent = `${val}%`;
    });

    // 행운 컬러 & 숫자
    document.getElementById('resLuckyColor').textContent = `${res.lucky.color} (${res.weakEl} 기운 보완)`;
    document.getElementById('resLuckyNums').textContent = res.lucky.nums;

    // 1. 2027년 종합운 & 10. 종합 조언 (fortune-data.js 매트릭스 연결)
    document.getElementById('resTotalTitle').textContent = texts.totalTitle;
    document.getElementById('resTotalLead').textContent = texts.totalLead;
    document.getElementById('resTotalBody').textContent = texts.totalBody;
    document.getElementById('resYearlyAdvice').textContent = texts.yearlyAdvice;

    // 2~6. 분야별 맞춤 운세 (재물·직장·애정·가족·학업)
    document.getElementById('resWealthHead').textContent = texts.wealthHead;
    document.getElementById('resWealthBody').textContent = texts.wealthBody;

    document.getElementById('resCareerHead').textContent = texts.careerHead;
    document.getElementById('resCareerBody').textContent = texts.careerBody;

    document.getElementById('resLoveHead').textContent = texts.loveHead;
    document.getElementById('resLoveBody').textContent = texts.loveBody;

    document.getElementById('resFamilyHead').textContent = texts.familyHead;
    document.getElementById('resFamilyBody').textContent = texts.familyBody;

    document.getElementById('resStudyHead').textContent = texts.studyHead;
    document.getElementById('resStudyBody').textContent = texts.studyBody;

    // 7. 건강관리 운세
    document.getElementById('resHealthTitle').textContent = `${res.weakEl}(${getElementHanja(res.weakEl)}) 기운을 채워주는 2027 건강 리듬`;
    document.getElementById('resHealthLead').textContent = res.lucky.routine;
    document.getElementById('resHealthBody').textContent =
      `현재 사주 원국에서는 ${res.strongEl}(${getElementHanja(res.strongEl)}) 기운이 ${res.elements[res.strongEl]}%로 가장 활발하고, ` +
      `${res.weakEl}(${getElementHanja(res.weakEl)}) 기운이 ${res.elements[res.weakEl]}%로 보완이 필요한 균형을 보입니다. ` +
      `2027년 정미년에는 무리한 일정으로 에너지를 한꺼번에 소모하기보다, 계절의 변화에 맞춰 수면과 휴식 균형을 일정하게 지키는 것이 가장 좋은 건강관리 습관입니다.`;

    // 8. 1~12월 월별 리듬 렌더링
    document.getElementById('resMonthSummary').textContent =
      `${res.meta.name}님의 오행 흐름상 특히 활력이 오르는 달은 ${res.peakMonths[0]}월·${res.peakMonths[1]}월이며, 여유와 휴식이 필요한 달은 ${res.restMonths[0]}월·${res.restMonths[1]}월입니다.`;

    const monthGrid = document.getElementById('monthGrid');
    monthGrid.innerHTML = res.monthlyScores
      .map((item) => {
        const isPeak = res.peakMonths.includes(item.month);
        const isRest = res.restMonths.includes(item.month);
        const cls = isPeak ? 'month-item peak' : isRest ? 'month-item rest' : 'month-item';
        const tag = isPeak ? '기운 상승' : isRest ? '휴식 권장' : `${item.pillar}`;
        const desc = isPeak
          ? `${item.pillar}의 기운이 일간과 조화를 이루어 계획한 일을 추진하기 좋은 흐름입니다.`
          : isRest
          ? `${item.pillar} 시기에는 일정을 무리하게 늘리기보다 컨디션과 수면 리듬을 챙겨보세요.`
          : `${item.pillar}의 흐름 속에서 일상의 균형을 유지하며 차분히 내실을 다지는 달입니다.`;
        return `
          <div class="${cls}">
            <div class="m-top"><strong>${item.month}월</strong><span class="m-tag">${tag}</span></div>
            <p>${desc}</p>
          </div>
        `;
      })
      .join('');

    // 출생연도 + 오행 균형 참고 기반 건강관리 및 정기검진 독려 연동
    const age2027 = 2027 - res.meta.solarYear;
    document.getElementById('bridgeAgeTitle').innerHTML =
      `${res.meta.solarYear}년생(2027년 기준 만 ${age2027}세),<br />올해는 꼭 건강검진 받으세요!`;

    const elementHealthMap = {
      '목': {
        organs: '간 기능, 눈(시력·안구 피로), 근육·인대',
        tip: '과로나 스트레스 누적 시 피로감이 쉽게 쌓일 수 있으므로 충분한 수면과 눈·간 건강 관리에 신경 써보세요.'
      },
      '화': {
        organs: '심혈관·혈압 순환, 자율신경, 수면 리듬',
        tip: '긴장감이 높아지기 쉬운 흐름이므로 규칙적인 유산소 운동과 혈압·혈당 등 기초 순환 지표를 살피는 것이 좋습니다.'
      },
      '토': {
        organs: '위장·소화기 계통, 대사 균형',
        tip: '불규칙한 식사나 자극적인 음식에 부담을 느끼기 쉬우므로 위장 건강과 규칙적인 식습관 유지에 유의해 보세요.'
      },
      '금': {
        organs: '호흡기(기관지·폐), 피부·점막, 대장 리듬',
        tip: '환절기 건조함과 호흡기 컨디션 변화에 민감할 수 있으므로 실내 습도 관리와 유산소 호흡 운동을 권장합니다.'
      },
      '수': {
        organs: '신장·비뇨기, 체액·혈액 순환, 허리·관절',
        tip: '수분 대사와 피로 회복력이 떨어지기 쉬우므로 평소 충분한 물 섭취와 하체·허리 스트레칭, 기초 대사 점검이 도움이 됩니다.'
      }
    };

    const weakInfo = elementHealthMap[res.weakEl] || elementHealthMap['수'];

    let ageTitle = '';
    let ageDesc = '';
    if (age2027 < 20) {
      ageTitle = `1. ${res.meta.name}님의 오행 건강 참고 및 청소년기 검진 포인트`;
      ageDesc =
        `[전통 오행 참고] 사주 원국에서 ${res.weakEl}(${getElementHanja(res.weakEl)}) 기운이 상대적으로 낮아, 전통 명리학에서는 ${weakInfo.organs} 영역의 생활 리듬을 살피는 것을 권장합니다. ${weakInfo.tip} ` +
        `또한 만 19세 이하 청소년기는 성장기 올바른 식습관과 시력·구강·척추 점검이 중요한 시기이므로 올해 꼭 정기 건강검진을 받아보세요.`;
    } else if (age2027 < 40) {
      ageTitle = `1. ${res.meta.name}님의 오행 건강 참고 및 청장년층 검진 포인트`;
      ageDesc =
        `[전통 오행 참고] 사주 원국에서 ${res.weakEl}(${getElementHanja(res.weakEl)}) 기운이 상대적으로 낮아, 전통 명리학에서는 ${weakInfo.organs} 영역의 생활 리듬을 살피는 것을 권장합니다. ${weakInfo.tip} ` +
        `특히 20~30대는 직장·학업 스트레스로 증상이 없어도 대사 지표가 변하기 쉬운 시기이므로 올해는 꼭 정기 건강검진을 받으세요!`;
    } else if (age2027 < 65) {
      ageTitle = `1. ${res.meta.name}님의 오행 건강 참고 및 중장년층 검진 포인트`;
      ageDesc =
        `[전통 오행 참고] 사주 원국에서 ${res.weakEl}(${getElementHanja(res.weakEl)}) 기운이 상대적으로 낮아, 전통 명리학에서는 ${weakInfo.organs} 영역의 생활 리듬을 살피는 것을 권장합니다. ${weakInfo.tip} ` +
        `특히 40~64세 중장년층은 심뇌혈관 질환과 주요 암의 조기 발견이 무엇보다 중요한 시기이므로, 올해는 꼭 정기 건강검진을 받으세요!`;
    } else {
      ageTitle = `1. ${res.meta.name}님의 오행 건강 참고 및 시니어층 검진 포인트`;
      ageDesc =
        `[전통 오행 참고] 사주 원국에서 ${res.weakEl}(${getElementHanja(res.weakEl)}) 기운이 상대적으로 낮아, 전통 명리학에서는 ${weakInfo.organs} 영역의 생활 리듬을 살피는 것을 권장합니다. ${weakInfo.tip} ` +
        `특히 65세 이상 시니어층은 만성질환 관리와 근력·골밀도·인지 건강의 주기적 점검이 필수적이므로, 올해는 꼭 정기 건강검진을 받으세요!`;
    }
    document.getElementById('ageGuideHeading').textContent = ageTitle;
    document.getElementById('ageGuideText').textContent = ageDesc;
  }

  function getElementHanja(el) {
    return { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' }[el] || '';
  }
});