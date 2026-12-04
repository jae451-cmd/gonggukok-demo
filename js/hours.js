/* 병원 운영시간 표시 (순수 함수). hours = { 월:'18:00~23:00', …, 일:'1, 2, 3, 4, 5 째주 09:00~18:00', 공휴:'…' }
 * 시험: node web/tests/data.test.js */
(function (root) {
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const ORDER = ['월', '화', '수', '목', '금', '토', '일'];
  // "1, 2, 3, 4, 5 째주 09:00~18:00" → 매주라서 주차 표시는 뺌. 일부 주만이면 "1·3째주 09:00~18:00"
  function clean(v) {
    if (!v || /^-+$/.test(String(v).trim())) return ''; // 원문 "-" = 시간 없음(휴진인지 확실치 않음 → 화면에서 "전화로 확인")
    const m = String(v).match(/^([\d,\s]+)째주\s*(.*)$/);
    if (!m) return String(v).trim();
    const weeks = m[1].split(',').map((s) => s.trim()).filter(Boolean);
    return weeks.length >= 5 ? m[2].trim() : `${weeks.join('·')}째주 ${m[2].trim()}`;
  }
  // 오늘 요일 시간. 원문에 그 요일이 없으면 '' (휴진인지 알 수 없음 → 화면에서 "원문 확인")
  function todayHours(hours, date) {
    const day = DAYS[date.getDay()];
    return { day, text: clean(hours && hours[day]) };
  }
  // 같은 시간인 연속 요일 묶기: ["월~금 18:00~23:00", "토·일 09:00~18:00", "공휴일 09:00~18:00"]
  function weekSummary(hours) {
    if (!hours) return [];
    const out = [];
    let i = 0;
    while (i < ORDER.length) {
      const v = clean(hours[ORDER[i]]);
      let j = i;
      while (j + 1 < ORDER.length && clean(hours[ORDER[j + 1]]) === v) j++;
      if (v) out.push(`${j === i ? ORDER[i] : j === i + 1 ? ORDER[i] + '·' + ORDER[j] : ORDER[i] + '~' + ORDER[j]} ${v}`);
      i = j + 1;
    }
    if (hours['공휴']) out.push(`공휴일 ${clean(hours['공휴'])}`);
    return out;
  }
  const api = { clean, todayHours, weekSummary };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HOURS = api;
})(typeof window !== 'undefined' ? window : globalThis);
