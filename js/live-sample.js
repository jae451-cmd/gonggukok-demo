/* 가상 방송만 사용. 날짜는 방문일 기준이며 실제 구매 링크가 없습니다. */
(() => {
  const stamp = (offset, hour, minute = 0) => {
    const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(hour, minute, 0, 0);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const current = new Date(), hour = current.getHours(), minute = current.getMinutes();
  const names = ['보송 기저귀 한 달 준비', '도톰 물티슈 묶음', '첫 이유식 큐브와 간식', '아이랑 먹는 쌀과자', '차곡차곡 원목 블록', '포근한 겨울 외출복', '가벼운 첫 걸음 신발', '가볍게 접는 외출 유모차', '우리 집 아기 의자', '포근한 목욕 시간', '수유 병과 보틀워머', '겨울 방한 우주복', '말랑 촉감 놀이 시간', '오늘의 이유식 준비'];
  const cats = ['기저귀·물티슈', '이유식·간식', '장난감', '옷·신발', '가구·용품'];
  const catIndexes = [0,0,1,1,2,3,3,4,4,4,4,3,2,1];
  SAMPLE_DATA.lives = names.map((title, i) => {
    const offset = i < 2 ? -1 : i < 6 ? 0 : i < 10 ? 1 : 2;
    return {
      id: `live-${i + 1}`, start: stamp(offset, i === 2 ? hour : i < 6 && i > 2 ? hour + i - 2 : 9 + (i % 5) * 2, i >= 2 && i < 6 ? minute : 0),
      end: stamp(offset, i === 2 ? hour + 1 : i < 6 && i > 2 ? hour + i - 1 : 10 + (i % 5) * 2, i >= 2 && i < 6 ? minute : 0),
      platform: ['네이버', '카카오', '쿠팡', '인스타', '기타'][i % 5], brand: '[예시] ' + ['콕콕베이비', '몽글키친', '도담놀이', '소소옷장', '구름가구'][i % 5],
      title: '[예시] ' + title, image: `assets/live/live-${i < 12 ? i + 1 : i === 12 ? 5 : 3}.webp`,
      price: [32900, 21900, 18900, 29900, 79000][i % 5], rate: [12, 8, 15, 10, 20][i % 5],
      benefit: ['구매 인증 선물', '방송 중 묶음 구성', '첫 구매 배송비 혜택'][i % 3], category: cats[catIndexes[i]], ages: '4~6, 7~12', url: '#'
    };
  });
})();
