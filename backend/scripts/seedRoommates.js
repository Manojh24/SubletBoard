// Creates 1,200 synthetic roommate profiles, one for each synthetic student,
// plus one for the demo account so My profile can be shown in the demo.
// --replace-all replaces every roommate profile, including manual entries.
// --preview generates and validates profiles without connecting to MongoDB.
//
// This script does not read the users collection: the roommate feature is
// independent of the sublet feature. Each synthetic profile gets its own
// Faker name, email and a fixed author id outside the range seed:users uses.
import "dotenv/config";
import { ObjectId } from "mongodb";
import { closeDB, connectDB, getClient } from "../db/connection.js";
import { validateRoommate } from "../utils/validateRoommate.js";
import { createRoommateIndexes } from "../db/indexes.js";
import {
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  DEMO_USER_NAME,
} from "../constants/demoUser.js";
import { seededUserId, setUpFaker } from "./seedConfig.js";
import { generateRoommate } from "./generateRoommate.js";

const ROOMMATE_COUNT = 1200;
const HIDDEN_SHARE = 0.1;
// seed:users uses ids 1 to 101, so roommate authors start far above that.
const FIRST_AUTHOR_NUMBER = 10001;

const faker = setUpFaker();
const hasPlace = faker.helpers.shuffle(
  Array.from({ length: ROOMMATE_COUNT }, (_, i) => i < ROOMMATE_COUNT * 0.2),
);

const docs = [
  generateRoommate(
    faker,
    {
      _id: new ObjectId(DEMO_USER_ID),
      name: DEMO_USER_NAME,
      email: DEMO_USER_EMAIL,
    },
    false,
    false,
  ),
];

for (let i = 0; i < ROOMMATE_COUNT; i++) {
  const n = FIRST_AUTHOR_NUMBER + i;
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const handle = `${firstName}.${lastName}`
    .toLowerCase()
    .replace(/[^a-z.]/g, "");
  const author = {
    _id: seededUserId(n),
    name: `${firstName} ${lastName}`,
    // A domain no real student uses, so it never clashes with a sign up.
    email: `${handle}${n}@seed.subletboard.app`,
  };
  const hidden = faker.datatype.boolean({ probability: HIDDEN_SHARE });
  docs.push(generateRoommate(faker, author, hidden, hasPlace[i]));
}

for (const doc of docs) {
  const checked = validateRoommate({
    ...doc,
    moveInDate: doc.moveInDate.toISOString().slice(0, 10),
    moveInEndDate: doc.moveInEndDate?.toISOString().slice(0, 10) ?? "",
  });
  if (checked.error) throw new Error(checked.error);
}
console.log(
  `Generated ${docs.length} profiles: ${docs.filter((d) => d.household).length} with a place, ${docs.filter((d) => !d.household && d.preferredLayout).length} seeking a place with a layout preference, ${docs.filter((d) => !d.preferredLayout).length} with no layout preference.`,
);

if (!process.argv.includes("--preview")) {
  try {
    const db = await connectDB();
    const roommates = db.collection("roommates");
    await createRoommateIndexes(roommates);
    const replaceAll = process.argv.includes("--replace-all");
    async function replaceProfiles(session) {
      await roommates.deleteMany(replaceAll ? {} : { seeded: true }, {
        session,
      });
      const keepDemo =
        !replaceAll &&
        (await roommates.findOne({ authorId: docs[0].authorId }, { session }));
      const result = await roommates.insertMany(
        keepDemo ? docs.slice(1) : docs,
        { session },
      );
      return result.insertedCount;
    }
    const inserted = replaceAll
      ? await getClient().withSession((session) =>
          session.withTransaction(() => replaceProfiles(session)),
        )
      : await replaceProfiles();
    console.log(`Saved ${inserted} roommate profiles.`);
  } finally {
    await closeDB();
  }
}
