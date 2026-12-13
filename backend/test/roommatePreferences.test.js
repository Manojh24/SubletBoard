import assert from "node:assert/strict";
import test from "node:test";
import { buildRoommateQuery } from "../utils/buildRoommateQuery.js";
import { publicRoommate } from "../utils/roommateGender.js";
import { validateRoommate } from "../utils/validateRoommate.js";

const profile = {
  budget: 1200,
  moveInDate: "2027-01-01",
  neighborhoods: ["Fenway"],
  sleepSchedule: "flexible",
  pets: "ok",
  smoking: false,
  bio: "I like hiking.",
};

test("old profiles need no new fields and optional fields can be cleared", () => {
  const { value } = validateRoommate(profile);
  assert.equal(value.preferredLayout, "");
  assert.equal(value.gender, "");
  assert.equal(value.genderPublic, false);
  const cleared = validateRoommate({
    ...profile,
    preferredLayout: "  ",
    gender: "",
    genderPublic: true,
  });
  assert.deepEqual(cleared.value, value);
});

test("layout is trimmed and a specific gender stays private by default", () => {
  const { value } = validateRoommate({
    ...profile,
    preferredLayout: " 2 bed / 2 bath ",
    gender: "female",
  });
  assert.equal(value.preferredLayout, "2 bed / 2 bath");
  assert.equal(value.gender, "female");
  assert.equal(value.genderPublic, false);
  assert.equal("gender" in publicRoommate(value), false);
});

test("only explicit consent exposes gender in public responses", () => {
  const selected = { ...profile, gender: "nonbinary" };
  assert.deepEqual(publicRoommate(selected), profile);
  assert.deepEqual(
    publicRoommate({ ...selected, genderPublic: "true" }),
    profile,
  );
  const visible = { ...selected, genderPublic: true };
  assert.deepEqual(publicRoommate(visible), visible);
  assert.deepEqual(
    publicRoommate({ ...visible, genderPublic: false }),
    profile,
  );
});

test("Any includes undisclosed profiles and a gender filter requires opt-in", () => {
  assert.deepEqual(buildRoommateQuery({ gender: "" }).filter, {
    hidden: false,
  });
  assert.deepEqual(
    buildRoommateQuery({ gender: "male", sleep: "late" }).filter,
    {
      hidden: false,
      gender: "male",
      genderPublic: true,
      sleepSchedule: "late",
    },
  );
});

test("invalid values cannot be saved or used as a gender filter", () => {
  for (const gender of ["unknown", ["male", "female"], { $ne: "" }]) {
    assert.ok(validateRoommate({ ...profile, gender }).error);
    assert.ok(buildRoommateQuery({ gender }).error);
  }
  assert.ok(validateRoommate({ ...profile, genderPublic: "true" }).error);
  assert.ok(
    validateRoommate({ ...profile, preferredLayout: "a".repeat(41) }).error,
  );
});
