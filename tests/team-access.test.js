import assert from "node:assert/strict";
import test from "node:test";
import { hoursEmailAllowed } from "../server/teamAccess.js";

test("only Justin and Sandy can load team hours", () => {
  assert.equal(hoursEmailAllowed("justin@brandastic.com"), true);
  assert.equal(hoursEmailAllowed("Justin@Brandastic.com"), true);
  assert.equal(hoursEmailAllowed(" sandy@brandastic.com "), true);
  assert.equal(hoursEmailAllowed("sandy@brandastic.com"), true);
  assert.equal(hoursEmailAllowed("someone@brandastic.com"), false);
  assert.equal(hoursEmailAllowed(""), false);
  assert.equal(hoursEmailAllowed(undefined), false);
});

test("a matching profile email is enough", () => {
  assert.equal(hoursEmailAllowed("other@example.com", "justin@brandastic.com"), true);
  assert.equal(hoursEmailAllowed("other@example.com", "other@example.com"), false);
});
