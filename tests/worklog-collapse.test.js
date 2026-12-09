import assert from "node:assert/strict";
import test from "node:test";
import { collapseWorklogs } from "../server/worklogCollapse.js";

test("exact copies of one worklog count once", () => {
  const copies = Array.from({ length: 7 }, (_, index) => ({
    id: 100 + index,
    issueId: "1",
    date: "2026-12-08",
    startTime: "09:00:00",
    seconds: 40 * 60,
    description: "Morehouse Foods",
    member: "Clara",
    tempoApp: false,
    createdAt: `2026-12-08T17:00:0${index}Z`,
  }));
  const kept = collapseWorklogs(copies);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].member, "Clara");
  assert.equal(kept[0].seconds, 2400);
});

test("a Tempo app mirror of the same work is not added on top of Clara", () => {
  const kept = collapseWorklogs([
    {
      id: 1,
      jiraWorklogId: 50,
      issueId: "9",
      date: "2026-12-07",
      startTime: "10:00:00",
      seconds: 18 * 60,
      description: "Brandastic deck",
      member: "Clara",
      tempoApp: false,
    },
    {
      id: 2,
      jiraWorklogId: 50,
      issueId: "9",
      date: "2026-12-07",
      startTime: "10:00:00",
      seconds: 18 * 60,
      description: "Brandastic deck",
      member: "Clara",
      tempoApp: true,
    },
  ]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].tempoApp, false);
});

test("Jira-signed time that Tempo stored under the app still counts for that person", () => {
  const kept = collapseWorklogs([
    {
      id: 1,
      issueId: "dss",
      date: "2026-12-08",
      startTime: "11:00:00",
      seconds: 20 * 60,
      description: "Dental Smart Solutions-USA",
      member: "Clara",
      tempoApp: false,
    },
    {
      id: 2,
      issueId: "morehouse",
      date: "2026-12-08",
      startTime: "13:00:00",
      seconds: 40 * 60,
      description: "Morehouse Foods",
      member: "Clara",
      tempoApp: true,
    },
    {
      id: 3,
      issueId: "friar",
      date: "2026-12-07",
      startTime: "14:00:00",
      seconds: 57 * 60,
      description: "Friar Tux wedding",
      member: "Clara",
      tempoApp: true,
    },
    {
      id: 4,
      issueId: "calops",
      date: "2026-12-08",
      startTime: "15:00:00",
      seconds: 11 * 60,
      description: "CalOPS",
      member: "Clara",
      tempoApp: true,
    },
  ]);
  const minutes = kept.reduce((sum, log) => sum + log.seconds, 0) / 60;
  assert.equal(kept.length, 4);
  assert.equal(minutes, 20 + 40 + 57 + 11);
});

test("overlapping Tempo app time on the same issue and note is dropped", () => {
  const kept = collapseWorklogs([
    {
      id: 1,
      issueId: "1",
      date: "2026-12-08",
      startTime: "09:00:00",
      seconds: 60 * 60,
      description: "Same note",
      member: "Clara",
      tempoApp: false,
    },
    {
      id: 2,
      issueId: "1",
      date: "2026-12-08",
      startTime: "09:20:00",
      seconds: 60 * 60,
      description: "Same note",
      member: "Unassigned",
      tempoApp: true,
    },
  ]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].id, 1);
});
