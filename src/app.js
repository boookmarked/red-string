/**
 * RED STRING — UI Controller
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  let engine = new window.REDSTRING.Engine.InvestigationEngine();
  let activeTab = 'brief';
  let toastTimer = null;

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `tab-${tab}`));
    if (tab === 'scenes') renderScenes();
    else if (tab === 'suspects') renderSuspects();
    else if (tab === 'timeline') renderTimeline();
    else if (tab === 'board') window.REDSTRING.Board.render($('corkboard-svg'), engine);
    else renderBrief();
  }

  function updateBadges() {
    const c = engine.c;
    const foundClues = c.clues.filter((cl) => cl.discovered).length;
    const interviewed = c.suspects.filter((s) => s.alibiAsked).length;
    $('case-meta').textContent = `CASE #${c.seed} · ${c.settingName.toUpperCase()}`;
    $('badge-clues').textContent = `${foundClues}/${c.clues.length}`;
    $('badge-suspects').textContent = `${interviewed}/${c.suspects.length}`;
    $('badge-contra').textContent = String(engine.contradictions.length);
  }

  function renderBrief() {
    const c = engine.c;
    $('brief-setting').textContent = `${c.settingType} · CASE #${c.seed}`;
    $('brief-title').textContent = c.title;
    $('brief-summary').textContent = c.summary;
    $('fact-victim').textContent = `${c.victim.name}`;
    $('fact-tod').textContent = c.todStr;
    $('fact-scene').textContent = c.crimeRoom.name;
    $('fact-method').textContent = c.method.label.split(' (')[0];

    const prog = engine.getProgress();
    $('prog-label').textContent = `${prog.pct}%`;
    $('prog-fill').style.width = `${prog.pct}%`;

    const items = $('brief-checklist').querySelectorAll('li');
    items[0].classList.toggle('done', prog.searched === prog.totalRooms);
    items[1].classList.toggle('done', prog.interviewed === prog.totalSuspects);
    items[2].classList.toggle('done', prog.hasContra);
    items[3].classList.toggle('done', prog.hasCracked);
    items[4].classList.toggle('done', engine.solved);
    updateBadges();
  }

  function renderScenes() {
    const c = engine.c;
    const list = $('room-list');
    list.innerHTML = '';
    c.rooms.forEach((r) => {
      const cluesInRoom = c.clues.filter((cl) => cl.roomId === r.id);
      const btn = document.createElement('button');
      btn.className = 'list-card' + (r.id === engine.selectedRoomId ? ' active' : '');
      btn.innerHTML = `
        <div class="title-row">
          <b>${r.name}</b>
          <span class="tag ${r.searched ? 'done' : ''}">${r.searched ? 'SEARCHED' : 'UNSEARCHED'}</span>
        </div>
        <small>${r.searched ? `${cluesInRoom.length} clue(s) recovered` : 'Click to inspect room'}</small>
      `;
      btn.addEventListener('click', () => {
        engine.selectedRoomId = r.id;
        renderScenes();
      });
      list.appendChild(btn);
    });

    const room = c.rooms.find((r) => r.id === engine.selectedRoomId) || c.rooms[0];
    const clues = c.clues.filter((cl) => cl.roomId === room.id && cl.discovered);
    const detail = $('room-detail');

    let clueHTML = '';
    if (!room.searched) {
      clueHTML = `<div class="empty-msg">You haven't searched the ${room.name} yet.</div>`;
    } else if (clues.length === 0) {
      clueHTML = `<div class="empty-msg">No physical evidence found here.</div>`;
    } else {
      clueHTML = `<div class="clue-grid">${clues.map((cl) => `
        <div class="clue-card ${cl.isKey ? 'key' : ''}">
          <div class="c-top"><span>${cl.time}</span><span>${cl.isKey ? 'KEY EVIDENCE' : 'TRACE'}</span></div>
          <b>${cl.title}</b>
          <p>${cl.desc}</p>
        </div>
      `).join('')}</div>`;
    }

    detail.innerHTML = `
      <div class="detail-head">
        <div>
          <span class="kicker">${c.settingName.toUpperCase()}</span>
          <h2>${room.name}</h2>
          <p>${room.desc}</p>
        </div>
        <button id="btn-search-room" class="btn-primary">${room.searched ? 'Re-scan Room' : 'Search for Clues'}</button>
      </div>
      ${clueHTML}
    `;

    $('btn-search-room').addEventListener('click', () => {
      const newly = engine.searchRoom(room.id);
      if (newly.length > 0) toast(`Found ${newly.length} new clue(s) in ${room.name}!`);
      else toast(`Already recovered all clues in ${room.name}.`);
      updateBadges();
      renderScenes();
    });
  }

  function renderSuspects() {
    const c = engine.c;
    const list = $('suspect-list');
    list.innerHTML = '';
    c.suspects.forEach((s) => {
      const hasClash = engine.contradictions.some((ct) => ct.suspectId === s.id);
      const btn = document.createElement('button');
      btn.className = 'list-card' + (s.id === engine.selectedSuspectId ? ' active' : '');
      btn.innerHTML = `
        <div class="title-row">
          <b>${s.name}</b>
          <span class="tag ${s.cracked || hasClash ? 'warn' : s.alibiAsked ? 'done' : ''}">
            ${s.cracked ? 'CRACKED' : hasClash ? 'CLASH!' : s.alibiAsked ? 'QUESTIONED' : 'NEW'}
          </span>
        </div>
        <small>${s.role}</small>
      `;
      btn.addEventListener('click', () => {
        engine.selectedSuspectId = s.id;
        renderSuspects();
      });
      list.appendChild(btn);
    });

    const s = c.suspects.find((x) => x.id === engine.selectedSuspectId) || c.suspects[0];
    const view = $('interrogation-view');
    const transcriptHTML = s.transcript.length
      ? s.transcript.map((t) => `<div class="bubble ${t.cracked ? 'cracked' : ''}"><small>${t.label}</small>${t.text}</div>`).join('')
      : `<div class="empty-msg">Ask ${s.name} a question below to begin the interrogation.</div>`;

    view.innerHTML = `
      <div class="detail-head" style="justify-content:flex-start;">
        <div class="avatar" style="background:${s.color};">${s.initials}</div>
        <div>
          <h2>${s.name}</h2>
          <p>${s.role} · ${s.cracked ? 'Alibi broken under questioning' : s.alibiAsked ? `Claims: ${s.claimedRoomName} at ${c.todStr}` : 'Not yet questioned'}</p>
        </div>
      </div>
      <div class="q-buttons">
        <button id="q-alibi" class="q-btn">${s.alibiAsked ? '✓ ' : ''}Where were you at ${c.todStr}?</button>
        <button id="q-saw" class="q-btn">${s.sawAsked ? '✓ ' : ''}Who did you see?</button>
        <button id="q-motive" class="q-btn">${s.motiveAsked ? '✓ ' : ''}Your relationship with victim?</button>
        <button id="q-present" class="q-btn confront">Present Evidence…</button>
      </div>
      <div class="transcript">${transcriptHTML}</div>
    `;

    $('q-alibi').addEventListener('click', () => { engine.askSuspect(s.id, 'alibi'); updateBadges(); renderSuspects(); });
    $('q-saw').addEventListener('click', () => { engine.askSuspect(s.id, 'saw'); updateBadges(); renderSuspects(); });
    $('q-motive').addEventListener('click', () => { engine.askSuspect(s.id, 'motive'); updateBadges(); renderSuspects(); });
    $('q-present').addEventListener('click', () => openPresentModal(s));
  }

  function openPresentModal(suspect) {
    const found = engine.c.clues.filter((cl) => cl.discovered);
    $('present-title').textContent = `Confront ${suspect.name}`;
    const list = $('present-list');
    list.innerHTML = '';

    if (found.length === 0) {
      list.innerHTML = `<div class="empty-msg">You haven't found any clues yet. Search Locations first!</div>`;
    } else {
      found.forEach((cl) => {
        const btn = document.createElement('button');
        btn.className = 'present-item';
        btn.innerHTML = `<b>${cl.title}</b><small>${cl.time} · ${cl.roomName}</small>`;
        btn.addEventListener('click', () => {
          const res = engine.presentEvidence(suspect.id, cl.id);
          $('present-modal').classList.add('hidden');
          toast(res.msg);
          updateBadges();
          renderSuspects();
        });
        list.appendChild(btn);
      });
    }
    $('present-modal').classList.remove('hidden');
  }

  function renderTimeline() {
    const items = engine.getTimelineItems();
    const n = engine.contradictions.length;
    $('contra-summary').textContent = `${n} Contradiction${n === 1 ? '' : 's'} Found`;

    const list = $('timeline-list');
    list.innerHTML = items.map((it) => `
      <div class="tl-item ${it.isTod ? 'tod' : ''} ${it.clashReason ? 'clash' : ''}">
        <div class="tl-time">${it.time}</div>
        <b>${it.title}</b>
        <p>${it.desc}</p>
        ${it.clashReason ? `<span class="clash-flag">⚠ ${it.clashReason}</span>` : ''}
      </div>
    `).join('');
  }

  function openAccuseModal() {
    const c = engine.c;
    const fill = (id, opts) => {
      const sel = $(id);
      sel.innerHTML = opts.map((o) => `<option value="${o.val}">${o.label}</option>`).join('');
    };
    fill('acc-suspect', c.suspects.map((s) => ({ val: s.id, label: `${s.name} (${s.role})` })));
    fill('acc-method', c.methodsPool.map((m) => ({ val: m.id, label: m.label })));
    fill('acc-motive', c.motivesPool.map((m) => ({ val: m.id, label: m.label })));

    const discovered = c.clues.filter((cl) => cl.discovered);
    fill('acc-evidence', discovered.length
      ? discovered.map((cl) => ({ val: cl.id, label: cl.title }))
      : [{ val: '', label: '(No evidence discovered yet)' }]
    );

    $('accuse-modal').classList.remove('hidden');
  }

  function showVerdict(v) {
    const c = engine.c;
    const banner = $('verdict-banner');
    banner.textContent = v.culpritRight ? 'CASE CLOSED' : 'WRONGFUL ARREST';
    banner.classList.toggle('fail', !v.culpritRight);
    $('verdict-rank').textContent = v.rank;
    $('verdict-summary').textContent = v.summary;

    const trueCulprit = c.suspects.find((s) => s.id === c.culpritId);
    $('v-culprit').textContent = trueCulprit.name;
    $('v-method').textContent = c.method.label.split(' (')[0];
    $('v-motive').textContent = c.trueMotive.label;
    $('v-score').textContent = `${v.score}/100`;

    $('v-truth-timeline').innerHTML = c.truthTimeline
      .map((t) => `<div><strong>${t.time}</strong> — ${t.text}</div>`)
      .join('');

    $('accuse-modal').classList.add('hidden');
    $('verdict-modal').classList.remove('hidden');
    renderBrief();
  }

  // Event bindings
  document.querySelectorAll('.tab').forEach((b) => {
    b.addEventListener('click', () => switchTab(b.dataset.tab));
  });

  $('btn-start-scenes').addEventListener('click', () => switchTab('scenes'));
  $('btn-new-case').addEventListener('click', () => {
    engine.newCase();
    $('detective-notes').value = '';
    switchTab('brief');
    toast(`Opened new Case #${engine.c.seed}`);
  });
  $('btn-seed-replay').addEventListener('click', () => {
    const input = window.prompt('Enter a Case Seed Number (e.g. 4821):', String(engine.c.seed));
    if (!input) return;
    const num = parseInt(input.replace(/\D/g, ''), 10);
    if (!Number.isFinite(num)) return;
    engine.newCase(num);
    switchTab('brief');
    toast(`Loaded Case #${engine.c.seed}`);
  });

  $('btn-accuse').addEventListener('click', openAccuseModal);
  $('btn-close-accuse').addEventListener('click', () => $('accuse-modal').classList.add('hidden'));
  $('btn-cancel-accuse').addEventListener('click', () => $('accuse-modal').classList.add('hidden'));
  $('btn-confirm-accuse').addEventListener('click', () => {
    const v = engine.accuse(
      $('acc-suspect').value,
      $('acc-method').value,
      $('acc-motive').value,
      $('acc-evidence').value
    );
    showVerdict(v);
  });

  $('btn-close-present').addEventListener('click', () => $('present-modal').classList.add('hidden'));
  $('btn-verdict-close').addEventListener('click', () => {
    $('verdict-modal').classList.add('hidden');
    switchTab('board');
  });
  $('btn-verdict-new').addEventListener('click', () => {
    $('verdict-modal').classList.add('hidden');
    engine.newCase();
    $('detective-notes').value = '';
    switchTab('brief');
    toast(`Opened new Case #${engine.c.seed}`);
  });

  // Boot
  renderBrief();
})();
