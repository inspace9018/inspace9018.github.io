'use strict';
// Source notes from outputs/researched-farming-routes-2026-11-05/source-addendum.md.
// Chapter times are video offsets. Geometry is only in the compiled Lookout catalog.
window.FarmingRouteReferences = (() => {
  const boxes = 'https://www.youtube.com/watch?v=927z5Is31qA';
  const jungle = 'https://www.youtube.com/watch?v=OpDCg9hGVDc';
  return [
    ['fairfax-tower', 'boxes', '아치마더 노랑 · 페어팩스 타워', 'Archmother yellow · Fairfax Tower', '가디언 → 상점 뒤 페어팩스 타워 → 옆방 튼튼한 상자 → 전선 복귀.', 'Guardian → Fairfax Tower behind the shop → tough crate in the next room → lane.', jungle],
    ['theater-crates', 'boxes', '아치마더 초록 · 극장', 'Archmother green · Theater', '입구 계단 밑 → 객석 → 위층. 지붕은 별도 경유지.', 'Under the entrance stairs → seating area → upper level. The roof is an optional detour.', boxes + '&t=36s'],
    ['factory-hallway', 'boxes', '히든 킹 노랑 · 공장 복도', 'Hidden King yellow · Factory hallway', '전선 옆 상자 → 집라인 모퉁이 → 건물 → 위층 복도 → 전선 복귀.', 'Lane crates → zipline corner → building → upstairs hallway → lane.', boxes + '&t=338s'],
    ['green-zipline', 'boxes', '히든 킹 초록 · 집라인 복귀', 'Hidden King green · Zipline return', '기지에서 전선으로 복귀하며 워커 뒤와 집라인 옆 상자를 챙긴다.', 'On the way back to lane, grab the crates behind the Walker and beside the zipline.', boxes + '&t=476s'],
    ['blue-crates', 'boxes', '양 진영 파랑 · 짧은 상자런', 'Blue lane · Quick crates on both sides', '아치마더는 버스 주변부터. 영혼 슬롯머신 주변 상자는 양 진영의 방 안과 바깥 위치가 다르다.', 'Start near the bus on Archmother. The crate near the Sinner’s Sacrifice sits in a different spot on each side.', boxes + '&t=251s', boxes + '&t=618s'],
    ['haunted-lot-tunnel', 'boxes', '히든 킹 노랑 · 지하 터널', 'Hidden King yellow · Underground tunnel', '헌티드 롯 [Haunted Lot] 계단 → 첫 상자 → 모퉁이 너머 두 번째 상자. 터널 최초 생성 5:00.', 'Haunted Lot stairs → first crate → second crate around the corner. Tunnel crates start at 5:00.', boxes + '&t=338s'],
    ['mid-boss-upper-crates', 'boxes', '중앙 보스 방 위 · 상자 묶음', 'Crates above Mid-Boss', '타임스스퀘어 아래 상자 구역. 최초 생성 10:00. 10월 30일 지형 변경 뒤 진입로 재확인 필요.', 'Crate cluster below Times Square from 10:00. Recheck access after the October 30 terrain change.', boxes + '&t=651s'],
    ['small-camp-between-waves', 'jungle', '2분 · 소형 캠프 하나', '2:00 · One small camp', '웨이브 정리 → 가까운 아군 소형 캠프 → 다음 웨이브 복귀. 입구에 몹을 모아 근접 공격으로 정리한다.', 'Clear the wave → one nearby friendly small camp → return for the next wave. Group the camp at the entrance for melee.', jungle],
    ['sunken-plaza-double-camp', 'jungle', '아치마더 노랑–파랑 · 플라자 두 캠프', 'Archmother yellow–blue · Two Plaza camps', '영상에서는 세븐이 입구에서 두 캠프를 모아 광역기로 처리한다. 정리가 느리면 한 곳만 잡고 복귀.', 'The video shows Seven grouping two camps from the entrance and clearing with an area ability. Clear one and return if the clear is slow.', jungle],
    ['medium-camp-return', 'jungle', '5분 이후 · 중형 캠프 한 곳 경유', 'After 5:00 · One medium camp on the way', '웨이브 정리 → 복귀 경로에 있는 중형 캠프 한 곳 → 다음 웨이브. 캠프 선택은 전선 상황에 맞춘다.', 'Clear the wave → one medium camp on the way → next wave. Pick the camp based on the lane state.', 'https://www.deadlockmeta.dev/en/guides/jungle-and-lane-changes'],
  ].map(([id, group, ko, en, detailKo, detailEn, source, second]) => ({id, group, title:[ko,en], detail:[detailKo,detailEn], source, second}));
})();
