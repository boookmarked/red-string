/**
 * RED STRING — Interactive SVG Corkboard Connection Map
 */
window.REDSTRING = window.REDSTRING || {};

window.REDSTRING.Board = (function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      node.setAttribute(k, String(v));
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function render(svg, engine) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const c = engine.c;
    const discovered = c.clues.filter((cl) => cl.discovered);

    // Center Victim / Case hub
    const victimPos = { x: 500, y: 268 };

    // Arrange Suspects along the top arc
    const sPos = {};
    c.suspects.forEach((s, i) => {
      const t = i / Math.max(1, c.suspects.length - 1);
      sPos[s.id] = { x: 130 + t * 740, y: 92 + (i % 2 === 0 ? 0 : 28) };
    });

    // Arrange discovered Clues along the bottom arc
    const cPos = {};
    discovered.forEach((cl, i) => {
      const t = discovered.length === 1 ? 0.5 : i / (discovered.length - 1);
      cPos[cl.id] = { x: 130 + t * 740, y: 440 + (i % 2 === 0 ? -18 : 14) };
    });

    // Red-string lines: Suspect -> Victim (faint)
    c.suspects.forEach((s) => {
      const p = sPos[s.id];
      svg.appendChild(el('line', {
        x1: p.x, y1: p.y, x2: victimPos.x, y2: victimPos.y,
        stroke: s.cracked ? '#ff4d5a' : 'rgba(232,179,90,0.28)',
        'stroke-width': s.cracked ? 2.8 : 1.3,
        'stroke-dasharray': s.cracked ? '' : '5 5',
      }));
    });

    // Clue -> Suspect links (glowing red for contradictions!)
    discovered.forEach((cl) => {
      if (!cl.linksSuspect || !sPos[cl.linksSuspect]) return;
      const a = cPos[cl.id];
      const b = sPos[cl.linksSuspect];
      const isContra = engine.contradictions.some((ct) => ct.clueId === cl.id && ct.suspectId === cl.linksSuspect);

      svg.appendChild(el('line', {
        x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        stroke: isContra ? '#ff3b4a' : '#e8b35a',
        'stroke-width': isContra ? 3.2 : 1.8,
        opacity: isContra ? 0.95 : 0.65,
      }));
    });

    // Draw Center Victim Node
    svg.appendChild(el('rect', {
      x: victimPos.x - 86, y: victimPos.y - 30, width: 172, height: 60, rx: 10,
      fill: '#f3ead8', stroke: '#d9434f', 'stroke-width': 2.5,
    }));
    svg.appendChild(el('text', {
      x: victimPos.x, y: victimPos.y - 6, 'text-anchor': 'middle',
      fill: '#8c2d35', 'font-size': 9.5, 'font-weight': 800, 'font-family': 'monospace',
    }, `VICTIM · ${c.todStr}`));
    svg.appendChild(el('text', {
      x: victimPos.x, y: victimPos.y + 13, 'text-anchor': 'middle',
      fill: '#1e1915', 'font-size': 13, 'font-weight': 700, 'font-family': 'Georgia, serif',
    }, c.victim.name));

    // Draw Suspect Cards
    c.suspects.forEach((s) => {
      const p = sPos[s.id];
      const isContra = engine.contradictions.some((ct) => ct.suspectId === s.id);
      svg.appendChild(el('rect', {
        x: p.x - 68, y: p.y - 26, width: 136, height: 52, rx: 8,
        fill: '#1f1b20',
        stroke: s.cracked || isContra ? '#ff4d5a' : s.color,
        'stroke-width': s.cracked || isContra ? 2.5 : 1.5,
      }));
      svg.appendChild(el('circle', { cx: p.x, cy: p.y - 26, r: 5, fill: '#d9434f' }));
      svg.appendChild(el('text', {
        x: p.x, y: p.y - 4, 'text-anchor': 'middle',
        fill: '#f5efe6', 'font-size': 11.5, 'font-weight': 700,
      }, s.name));
      svg.appendChild(el('text', {
        x: p.x, y: p.y + 13, 'text-anchor': 'middle',
        fill: s.cracked ? '#ff8e96' : '#b8ad9f', 'font-size': 9.5, 'font-family': 'monospace',
      }, s.cracked ? 'ALIBI CRACKED' : s.alibiAsked ? s.claimedRoomName : 'Not interviewed'));
    });

    // Draw Discovered Clue Notes
    if (discovered.length === 0) {
      svg.appendChild(el('text', {
        x: 500, y: 440, 'text-anchor': 'middle',
        fill: 'rgba(245,239,230,0.45)', 'font-size': 13, 'font-family': 'Georgia, serif',
      }, 'Search Locations to pin physical evidence onto the corkboard.'));
    } else {
      discovered.forEach((cl) => {
        const p = cPos[cl.id];
        const short = cl.title.length > 22 ? cl.title.slice(0, 20) + '…' : cl.title;
        svg.appendChild(el('rect', {
          x: p.x - 66, y: p.y - 22, width: 132, height: 44, rx: 6,
          fill: cl.isKey ? '#341a1d' : '#26211c',
          stroke: cl.isKey ? '#d9434f' : '#e8b35a',
          'stroke-width': 1.4,
        }));
        svg.appendChild(el('circle', { cx: p.x, cy: p.y - 22, r: 4.5, fill: '#e8b35a' }));
        svg.appendChild(el('text', {
          x: p.x, y: p.y - 2, 'text-anchor': 'middle',
          fill: '#f5efe6', 'font-size': 10, 'font-weight': 600,
        }, short));
        svg.appendChild(el('text', {
          x: p.x, y: p.y + 12, 'text-anchor': 'middle',
          fill: '#e8b35a', 'font-size': 8.5, 'font-family': 'monospace',
        }, `${cl.time} · ${cl.roomName}`));
      });
    }
  }

  return { render };
})();
