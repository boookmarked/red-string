/**
 * RED STRING — Investigation Engine
 * Tracks discovered clues, suspect interviews, confrontations, timeline clashes,
 * and final accusation scoring.
 */
window.REDSTRING = window.REDSTRING || {};

window.REDSTRING.Engine = (function () {
  'use strict';

  class InvestigationEngine {
    constructor(seed) {
      this.newCase(seed);
    }

    newCase(seed) {
      this.c = window.REDSTRING.Generator.generateCase(seed);
      this.selectedRoomId = this.c.rooms[0].id;
      this.selectedSuspectId = this.c.suspects[0].id;
      this.solved = false;
      this.verdict = null;
      this.contradictions = [];
      this.recomputeContradictions();
    }

    searchRoom(roomId) {
      const room = this.c.rooms.find((r) => r.id === roomId);
      if (!room) return [];
      room.searched = true;
      const found = [];
      this.c.clues.forEach((cl) => {
        if (cl.roomId === roomId && !cl.discovered) {
          cl.discovered = true;
          found.push(cl);
        }
      });
      this.recomputeContradictions();
      return found;
    }

    askSuspect(suspectId, topic) {
      const s = this.c.suspects.find((x) => x.id === suspectId);
      if (!s) return null;
      s.interviewed = true;

      let entry = null;
      if (topic === 'alibi' && !s.alibiAsked) {
        s.alibiAsked = true;
        entry = { label: `ALIBI CLAIM · ${this.c.todStr}`, text: s.statement, cracked: false };
      } else if (topic === 'saw' && !s.sawAsked) {
        s.sawAsked = true;
        entry = { label: 'WITNESS OBSERVATION', text: s.sawText, cracked: false };
      } else if (topic === 'motive' && !s.motiveAsked) {
        s.motiveAsked = true;
        entry = { label: 'RELATIONSHIP & MOTIVE', text: s.motiveText, cracked: false };
      }

      if (entry) {
        s.transcript.push(entry);
        this.recomputeContradictions();
      }
      return entry;
    }

    presentEvidence(suspectId, clueId) {
      const s = this.c.suspects.find((x) => x.id === suspectId);
      const clue = this.c.clues.find((x) => x.id === clueId);
      if (!s || !clue) return { success: false, msg: 'Select valid evidence.' };

      if (clue.breaksAlibiOf === s.id) {
        s.cracked = true;
        s.interviewed = true;
        s.transcript.push({
          label: `CONTRADICTION EXPOSED — ${clue.title}`,
          text: s.crackText,
          cracked: true,
        });
        this.recomputeContradictions();
        return { success: true, msg: `${s.name}'s alibi just shattered!` };
      }

      s.transcript.push({
        label: `CONFRONTED WITH ${clue.title}`,
        text: s.isCulprit
          ? `"That proves nothing about where I was! Keep looking if you think you can pin this on me."`
          : `"I've already told you the truth—that clue doesn't contradict my alibi."`,
        cracked: false,
      });
      return { success: false, msg: `${s.name} brushed off that clue.` };
    }

    recomputeContradictions() {
      const list = [];
      this.c.suspects.forEach((s) => {
        if (!s.alibiAsked) return;
        this.c.clues.forEach((cl) => {
          if (cl.discovered && cl.breaksAlibiOf === s.id) {
            list.push({
              id: `${s.id}_${cl.id}`,
              suspectId: s.id,
              suspectName: s.name,
              clueId: cl.id,
              clueTitle: cl.title,
              time: cl.time,
              reason: `${s.name} claims they were in the ${s.claimedRoomName} at ${this.c.todStr}, but "${cl.title}" proves otherwise.`,
            });
          }
        });
      });
      this.contradictions = list;
    }

    getTimelineItems() {
      const items = [
        {
          time: this.c.todStr,
          timeMin: this.c.todMinutes,
          title: `Estimated Time of Death — ${this.c.victim.name}`,
          desc: `Victim found inside the ${this.c.crimeRoom.name}.`,
          isTod: true,
          clashReason: null,
        },
      ];

      this.c.clues.forEach((cl) => {
        if (!cl.discovered) return;
        const clash = this.contradictions.find((ct) => ct.clueId === cl.id);
        items.push({
          time: cl.time,
          timeMin: cl.timeMin,
          title: `Clue: ${cl.title}`,
          desc: cl.desc,
          isTod: false,
          clashReason: clash ? clash.reason : null,
        });
      });

      this.c.suspects.forEach((s) => {
        if (!s.alibiAsked) return;
        const clash = this.contradictions.find((ct) => ct.suspectId === s.id);
        items.push({
          time: this.c.todStr,
          timeMin: this.c.todMinutes + 0.1,
          title: `Claim: ${s.name} (${s.claimedRoomName})`,
          desc: s.statement,
          isTod: false,
          clashReason: clash ? `CONTRADICTED by physical evidence (${clash.clueTitle})` : null,
        });
      });

      return items.sort((a, b) => a.timeMin - b.timeMin);
    }

    getProgress() {
      const totalRooms = this.c.rooms.length;
      const searched = this.c.rooms.filter((r) => r.searched).length;
      const interviewed = this.c.suspects.filter((s) => s.alibiAsked).length;
      const totalSuspects = this.c.suspects.length;
      const contraFound = this.contradictions.length > 0 ? 1 : 0;
      const cracked = this.c.suspects.some((s) => s.cracked) ? 1 : 0;

      const pct = Math.round(
        ((searched / totalRooms) * 40 +
          (interviewed / totalSuspects) * 30 +
          contraFound * 15 +
          cracked * 15)
      );
      return { searched, totalRooms, interviewed, totalSuspects, pct, hasContra: Boolean(contraFound), hasCracked: Boolean(cracked) };
    }

    accuse(suspectId, methodId, motiveId, clueId) {
      const culpritRight = suspectId === this.c.culpritId;
      const methodRight = methodId === this.c.method.id;
      const motiveRight = motiveId === this.c.trueMotive.id;
      const clueObj = this.c.clues.find((cl) => cl.id === clueId);
      const evidenceRight = Boolean(clueObj && clueObj.breaksAlibiOf === this.c.culpritId);

      let score = 0;
      if (culpritRight) score += 50;
      if (methodRight) score += 20;
      if (motiveRight) score += 20;
      if (evidenceRight) score += 10;

      let rank = 'Wrongly Arrested';
      let summary = `The real culprit slipped away while you arrested the wrong suspect. Review the true timeline below to see the missed clues.`;
      if (culpritRight && score === 100) {
        rank = 'Master Sleuth';
        summary = `Flawless deduction. You nailed the culprit, weapon, motive, and smoking-gun contradiction.`;
      } else if (culpritRight && score >= 70) {
        rank = 'Lead Inspector';
        summary = `You caught the right killer! A couple of forensic details slipped past, but the case holds in court.`;
      } else if (culpritRight) {
        rank = 'Junior Detective';
        summary = `You arrested the right person—mostly on instinct. Stronger evidence would tighten the verdict.`;
      }

      this.solved = true;
      this.verdict = { culpritRight, methodRight, motiveRight, evidenceRight, score, rank, summary };
      return this.verdict;
    }
  }

  return { InvestigationEngine };
})();
