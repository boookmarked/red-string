/**
 * RED STRING — Deterministic Procedural Crime Generator
 * Builds a logically consistent, 100% solvable mystery from any integer seed.
 */
window.REDSTRING = window.REDSTRING || {};

window.REDSTRING.Generator = (function () {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function shuffle(rng, arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  const SETTINGS = [
    {
      name: 'Blackwood Manor',
      type: 'GOTHIC ESTATE',
      rooms: [
        { id: 'study', name: 'Private Study', desc: 'Mahogany desks, ledger cabinets, and a locked balcony door overlooking the courtyard.' },
        { id: 'conservatory', name: 'Conservatory', desc: 'Humid glasshouse filled with rare orchids and damp terracotta walkways.' },
        { id: 'cellar', name: 'Wine Cellar', desc: 'Dusty oak racks, cold stone flagstones, and a heavy brass keycard latch.' },
        { id: 'gallery', name: 'Portrait Gallery', desc: 'Dimly lit corridor lined with oil paintings and a single security camera.' },
        { id: 'kitchen', name: 'Service Kitchen', desc: 'Copper cookware, cooling tea kettles, and a back staircase leading upstairs.' },
        { id: 'courtyard', name: 'Rainy Courtyard', desc: 'Wet gravel paths, stone fountain, and fresh footprints vanishing toward the side door.' },
      ],
    },
    {
      name: 'The Mercer Gallery',
      type: 'PRIVATE ART MUSEUM',
      rooms: [
        { id: 'study', name: 'Curator Office', desc: 'Insurance appraisals, auction paddles, and a shattered glass paperweight.' },
        { id: 'conservatory', name: 'Sculpture Atrium', desc: 'Echoing marble hall bathed in skylight and security laser frames.' },
        { id: 'cellar', name: 'Restoration Vault', desc: 'Climate-controlled storage holding solvents, UV lamps, and uncatalogued crates.' },
        { id: 'gallery', name: 'North Wing', desc: 'Minimalist gallery where the gala keynote painting hangs under spotlights.' },
        { id: 'kitchen', name: 'Catering Prep', desc: 'Chilled champagne flutes, linen napkins, and an open staff logbook.' },
        { id: 'courtyard', name: 'Loading Dock', desc: 'Oil-stained concrete bay with motion-sensor floodlights and a propped fire door.' },
      ],
    },
    {
      name: 'Voss Observatory',
      type: 'CLIFFTOP RESEARCH STATION',
      rooms: [
        { id: 'study', name: 'Director Deck', desc: 'Star charts, grant approvals, and a humming reel-to-reel audio recorder.' },
        { id: 'conservatory', name: 'Dome Floor', desc: 'Vast rotating iron platform directly beneath the brass telescope.' },
        { id: 'cellar', name: 'Server Bunker', desc: 'Racks of blinking telemetry tapes and an electronic badge access terminal.' },
        { id: 'gallery', name: 'Archive Hall', desc: 'Floor-to-ceiling shelving holding decades of sensitive research notebooks.' },
        { id: 'kitchen', name: 'Mess Lounge', desc: 'Thermos carafes, ceramic mugs, and rain streaking down the cliffside windows.' },
        { id: 'courtyard', name: 'Catwalk Terrace', desc: 'Wind-swept steel walkway slick with sea spray overlooking the dark ridge.' },
      ],
    },
  ];

  const VICTIMS = [
    { name: 'Arthur Blackwood', role: 'Estate Patriarch & Financier' },
    { name: 'Evelyn Mercer', role: 'Renowned Art Dealer' },
    { name: 'Dr. Henrik Voss', role: 'Chief Astrophysicist' },
    { name: 'Julian Vance', role: 'Tech Founder & Investor' },
    { name: 'Clara Sterling', role: 'Investigative Publisher' },
  ];

  const SUSPECT_POOL = [
    { name: 'Elena Brooks', role: 'Estate Lawyer', color: '#7ab8f5' },
    { name: 'Marcus Hale', role: 'Former Partner', color: '#e8b35a' },
    { name: 'Sora Takahashi', role: 'Archivist & Historian', color: '#7ce0b2' },
    { name: 'Victor Moreau', role: 'Private Collector', color: '#f28c96' },
    { name: 'Nadia Patel', role: 'Personal Physician', color: '#c49cf2' },
    { name: 'Owen Mercer', role: 'Estranged Nephew', color: '#f5b076' },
    { name: 'Iris Lindqvist', role: 'Investigative Journalist', color: '#84d8f2' },
    { name: 'Daniel Reyes', role: 'Head of Security', color: '#d9d082' },
  ];

  const METHODS = [
    { id: 'poison', label: 'Aconite Poison (Laced Drink)', sceneHint: 'A faint bitter residue coats the rim of a half-empty crystal glass.' },
    { id: 'blunt', label: 'Heavy Brass Candleholder', sceneHint: 'A tarnished brass ornament is missing from the mantelpiece and wiped clean.' },
    { id: 'letter_opener', label: 'Silver Letter Opener', sceneHint: 'The victim’s monogrammed desk tray is missing its sharpest instrument.' },
    { id: 'strangle', label: 'Silk Curtain Cord', sceneHint: 'One velvet drape hangs unevenly—its braided tassel cord cleanly severed.' },
  ];

  const MOTIVES = [
    { id: 'blackmail', label: 'Blackmail over a buried fraud', detail: 'The victim discovered forged signatures and threatened to go public tomorrow.' },
    { id: 'will', label: 'Cut out of the inheritance / estate', detail: 'A revised legal codicil dated yesterday removed their name entirely.' },
    { id: 'theft', label: 'Cover up embezzlement & missing funds', detail: 'Over $400,000 vanished from a joint account controlled by the victim.' },
    { id: 'credit', label: 'Stolen research / career sabotage', detail: 'The victim planned to expose stolen credit before an international board.' },
  ];

  const RED_HERRING_SECRETS = [
    'was secretly meeting a rival buyer to sell their own shares',
    'slipped out to burn an embarrassing personal letter',
    'was arguing earlier over an unpaid gambling debt',
    'secretly copied a confidential contract for their lawyer',
  ];

  function generateCase(seedInput) {
    const seed = (Number.isFinite(seedInput) ? Math.floor(seedInput) : Math.floor(Math.random() * 9000 + 1000)) >>> 0;
    const rng = mulberry32(seed);

    const setting = pick(rng, SETTINGS);
    const victim = pick(rng, VICTIMS);
    const method = pick(rng, METHODS);
    const trueMotive = pick(rng, MOTIVES);

    const rooms = setting.rooms.map((r) => ({ ...r, searched: false }));
    const crimeRoom = rooms[0]; // Always first iconic room for dramatic anchor
    const todMinutes = 21 * 60 + pick(rng, [10, 15, 20, 25]); // 21:10–21:25
    const fmtTime = (m) => {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    };
    const todStr = fmtTime(todMinutes);

    // Choose 5 suspects; index 0 in shuffled array becomes the True Culprit
    const chosen = shuffle(rng, SUSPECT_POOL).slice(0, 5);
    const culpritIdx = Math.floor(rng() * chosen.length);
    const witnessIdx = (culpritIdx + 1 + Math.floor(rng() * (chosen.length - 1))) % chosen.length;

    const otherRooms = rooms.slice(1);
    const alibiRoomForCulprit = pick(rng, otherRooms);

    const suspects = chosen.map((s, idx) => {
      const isCulprit = idx === culpritIdx;
      const isWitness = idx === witnessIdx;
      const trueRoom = isCulprit ? crimeRoom : pick(rng, otherRooms);
      const claimedRoom = isCulprit ? alibiRoomForCulprit : trueRoom;
      const secret = isCulprit
        ? trueMotive.detail
        : `Admits they ${pick(rng, RED_HERRING_SECRETS)}—shady, but unrelated to the murder.`;

      return {
        id: `s${idx}`,
        name: s.name,
        role: s.role,
        color: s.color,
        initials: s.name.split(' ').map((w) => w[0]).join(''),
        isCulprit,
        trueRoomId: trueRoom.id,
        trueRoomName: trueRoom.name,
        claimedRoomId: claimedRoom.id,
        claimedRoomName: claimedRoom.name,
        motiveId: isCulprit ? trueMotive.id : pick(rng, MOTIVES.filter((m) => m.id !== trueMotive.id)).id,
        secret,
        interviewed: false,
        alibiAsked: false,
        sawAsked: false,
        motiveAsked: false,
        cracked: false,
        statement: isCulprit
          ? `At ${todStr}, I was alone in the ${claimedRoom.name} reviewing old papers. I never stepped near the ${crimeRoom.name}.`
          : `At ${todStr}, I was in the ${claimedRoom.name}. I have no reason to lie about it.`,
        sawText: isWitness
          ? `Around ${fmtTime(todMinutes - 5)}, I stepped past the corridor and clearly saw ${chosen[culpritIdx].name} rushing out of the ${crimeRoom.name} wiping their hands.`
          : `I didn't see ${victim.name} after dinner. Everyone seemed tense, though.`,
        motiveText: isCulprit
          ? `We had our disagreements, sure, but I certainly wouldn't ruin my career over it.`
          : `I had a minor dispute with ${victim.name}, nothing worth killing over. ${isWitness ? 'You should check who lied about the ' + crimeRoom.name + '.' : ''}`,
        crackText: `Fine! Stop—you got me! I lied about being in the ${claimedRoom.name}. I went into the ${crimeRoom.name} at ${todStr}. ${trueMotive.detail} I used the ${method.label.toLowerCase()} because I ran out of time.`,
        transcript: [],
      };
    });

    const culprit = suspects[culpritIdx];
    const witness = suspects[witnessIdx];

    // Physical & Forensic Clues distributed logically across rooms
    const clues = [];
    let clueSeq = 1;
    const addClue = (roomId, time, title, desc, opts) => {
      clues.push({
        id: `c${clueSeq++}`,
        roomId,
        roomName: rooms.find((r) => r.id === roomId).name,
        time,
        timeMin: parseInt(time.split(':')[0], 10) * 60 + parseInt(time.split(':')[1], 10),
        title,
        desc,
        discovered: false,
        isKey: Boolean(opts && opts.isKey),
        breaksAlibiOf: (opts && opts.breaksAlibiOf) || null,
        linksSuspect: (opts && opts.linksSuspect) || null,
        linksMotive: (opts && opts.linksMotive) || null,
        linksMethod: (opts && opts.linksMethod) || null,
      });
    };

    // 1. Crime scene method clue
    addClue(
      crimeRoom.id,
      todStr,
      `Forensic Trace: ${method.label.split(' (')[0]}`,
      method.sceneHint,
      { isKey: true, linksMethod: method.id }
    );

    // 2. KEY CONTRADICTION #1: Electronic door log / badge swipe proving culprit lied about room!
    addClue(
      'cellar',
      fmtTime(todMinutes - 3),
      `Access Log: ${culprit.name}`,
      `Digital latch record shows ${culprit.name}'s keycard unlocked the ${crimeRoom.name} at ${fmtTime(todMinutes - 3)}—directly contradicting any claim of being in the ${alibiRoomForCulprit.name}.`,
      { isKey: true, breaksAlibiOf: culprit.id, linksSuspect: culprit.id }
    );

    // 3. KEY CONTRADICTION #2: Physical trace in the alibi room proving it was EMPTY
    addClue(
      alibiRoomForCulprit.id,
      todStr,
      `Undisturbed Dust in ${alibiRoomForCulprit.name}`,
      `Security thermal ping & fresh dust confirm nobody entered the ${alibiRoomForCulprit.name} between ${fmtTime(todMinutes - 15)} and ${fmtTime(todMinutes + 10)}.`,
      { isKey: true, breaksAlibiOf: culprit.id, linksSuspect: culprit.id }
    );

    // 4. Motive proof clue pointing to true motive & culprit
    addClue(
      'gallery',
      fmtTime(todMinutes - 28),
      `Hidden Document: ${trueMotive.label}`,
      `${trueMotive.detail} A penciled note in the margin bears the initials "${culprit.initials}".`,
      { isKey: true, linksSuspect: culprit.id, linksMotive: trueMotive.id }
    );

    // 5. Trace clue tying culprit to the weapon / method
    addClue(
      'courtyard',
      fmtTime(todMinutes + 4),
      `Discarded Evidence Near Drain`,
      `A damp silk handkerchief smeared with trace evidence matching the ${method.label.toLowerCase()}—monogrammed "${culprit.initials}".`,
      { isKey: true, linksSuspect: culprit.id, linksMethod: method.id }
    );

    // 6. Red herring clue (innocent secret of another suspect!)
    const herring = suspects.find((s) => !s.isCulprit && s.id !== witness.id) || witness;
    addClue(
      'conservatory',
      fmtTime(todMinutes - 22),
      `Torn Private Note (${herring.name})`,
      `A crumpled scrap mentioning a secret meeting unrelated to the killing. Looks suspicious at first, though timestamps place ${herring.name} far from the ${crimeRoom.name}.`,
      { linksSuspect: herring.id }
    );

    // 7. Time-of-death anchor clue
    addClue(
      'kitchen',
      fmtTime(todMinutes + 2),
      `Stopped Wristwatch & Staff Chime`,
      `The victim's cracked wristwatch froze at ${todStr}, matching the sudden power flicker noted by kitchen staff.`,
      { isKey: false }
    );

    // True reconstruction timeline for final debrief
    const truthTimeline = [
      { time: fmtTime(todMinutes - 28), text: `${victim.name} prepared to expose ${culprit.name} (${trueMotive.label.toLowerCase()}).` },
      { time: fmtTime(todMinutes - 3), text: `${culprit.name} unlocked the ${crimeRoom.name} using their own keycard.` },
      { time: todStr, text: `${culprit.name} killed ${victim.name} using the ${method.label.toLowerCase()}.` },
      { time: fmtTime(todMinutes - 5), text: `${witness.name} spotted suspicious movement near the ${crimeRoom.name} corridor.` },
      { time: fmtTime(todMinutes + 4), text: `${culprit.name} disposed of trace evidence in the ${rooms.find((r) => r.id === 'courtyard').name}.` },
      { time: fmtTime(todMinutes + 12), text: `${culprit.name} invented a false alibi placing them in the ${alibiRoomForCulprit.name}.` },
    ].sort((a, b) => a.time.localeCompare(b.time));

    return {
      seed,
      title: `The Death of ${victim.name}`,
      settingName: setting.name,
      settingType: setting.type,
      summary: `Late this evening at ${setting.name}, ${victim.name} (${victim.role}) was found dead in the ${crimeRoom.name}. The storm outside has cut the roads—meaning the killer is still inside with you.`,
      victim,
      crimeRoom,
      method,
      trueMotive,
      todStr,
      todMinutes,
      rooms,
      suspects,
      culpritId: culprit.id,
      witnessId: witness.id,
      clues,
      methodsPool: METHODS,
      motivesPool: MOTIVES,
      truthTimeline,
    };
  }

  return { generateCase };
})();
