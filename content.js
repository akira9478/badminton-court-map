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

  function isElementVisible(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    let curr = el;
    while (curr && curr !== document.body && curr !== document.documentElement) {
      if (parseFloat(window.getComputedStyle(curr).opacity) === 0) return false;
      curr = curr.parentElement;
    }
    return true;
  }

  function getOriginalTokens(onlyVisible = true) {
    const tokens = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (host.contains(node) || fabBtn.contains(node)) return NodeFilter.FILTER_REJECT;
        const el = node.parentElement;
        if (!el) return NodeFilter.FILTER_REJECT;
        const tag = el.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') {
          return NodeFilter.FILTER_REJECT;
        }
        const text = node.nodeValue?.trim();
        if (!text) return NodeFilter.FILTER_REJECT;
        if (onlyVisible && !isElementVisible(el)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let current;
    while ((current = walker.nextNode())) {
      const el = current.parentElement;
      const fontSize = el ? (parseFloat(window.getComputedStyle(el).fontSize) || 0) : 0;
      tokens.push({ text: current.nodeValue.trim(), el, fontSize });
    }
    return tokens;
  }

  function findExclusiveContainer(el, otherEl) {
    if (!el || !otherEl) return null;
    let curr = el;
    while (curr && curr.parentElement && curr.parentElement !== document.body) {
      if (curr.parentElement.contains(otherEl)) {
        return curr;
      }
      curr = curr.parentElement;
    }
    return curr;
  }

  function pickScoreToken(tokenList) {
    const numTokens = tokenList.filter(t => /^\d+$/.test(t.text));
    if (numTokens.length === 0) return null;
    let best = numTokens[0];
    for (let i = 1; i < numTokens.length; i++) {
      if (numTokens[i].fontSize > best.fontSize + 1) {
        best = numTokens[i];
      }
    }
    return best;
  }

  function parseMatchState() {
    let tokens = getOriginalTokens(true);

    const isPlayerLabel = (t) => /^(球員|玩家|選手|我方|Player|You|Me)$/i.test(t);
    const isOppLabel = (t) => /^(對手|對手方|敵方|Opponent|Opp)$/i.test(t);

    let pIndices = [];
    let oIndices = [];
    tokens.forEach((tok, i) => {
      if (isPlayerLabel(tok.text)) pIndices.push(i);
      if (isOppLabel(tok.text)) oIndices.push(i);
    });

    // 若可見節點找不到標籤，退回全部節點搜尋
    if (pIndices.length === 0 && oIndices.length === 0) {
      tokens = getOriginalTokens(false);
      tokens.forEach((tok, i) => {
        if (isPlayerLabel(tok.text)) pIndices.push(i);
        if (isOppLabel(tok.text)) oIndices.push(i);
      });
    }

    function extractSideTokens(pIdx, oIdx) {
      let pSlice = [];
      let oSlice = [];

      // 優先用各自獨立的 DOM 卡片容器切分（不受左右／上下順序影響，也不受分數排在名字前後影響）
      if (pIdx !== -1 && oIdx !== -1) {
        const pContainer = findExclusiveContainer(tokens[pIdx].el, tokens[oIdx].el);
        const oContainer = findExclusiveContainer(tokens[oIdx].el, tokens[pIdx].el);
        if (pContainer && oContainer && pContainer !== oContainer) {
          const pBoxTokens = tokens.filter(t => pContainer.contains(t.el));
          const oBoxTokens = tokens.filter(t => oContainer.contains(t.el));
          if (pickScoreToken(pBoxTokens) && pickScoreToken(oBoxTokens)) {
            return { pSlice: pBoxTokens, oSlice: oBoxTokens };
          }
        }
      }

      // 退回順序無關的文字切片（修正 oIdx < pIdx 時 slice(pIdx, oIdx) 變空陣列的問題）
      if (pIdx !== -1) {
        const pEnd = (oIdx !== -1 && oIdx > pIdx) ? Math.min(oIdx, pIdx + 12) : pIdx + 12;
        pSlice = tokens.slice(pIdx, pEnd);
        if (!pickScoreToken(pSlice)) {
          const pStart = (oIdx !== -1 && oIdx < pIdx) ? Math.max(oIdx + 1, pIdx - 6) : Math.max(0, pIdx - 6);
          const before = tokens.slice(pStart, pIdx + 1);
          if (pickScoreToken(before)) pSlice = before;
        }
      }

      if (oIdx !== -1) {
        const oEnd = (pIdx !== -1 && pIdx > oIdx) ? Math.min(pIdx, oIdx + 12) : oIdx + 12;
        oSlice = tokens.slice(oIdx, oEnd);
        if (!pickScoreToken(oSlice)) {
          const oStart = (pIdx !== -1 && pIdx < oIdx) ? Math.max(pIdx + 1, oIdx - 6) : Math.max(0, oIdx - 6);
          const before = tokens.slice(oStart, oIdx + 1);
          if (pickScoreToken(before)) oSlice = before;
        }
      }

      return { pSlice, oSlice };
    }

    // 若頁面出現多組「球員／對手」（例如歷史紀錄＋主計分板），優先選分數字體最大的一組
    let bestP = pIndices[0] ?? -1;
    let bestO = oIndices[0] ?? -1;
    let bestSlices = extractSideTokens(bestP, bestO);

    if (pIndices.length > 0 && oIndices.length > 0 && (pIndices.length > 1 || oIndices.length > 1)) {
      let bestRank = -1;
      for (const pi of pIndices) {
        for (const oi of oIndices) {
          const slices = extractSideTokens(pi, oi);
          const pTok = pickScoreToken(slices.pSlice);
          const oTok = pickScoreToken(slices.oSlice);
          const hasBoth = (pTok ? 1 : 0) + (oTok ? 1 : 0);
          const fontSum = (pTok?.fontSize || 0) + (oTok?.fontSize || 0);
          const rank = hasBoth * 10000 + fontSum - Math.abs(pi - oi) * 0.01;
          if (rank > bestRank) {
            bestRank = rank;
            bestP = pi;
            bestO = oi;
            bestSlices = slices;
          }
        }
      }
    }

    const { pSlice, oSlice } = bestSlices;
    const pTexts = pSlice.map(t => t.text);
    const oTexts = oSlice.map(t => t.text);

    let playerScore = 0;
    let oppScore = 0;
    let server = '';
    let serviceSide = '';

    const pNumTok = pickScoreToken(pSlice);
    if (pNumTok) playerScore = parseInt(pNumTok.text, 10);

    const oNumTok = pickScoreToken(oSlice);
    if (oNumTok) oppScore = parseInt(oNumTok.text, 10);

    const isServeBadge = (t) => /^(發球|發球中|Serve|Serving)$/i.test(t);
    const isSideBadge = (t) => /^(左|右|左區|右區|Left|Right)$/i.test(t) || t.startsWith('左區') || t.startsWith('右區');

    if (pTexts.some(isServeBadge)) {
      server = 'player';
    } else if (oTexts.some(isServeBadge)) {
      server = 'opp';
    } else {
      const pHasSide = pTexts.some(isSideBadge);
      const oHasSide = oTexts.some(isSideBadge);
      if (pHasSide && !oHasSide) server = 'player';
      else if (oHasSide && !pHasSide) server = 'opp';
      else server = 'player';
    }

    const activeTexts = server === 'player' ? pTexts : oTexts;
    const sideToken = activeTexts.find(isSideBadge);
    if (sideToken) {
      serviceSide = /^(左|Left)/i.test(sideToken) ? '左' : '右';
    } else {
      const activeScore = server === 'player' ? playerScore : oppScore;
      serviceSide = activeScore % 2 === 0 ? '右' : '左';
    }

    return { playerScore, oppScore, server, serviceSide };
  }

  function syncFromPage() {
    if (!document.body.contains(host) || !isOverlayVisible) return;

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