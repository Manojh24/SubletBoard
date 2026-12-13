export const GENDERS = ["female", "male", "nonbinary", "other"];

// Only the owner's edit form needs a private selection.
export function publicRoommate(profile) {
  const { gender, genderPublic, ...rest } = profile;
  if (genderPublic === true && GENDERS.includes(gender)) {
    return { ...rest, gender, genderPublic: true };
  }
  return rest;
}
