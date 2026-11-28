import assert from "node:assert/strict";
import test from "node:test";
import { nextStep } from "./next-step.ts";

const now = new Date("2026-11-29T14:30:00.000Z");
const at = (iso: string) => new Date(iso);

test("closed statuses win over any follow-up date", () => {
  for (const status of ["WON", "LOST", "SPAM"] as const) {
    assert.deepEqual(nextStep({ status, followUpAt: null }, now), { kind: "closed", status });
    assert.deepEqual(nextStep({ status, followUpAt: at("2026-11-01T00:00:00Z") }, now), { kind: "closed", status });
  }
});

test("a new lead with no follow-up needs a reply", () => {
  assert.deepEqual(nextStep({ status: "NEW", followUpAt: null }, now), { kind: "reply" });
});

test("a new lead with a future follow-up still needs a reply", () => {
  assert.deepEqual(nextStep({ status: "NEW", followUpAt: at("2026-12-05T00:00:00Z") }, now), { kind: "reply" });
});

test("an overdue follow-up beats NEW", () => {
  assert.deepEqual(nextStep({ status: "NEW", followUpAt: at("2026-11-20T00:00:00Z") }, now), { kind: "overdue", dueOn: "2026-11-20" });
});

test("UTC day boundaries decide overdue versus due today", () => {
  assert.deepEqual(nextStep({ status: "CONTACTED", followUpAt: at("2026-11-28T23:59:00Z") }, now), { kind: "overdue", dueOn: "2026-11-28" });
  assert.deepEqual(nextStep({ status: "CONTACTED", followUpAt: at("2026-11-29T00:00:00Z") }, now), { kind: "due-today" });
  assert.deepEqual(nextStep({ status: "QUALIFIED", followUpAt: at("2026-11-29T23:59:00Z") }, now), { kind: "due-today" });
  assert.deepEqual(nextStep({ status: "QUALIFIED", followUpAt: at("2026-11-30T00:00:00Z") }, now), { kind: "waiting", dueOn: "2026-11-30" });
});

test("now just after midnight UTC still counts the same day as today", () => {
  const early = at("2026-11-29T00:00:01Z");
  assert.deepEqual(nextStep({ status: "CONTACTED", followUpAt: at("2026-11-29T00:00:00Z") }, early), { kind: "due-today" });
  assert.deepEqual(nextStep({ status: "CONTACTED", followUpAt: at("2026-11-28T23:59:59Z") }, early), { kind: "overdue", dueOn: "2026-11-28" });
});

test("a contacted or qualified lead with a future follow-up waits", () => {
  assert.deepEqual(nextStep({ status: "CONTACTED", followUpAt: at("2026-12-10T00:00:00Z") }, now), { kind: "waiting", dueOn: "2026-12-10" });
});

test("a contacted or qualified lead with no follow-up needs one scheduled", () => {
  assert.deepEqual(nextStep({ status: "CONTACTED", followUpAt: null }, now), { kind: "schedule" });
  assert.deepEqual(nextStep({ status: "QUALIFIED", followUpAt: null }, now), { kind: "schedule" });
});
