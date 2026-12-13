import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import RoommateBudget from "../RoommateBudget/RoommateBudget.jsx";
import { formatMoveInDate } from "../../utils/format.js";
import {
  GENDER_LABELS,
  PETS_LABELS,
  SLEEP_LABELS,
  initials,
  roommateShape,
  smokingLabel,
} from "../../utils/roommateLabels.js";
import "./RoommateCard.css";

// One roommate profile in a grid. The whole card opens the profile.
// `children` adds buttons under the card (used on the My profile page).
function RoommateCard({ roommate, children }) {
  return (
    <article className="roommate-card">
      <header className="roommate-card-head">
        <span className="roommate-avatar" aria-hidden="true">
          {initials(roommate.authorName)}
        </span>
        <div>
          <h2 className="roommate-card-name">
            <Link to={`/roommates/${roommate._id}`}>{roommate.authorName}</Link>
          </h2>
          <p className="roommate-card-move-in">
            Moving in{" "}
            {formatMoveInDate(roommate.moveInDate, roommate.moveInEndDate)}
          </p>
        </div>
      </header>

      <RoommateBudget
        className="roommate-card-budget"
        budget={roommate.budget}
        preferredLayout={roommate.preferredLayout}
        openSpots={roommate.household?.openSpots}
      />
      <p className="roommate-card-areas">{roommate.neighborhoods.join(", ")}</p>

      <ul className="roommate-card-tags" aria-label="Profile highlights">
        {roommate.genderPublic && <li>{GENDER_LABELS[roommate.gender]}</li>}
        <li>{SLEEP_LABELS[roommate.sleepSchedule]}</li>
        <li>{PETS_LABELS[roommate.pets]}</li>
        <li>{smokingLabel(roommate.smoking)}</li>
      </ul>

      <p className="roommate-card-bio">{roommate.bio}</p>
      {children && <div className="roommate-card-actions">{children}</div>}
    </article>
  );
}

RoommateCard.propTypes = {
  roommate: roommateShape.isRequired,
  children: PropTypes.node,
};

export default RoommateCard;
