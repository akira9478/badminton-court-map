(() => {
  if (window.__bmObserver) {
    window.__bmObserver.disconnect();
    window.__bmObserver = null;
  }
  if (window.__bmInterval) {
    clearInterval(window.__bmInterval);
    window.__bmInterval = null;
  }

  const OVERLAY_ID = 'bm-court-overlay';
  const TOGGLE_FAB_ID = 'bm-court-fab';
  document.getElementById(OVERLAY_ID)?.remove();
  document.getElementById(TOGGLE_FAB_ID)?.remove();

  let flipSides = false;
  let isOverlayVisible = true;

  // 1. 建立滿版場地圖圖層（底部預留按鈕高度避免遮擋邊線）
  const host = document.createElement('div');
  host.id = OVERLAY_ID;
  host.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 999998;
    background: #000000;
    color: #ffffff;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    display: flex;
    flex-direction: column;
    padding: 10px 10px 64px 10px;
    gap: 8px;
    box-sizing: border-box;
    user-select: none;
  `;

  host.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
      <div id="bm-top-bar" style="font-size:20px;font-weight:900;color:#fde047;">
        等待比賽資料...
      </div>
      <div style="display:flex;gap:8px;">
        <button id="bm-flip-btn" style="padding:8px 14px;font-size:16px;font-weight:900;border-radius:10px;border:2px solid #ffffff;background:#18181b;color:#ffffff;cursor:pointer;">
          ↔ 交換左右半場
        </button>
      </div>
    </div>

    <!-- 滿版大場地圖 -->
    <div style="position:relative;flex:1;min-height:0;width:100%;">
      <svg id="bm-full-court" viewBox="0 0 1000 560" preserveAspectRatio="none"
        style="width:100%;height:100%;display:block;background:#09090b;border:5px solid #ffffff;border-radius:12px;">
        
        <!-- 4 個發球區塊底色 -->
        <rect id="bm-q-lt" x="0"   y="0"   width="500" height="280" fill="#0b1320" />
        <rect id="bm-q-lb" x="0"   y="280" width="500" height="280" fill="#0b1320" />
        <rect id="bm-q-rt" x="500" y="0"   width="500" height="280" fill="#0b1320" />
        <rect id="bm-q-rb" x="500" y="280" width="500" height="280" fill="#0b1320" />

        <!-- 羽球場地粗白線 -->
        <rect x="18" y="18" width="964" height="524" fill="none" stroke="#ffffff" stroke-width="6" />
        <line x1="18" y1="62"  x2="982" y2="62"  stroke="#ffffff" stroke-width="4" opacity="0.8" />
        <line x1="18" y1="498" x2="982" y2="498" stroke="#ffffff" stroke-width="4" opacity="0.8" />
        <line x1="82"  y1="18" x2="82"  y2="542" stroke="#ffffff" stroke-width="4" opacity="0.8" />
        <line x1="918" y1="18" x2="918" y2="542" stroke="#ffffff" stroke-width="4" opacity="0.8" />
        <line x1="345" y1="18" x2="345" y2="542" stroke="#ffffff" stroke-width="5" />
        <line x1="655" y1="18" x2="655" y2="542" stroke="#ffffff" stroke-width="5" />
        <line x1="18"  y1="280" x2="345" y2="280" stroke="#ffffff" stroke-width="6" />
        <line x1="655" y1="280" x2="982" y2="280" stroke="#ffffff" stroke-width="6" />
        <line x1="500" y1="0" x2="500" y2="560" stroke="#ffffff" stroke-width="12" />
        <line x1="500" y1="0" x2="500" y2="560" stroke="#ef4444" stroke-width="4" stroke-dasharray="16,10" />

        <!-- 左半場超大比分 -->
        <text id="bm-left-team" x="250" y="72" text-anchor="middle" dominant-baseline="middle"
          font-size="38" font-weight="900" fill="#ffffff" stroke="#000000" stroke-width="8" paint-order="stroke">球員</text>
        <text id="bm-left-score" x="250" y="305" text-anchor="middle" dominant-baseline="middle"
          font-size="330" font-weight="900" fill="#ffffff" stroke="#000000" stroke-width="18" paint-order="stroke">0</text>

        <!-- 右半場超大比分 -->
        <text id="bm-right-team" x="750" y="72" text-anchor="middle" dominant-baseline="middle"
          font-size="38" font-weight="900" fill="#ffffff" stroke="#000000" stroke-width="8" paint-order="stroke">對手</text>
        <text id="bm-right-score" x="750" y="305" text-anchor="middle" dominant-baseline="middle"
          font-size="330" font-weight="900" fill="#ffffff" stroke="#000000" stroke-width="18" paint-order="stroke">0</text>
      </svg>
    </div>
  `;

  // 2. 固定在「畫面中間正下方」的切換按鈕
  const fabBtn = document.createElement('button');
  fabBtn.id = TOGGLE_FAB_ID;
  fabBtn.textContent = '✕ 原畫面';
  fabBtn.style.cssText = `
    position: fixed;
    bottom: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 999999;
    padding: 10px 24px;
    font-size: 17px;
    font-weight: 900;
    border-radius: 999px;
    border: 2px solid #fde047;
    background: #09090b;
    color: #fde047;
    cursor: pointer;
    box-shadow: 0 4px 16px rgba(0,0,0,0.75);
    white-space: nowrap;
  `;

  document.body.appendChild(host);
  document.body.appendChild(fabBtn);

  fabBtn.addEventListener('click', () => {
    isOverlayVisible = !isOverlayVisible;
    host.style.display = isOverlayVisible ? 'flex' : 'none';
    fabBtn.textContent = isOverlayVisible ? '✕ 原畫面' : '🏸 場地圖';
    fabBtn.style.background = isOverlayVisible ? '#09090b' : '#facc15';
    fabBtn.style.color = isOverlayVisible ? '#fde047' : '#000000';
    fabBtn.style.borderColor = isOverlayVisible ? '#fde047' : '#000000';
    if (isOverlayVisible) syncFromPage();
  });

  host.querySelector('#bm-flip-btn')?.addEventListener('click', () => {
    flipSides = !flipSides;
    syncFromPage();
  });

  function getOriginalTokens() {
    const tokens = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (host.contains(node) || fabBtn.contains(node)) return NodeFilter.FILTER_REJECT;
        const parentTag = node.parentElement?.tagName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE') return NodeFilter.FILTER_REJECT;
        const text = node.nodeValue?.trim();
        return text ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    let current;
    while ((current = walker.nextNode())) {
      tokens.push(current.nodeValue.trim());
    }
    return tokens;
  }

  function parseMatchState() {
    const lines = getOriginalTokens();

    let playerScore = 0;
    let oppScore = 0;
    let server = '';
    let serviceSide = '';

    const pIdx = lines.indexOf('球員');
    const oIdx = lines.indexOf('對手');

    const pSlice = pIdx !== -1 ? lines.slice(pIdx, oIdx !== -1 ? oIdx : pIdx + 12) : [];
    const oSlice = oIdx !== -1 ? lines.slice(oIdx, oIdx + 12) : [];

    const pNum = pSlice.find(t => /^\d+$/.test(t));
    if (pNum !== undefined) playerScore = parseInt(pNum, 10);

    const oNum = oSlice.find(t => /^\d+$/.test(t));
    if (oNum !== undefined) oppScore = parseInt(oNum, 10);

    const isServeBadge = (t) => t === '發球' || t === '發球中' || t === 'Serve' || t === 'Serving';
    if (pSlice.some(isServeBadge)) {
      server = 'player';
    } else if (oSlice.some(isServeBadge)) {
      server = 'opp';
    } else {
      const pHasSide = pSlice.some(t => t === '左' || t === '右' || t === '左區' || t === '右區');
      const oHasSide = oSlice.some(t => t === '左' || t === '右' || t === '左區' || t === '右區');
      if (pHasSide && !oHasSide) server = 'player';
      else if (oHasSide && !pHasSide) server = 'opp';
      else server = 'player';
    }

    const activeSlice = server === 'player' ? pSlice : oSlice;
    const sideToken = activeSlice.find(t => t === '左' || t === '右' || t.startsWith('左區') || t.startsWith('右區'));
    if (sideToken) {
      serviceSide = sideToken.startsWith('左') ? '左' : '右';
    } else {
      const activeScore = server === 'player' ? playerScore : oppScore;
      serviceSide = activeScore % 2 === 0 ? '右' : '左';
    }

    return { playerScore, oppScore, server, serviceSide };
  }

  function syncFromPage() {
    if (!document.body.contains(host)) return;

    const { playerScore, oppScore, server, serviceSide } = parseMatchState();

    const leftIsPlayer = !flipSides;
    const leftName = leftIsPlayer ? '球員' : '對手';
    const rightName = leftIsPlayer ? '對手' : '球員';
    const leftScore = leftIsPlayer ? playerScore : oppScore;
    const rightScore = leftIsPlayer ? oppScore : playerScore;

    const leftTeamEl = host.querySelector('#bm-left-team');
    const leftScoreEl = host.querySelector('#bm-left-score');
    const rightTeamEl = host.querySelector('#bm-right-team');
    const rightScoreEl = host.querySelector('#bm-right-score');
    const topBarEl = host.querySelector('#bm-top-bar');

    if (leftTeamEl) leftTeamEl.textContent = leftName;
    if (leftScoreEl) leftScoreEl.textContent = String(leftScore);
    if (rightTeamEl) rightTeamEl.textContent = rightName;
    if (rightScoreEl) rightScoreEl.textContent = String(rightScore);

    const zones = {
      lt: host.querySelector('#bm-q-lt'),
      lb: host.querySelector('#bm-q-lb'),
      rt: host.querySelector('#bm-q-rt'),
      rb: host.querySelector('#bm-q-rb'),
    };
    Object.values(zones).forEach(el => el?.setAttribute('fill', '#0b1320'));

    const serverOnLeft = (server === 'player' && leftIsPlayer) || (server === 'opp' && !leftIsPlayer);
    const isLeftServeBox = serviceSide === '左';

    let activeZoneKey = 'lb';
    if (serverOnLeft) {
      activeZoneKey = isLeftServeBox ? 'lt' : 'lb';
    } else {
      activeZoneKey = isLeftServeBox ? 'rb' : 'rt';
    }

    zones[activeZoneKey]?.setAttribute('fill', '#facc15');

    const serverName = server === 'player' ? '球員' : '對手';
    if (topBarEl) {
      topBarEl.textContent = `${leftName} ${leftScore} ： ${rightScore} ${rightName} ｜ ${serverName}發球（亮黃格）`;
    }
  }

  syncFromPage();

  window.__bmObserver = new MutationObserver((mutations) => {
    if (mutations.some(m => !host.contains(m.target) && !fabBtn.contains(m.target))) {
      syncFromPage();
    }
  });
  window.__bmObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  window.__bmInterval = setInterval(syncFromPage, 300);
})();