import { NEIGHBORHOODS } from "../constants/neighborhoods.js";
import { isValidDateString } from "./dates.js";
import { GENDERS } from "./roommateGender.js";

const SLEEP_SCHEDULES = ["early", "late", "flexible"];
// has: I have a pet. ok: fine with pets. no: no pets please.
const PETS = ["has", "ok", "no"];

const isWholeNumber = (n) => typeof n === "number" && Number.isInteger(n);
const isText = (s, min, max) =>
  typeof s === "string" && s.trim().length >= min && s.trim().length <= max;

// Checks a create or edit request. Only the fields below are read, so a
// request cannot set hidden, author fields or seeded.
// Returns { error } or { value } with clean values ready to save.
export function validateRoommate(body) {
  if (!body || typeof body !== "object") {
    return { error: "Request body is required" };
  }
  const {
    budget,
    preferredLayout = null,
    household = null,
    gender = "",
    genderPublic = false,
    neighborhoods,
    moveInDate,
    moveInEndDate = "",
    sleepSchedule,
    pets,
    smoking,
    bio,
  } = body;

  if (!isWholeNumber(budget) || budget <= 0 || budget > 10000) {
    return { error: "Budget must be a whole number from 1 to 10000" };
  }
  if (
    preferredLayout !== null &&
    (typeof preferredLayout !== "object" || Array.isArray(preferredLayout))
  ) {
    return {
      error: "Preferred layout must contain numeric room counts or be blank",
    };
  }
  const { bedrooms = null, bathrooms = null } = preferredLayout ?? {};
  if (bedrooms !== null && (!Number.isSafeInteger(bedrooms) || bedrooms < 0)) {
    return { error: "Bedrooms must be a nonnegative whole number" };
  }
  if (
    bathrooms !== null &&
    (typeof bathrooms !== "number" ||
      bathrooms < 0 ||
      !Number.isSafeInteger(bathrooms * 2))
  ) {
    return {
      error: "Bathrooms must be a nonnegative number in half-bath increments",
    };
  }
  let householdDetails = null;
  if (household !== null) {
    if (typeof household !== "object" || Array.isArray(household)) {
      return { error: "Invalid household details" };
    }
    if (bedrooms === null || bathrooms === null) {
      return { error: "Enter the bedroom and bathroom counts for your place" };
    }
    const { openSpots, about = "", listingUrl = "" } = household;
    if (!Number.isSafeInteger(openSpots) || openSpots < 1) {
      return { error: "Open spots must be a positive whole number" };
    }
    if (!isText(about, 0, 500)) {
      return { error: "About the household must be at most 500 characters" };
    }
    if (typeof listingUrl !== "string")
      return { error: "Invalid listing or photo link" };
    const url = listingUrl.trim();
    if (
      url &&
      (!URL.canParse(url) ||
        !["http:", "https:"].includes(new URL(url).protocol))
    ) {
      return { error: "Enter a full http or https listing or photo link" };
    }
    householdDetails = {
      openSpots,
      about: about.trim(),
      listingUrl: url ? new URL(url).href : "",
    };
  }
  if (gender !== "" && !GENDERS.includes(gender)) {
    return { error: "Unknown gender option" };
  }
  if (typeof genderPublic !== "boolean") {
    return { error: "Gender visibility must be true or false" };
  }
  if (!Array.isArray(neighborhoods) || neighborhoods.length < 1) {
    return { error: "Please choose at least one neighborhood" };
  }
  if (!neighborhoods.every((n) => NEIGHBORHOODS.includes(n))) {
    return { error: "Please choose neighborhoods from the list" };
  }
  if (new Set(neighborhoods).size !== neighborhoods.length) {
    return { error: "Each neighborhood can only be chosen once" };
  }
  if (!isValidDateString(moveInDate)) {
    return { error: "Move-in date must be a valid date (YYYY-MM-DD)" };
  }
  if (moveInEndDate !== "" && !isValidDateString(moveInEndDate)) {
    return { error: "Latest move-in date must be a valid date (YYYY-MM-DD)" };
  }
  if (moveInEndDate && moveInEndDate < moveInDate) {
    return { error: "Latest move-in date cannot be before the earliest date" };
  }
  if (!SLEEP_SCHEDULES.includes(sleepSchedule)) {
    return { error: 'Sleep schedule must be "early", "late" or "flexible"' };
  }
  if (!PETS.includes(pets)) {
    return { error: 'Pets must be "has", "ok" or "no"' };
  }
  if (typeof smoking !== "boolean") {
    return { error: "Smoking must be true or false" };
  }
  if (!isText(bio, 1, 500)) {
    return { error: "Bio is required and must be at most 500 characters" };
  }

  return {
    value: {
      budget,
      household: householdDetails,
      preferredLayout:
        bedrooms === null && bathrooms === null
          ? null
          : { bedrooms, bathrooms },
      gender,
      genderPublic: gender !== "" && genderPublic,
      neighborhoods,
      moveInDate: new Date(moveInDate),
      moveInEndDate: moveInEndDate ? new Date(moveInEndDate) : null,
      sleepSchedule,
      pets,
      smoking,
      bio: bio.trim(),
    },
  };
}

// Body of PATCH /api/roommates/:id/visibility. Only a real true or false
// is accepted, not "true" or 1.
export function validateVisibility(body) {
  const hidden = body?.hidden;
  if (typeof hidden !== "boolean") {
    return { error: "Hidden must be true or false" };
  }
  return { value: hidden };
}
