function legacyLayoutPattern(beds, baths) {
  return new RegExp(
    "^\\s*(" +
      beds +
      ")\\s*(?:bedrooms?|beds?|br|bd|b)\\s*\\/?\\s*(" +
      baths +
      ")\\s*(?:bathrooms?|baths?|ba|b)\\s*$",
    "i",
  );
}

const allBeds = "\\d+";
const allBaths = "\\d+(?:\\.5)?";
const legacyLayout = legacyLayoutPattern(allBeds, allBaths);

// Match old layouts in the database so the result count and pages agree.
export function layoutSearchCondition({ bedrooms, bathrooms }) {
  const fields = {};
  let beds = allBeds;
  let baths = allBaths;
  if (bedrooms !== undefined) {
    fields["preferredLayout.bedrooms"] = bedrooms;
    beds = "0*" + bedrooms;
  }
  if (bathrooms !== undefined) {
    fields["preferredLayout.bathrooms"] = bathrooms;
    baths = "0*" + String(bathrooms).replace(".", "\\.");
  }
  return {
    $or: [fields, { preferredLayout: legacyLayoutPattern(beds, baths) }],
  };
}

// Old profiles may still contain the former free-text field. Convert familiar
// layouts when reading them. The next profile edit saves the numeric values.
export function readRoommateLayout(profile) {
  if (!profile || typeof profile.preferredLayout !== "string") return profile;
  const match = profile.preferredLayout.match(legacyLayout);
  return {
    ...profile,
    preferredLayout: match
      ? { bedrooms: Number(match[1]), bathrooms: Number(match[2]) }
      : null,
  };
}
