import assert from "node:assert/strict";
import {
  calculateMatchScore,
  computeTournamentStandings,
  OFFICIAL_FFWS_PRESET,
} from "../src/lib/scoring.ts";
import type { Team } from "../src/lib/types.ts";

// 1. FFWS placement + kill scoring check
const booyah = calculateMatchScore(1, 11, OFFICIAL_FFWS_PRESET);
assert.equal(booyah.placementPts, 12);
assert.equal(booyah.killPts, 11);
assert.equal(booyah.totalPts, 23);

const tenth = calculateMatchScore(10, 4, OFFICIAL_FFWS_PRESET);
assert.equal(tenth.placementPts, 1);
assert.equal(tenth.totalPts, 5);

const twelfth = calculateMatchScore(12, 3, OFFICIAL_FFWS_PRESET);
assert.equal(twelfth.placementPts, 0);
assert.equal(twelfth.totalPts, 3);

// 2. Tie-breaker test: Same total points -> higher Booyahs wins
const teams: Team[] = [
  { id: "a", name: "Alpha", tag: "ALP", logoAccent: "#FF331F", captainUserId: "u1", inviteCode: "1", verified: true, region: "IN", members: [], createdAt: "" },
  { id: "b", name: "Bravo", tag: "BRV", logoAccent: "#F2B63D", captainUserId: "u2", inviteCode: "2", verified: true, region: "IN", members: [], createdAt: "" },
  { id: "c", name: "Cobra", tag: "CBR", logoAccent: "#22C55E", captainUserId: "u3", inviteCode: "3", verified: true, region: "IN", members: [], createdAt: "" },
];

const standingsBooyahTie = computeTournamentStandings(
  {
    registeredTeamIds: ["a", "b"],
    pointsPreset: OFFICIAL_FFWS_PRESET,
    matches: [
      {
        id: "m1",
        matchNumber: 1,
        map: "Bermuda",
        status: "COMPLETED",
        // Alpha: 1st (12) + 3 kills = 15 pts, 1 Booyah
        // Bravo: 2nd (9) + 6 kills = 15 pts, 0 Booyah
        results: [
          { teamId: "a", placement: 1, kills: 3 },
          { teamId: "b", placement: 2, kills: 6 },
        ],
      },
    ],
  },
  teams
);
assert.equal(standingsBooyahTie[0].teamId, "a", "Tie on total pts must break by Booyahs");

// 3. Tie-breaker test: Same total pts & Booyahs -> higher kills wins
const standingsKillTie = computeTournamentStandings(
  {
    registeredTeamIds: ["b", "c"],
    pointsPreset: OFFICIAL_FFWS_PRESET,
    matches: [
      {
        id: "m1",
        matchNumber: 1,
        map: "Purgatory",
        status: "COMPLETED",
        // Bravo: 2nd (9) + 5 kills = 14
        // Cobra: 3rd (8) + 6 kills = 14 (more kills wins!)
        results: [
          { teamId: "b", placement: 2, kills: 5 },
          { teamId: "c", placement: 3, kills: 6 },
        ],
      },
    ],
  },
  teams
);
assert.equal(standingsKillTie[0].teamId, "c", "Tie on pts+Booyahs must break by total kills");

// 4. Rank movement delta calculation across 2 matches
const standingsMulti = computeTournamentStandings(
  {
    registeredTeamIds: ["a", "b"],
    pointsPreset: OFFICIAL_FFWS_PRESET,
    matches: [
      {
        id: "m1",
        matchNumber: 1,
        map: "Bermuda",
        status: "COMPLETED",
        results: [
          { teamId: "a", placement: 1, kills: 5 },
          { teamId: "b", placement: 6, kills: 1 },
        ],
      },
      {
        id: "m2",
        matchNumber: 2,
        map: "Alpine",
        status: "COMPLETED",
        results: [
          { teamId: "b", placement: 1, kills: 15 },
          { teamId: "a", placement: 12, kills: 0 },
        ],
      },
    ],
  },
  teams
);
assert.equal(standingsMulti[0].teamId, "b");
assert.equal(standingsMulti[0].deltaRank, 1);
assert.equal(standingsMulti[1].teamId, "a");
assert.equal(standingsMulti[1].deltaRank, -1);

console.log("ALL FFWS SCORING, TIE-BREAKER & DELTA TESTS PASSED");
