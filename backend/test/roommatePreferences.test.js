import assert from "node:assert/strict";
import test from "node:test";
import { NEIGHBORHOODS } from "../constants/neighborhoods.js";
import { buildRoommateQuery } from "../utils/buildRoommateQuery.js";
import { publicRoommate } from "../utils/roommateGender.js";
import { readRoommateLayout } from "../utils/roommateLayout.js";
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
  assert.equal(value.preferredLayout, null);
  assert.equal(value.gender, "");
  assert.equal(value.genderPublic, false);
  const cleared = validateRoommate({
    ...profile,
    preferredLayout: null,
    gender: "",
    genderPublic: true,
  });
  assert.deepEqual(cleared.value, value);
});

test("layout uses numeric counts and a specific gender stays private by default", () => {
  const { value } = validateRoommate({
    ...profile,
    preferredLayout: { bedrooms: 2, bathrooms: 1 },
    gender: "female",
  });
  assert.deepEqual(value.preferredLayout, { bedrooms: 2, bathrooms: 1 });
  assert.equal(value.gender, "female");
  assert.equal(value.genderPublic, false);
  assert.equal("gender" in publicRoommate(value), false);
});

test("optional room counts preserve zero and half baths; strings are rejected", () => {
  const validate = (preferredLayout) =>
    validateRoommate({ ...profile, preferredLayout });
  assert.deepEqual(validate({ bedrooms: 0 }).value.preferredLayout, {
    bedrooms: 0,
    bathrooms: null,
  });
  assert.deepEqual(validate({ bathrooms: 1.5 }).value.preferredLayout, {
    bedrooms: null,
    bathrooms: 1.5,
  });
  assert.equal(
    validate({ bedrooms: null, bathrooms: null }).value.preferredLayout,
    null,
  );
  for (const layout of [
    "2b 1b",
    { bedrooms: "2" },
    { bedrooms: 1.5 },
    { bathrooms: -1 },
    { bathrooms: 0.25 },
  ]) {
    assert.ok(validate(layout).error);
  }
});

test("legacy layout text is read as counts when recognizable", () => {
  for (const preferredLayout of ["2b 1b", "2 bed / 1 bath"]) {
    assert.deepEqual(readRoommateLayout({ preferredLayout }).preferredLayout, {
      bedrooms: 2,
      bathrooms: 1,
    });
  }
  assert.equal(
    readRoommateLayout({ preferredLayout: "flexible" }).preferredLayout,
    null,
  );
});

test("a household reuses the numeric layout and records the number of open spots", () => {
  const place = { ...profile, preferredLayout: { bedrooms: 3, bathrooms: 2 } };
  const save = (household) => validateRoommate({ ...place, household });
  const listingUrl = "https://example.com/photos";
  assert.deepEqual(
    save({ openSpots: 1, about: " Two of us. ", listingUrl }).value.household,
    { openSpots: 1, about: "Two of us.", listingUrl },
  );
  assert.deepEqual(save({ openSpots: 2 }).value.household, {
    openSpots: 2,
    about: "",
    listingUrl: "",
  });
  assert.equal(save(null).value.household, null);
  assert.equal(validateRoommate(profile).value.household, null);
  for (const openSpots of [undefined, 0, -1, 1.5, "2"])
    assert.ok(save({ openSpots }).error);
  for (const link of ["some text", "javascript:void(0)", "/photos"])
    assert.ok(save({ openSpots: 1, listingUrl: link }).error);
  assert.ok(
    validateRoommate({ ...profile, household: { openSpots: 1 } }).error,
  );
});

test("each layout filter matches exact counts alone or together", () => {
  for (const [query, fields, match, mismatch] of [
    [{ bedrooms: "0" }, { "preferredLayout.bedrooms": 0 }, "0b 1b", "10b 1b"],
    [
      { bathrooms: "1.5" },
      { "preferredLayout.bathrooms": 1.5 },
      "3 beds / 1.5 baths",
      "2b 1b",
    ],
    [
      { bedrooms: "2", bathrooms: "1" },
      { "preferredLayout.bedrooms": 2, "preferredLayout.bathrooms": 1 },
      "02b 1b",
      "2b 1.5b",
    ],
  ]) {
    const { filter } = buildRoommateQuery({
      ...query,
      gender: "male",
      moveInFrom: "2027-01-01",
    });
    const [numeric, legacy] = filter.$and[0].$or;
    assert.deepEqual(numeric, fields);
    assert.match(match, legacy.preferredLayout);
    assert.doesNotMatch(mismatch, legacy.preferredLayout);
    assert.equal(filter.genderPublic, true);
    assert.ok(filter.$or);
  }
  assert.deepEqual(buildRoommateQuery({ bedrooms: "", bathrooms: "" }).filter, {
    hidden: false,
  });
  for (const invalid of [
    { bedrooms: "1.5" },
    { bathrooms: "0.2" },
    { bedrooms: "-1" },
    { bedrooms: ["2"] },
  ]) {
    assert.ok(buildRoommateQuery(invalid).error);
  }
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
});

test("pet owners and pet-friendly roommates match in either direction", () => {
  for (const pets of ["has", "ok"]) {
    assert.deepEqual(buildRoommateQuery({ pets }).filter, {
      hidden: false,
      pets: { $in: ["has", "ok"] },
    });
  }
  assert.equal(buildRoommateQuery({ pets: "no" }).filter.pets, "no");
  assert.equal("pets" in buildRoommateQuery({ pets: "" }).filter, false);
});

test("all listed neighborhoods can be selected, and at least one is required", () => {
  const { value } = validateRoommate({
    ...profile,
    neighborhoods: NEIGHBORHOODS,
  });
  assert.deepEqual(value.neighborhoods, NEIGHBORHOODS);
  assert.ok(validateRoommate({ ...profile, neighborhoods: [] }).error);
});

test("move-in ranges accept a single day or a valid latest date", () => {
  assert.equal(validateRoommate(profile).value.moveInEndDate, null);
  for (const end of [profile.moveInDate, "2027-01-15"]) {
    const { value } = validateRoommate({ ...profile, moveInEndDate: end });
    assert.deepEqual(value.moveInEndDate, new Date(end));
  }
  for (const end of ["2026-12-31", "2027-02-30"]) {
    assert.ok(validateRoommate({ ...profile, moveInEndDate: end }).error);
  }
});

test("move-in search checks inclusive overlap, including older single-date profiles", () => {
  const from = "2027-01-07";
  const to = "2027-01-14";
  const lower = [
    { moveInDate: { $gte: new Date(from) } },
    { moveInEndDate: { $gte: new Date(from) } },
  ];
  const upper = { $lte: new Date(to) };
  assert.deepEqual(
    buildRoommateQuery({ moveInFrom: from, moveInTo: to }).filter,
    {
      hidden: false,
      moveInDate: upper,
      $or: lower,
    },
  );
  assert.deepEqual(buildRoommateQuery({ moveInFrom: from }).filter, {
    hidden: false,
    $or: lower,
  });
  assert.deepEqual(buildRoommateQuery({ moveInTo: to }).filter, {
    hidden: false,
    moveInDate: upper,
  });
});
