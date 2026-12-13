import PropTypes from "prop-types";
import { formatRent } from "../../utils/format.js";
import { layoutShape } from "../../utils/roommateLabels.js";
import "./RoommateBudget.css";

function RoommateBudget({ budget, preferredLayout, openSpots, className }) {
  const { bedrooms, bathrooms } = preferredLayout ?? {};
  const layout = [
    bedrooms != null && `${bedrooms} bed`,
    bathrooms != null && `${bathrooms} bath`,
  ]
    .filter(Boolean)
    .join(" / ");
  return (
    <p className={`roommate-budget ${className}`}>
      <span>
        <strong>{formatRent(budget)}</strong> / month budget
      </span>
      {layout && (
        <span
          className="roommate-layout"
          title={openSpots ? "Available in this household" : "Preferred layout"}
        >
          {layout}
          {openSpots &&
            ` · ${openSpots} ${openSpots === 1 ? "spot" : "spots"} open`}
        </span>
      )}
    </p>
  );
}

RoommateBudget.propTypes = {
  budget: PropTypes.number.isRequired,
  preferredLayout: layoutShape,
  openSpots: PropTypes.number,
  className: PropTypes.string.isRequired,
};

export default RoommateBudget;
