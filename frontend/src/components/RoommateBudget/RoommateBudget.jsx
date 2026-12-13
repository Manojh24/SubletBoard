import PropTypes from "prop-types";
import { formatRent } from "../../utils/format.js";
import "./RoommateBudget.css";

function RoommateBudget({ budget, preferredLayout, className }) {
  return (
    <p className={`roommate-budget ${className}`}>
      <span>
        <strong>{formatRent(budget)}</strong> / month budget
      </span>
      {preferredLayout && (
        <span className="roommate-layout" title="Preferred layout">
          {preferredLayout}
        </span>
      )}
    </p>
  );
}

RoommateBudget.propTypes = {
  budget: PropTypes.number.isRequired,
  preferredLayout: PropTypes.string,
  className: PropTypes.string.isRequired,
};

export default RoommateBudget;
