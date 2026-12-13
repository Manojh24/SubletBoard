import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { NEIGHBORHOODS } from "../../constants/neighborhoods.js";
import { GENDER_LABELS } from "../../utils/roommateLabels.js";
import "./RoommateForm.css";

const EMPTY_VALUES = {
  budget: "",
  hasPlace: false,
  openSpots: "",
  householdAbout: "",
  listingUrl: "",
  bedrooms: "",
  bathrooms: "",
  gender: "",
  genderPublic: false,
  moveInDate: "",
  moveInEndDate: "",
  neighborhoods: [],
  sleepSchedule: "",
  pets: "",
  smoking: false,
  bio: "",
};

const BIO_MAX = 500;

// Same rules as the server, so most mistakes are shown before sending.
function checkValues(v) {
  const errors = {};
  const budget = Number(v.budget);
  if (
    v.budget === "" ||
    !Number.isInteger(budget) ||
    budget < 1 ||
    budget > 10000
  ) {
    errors.budget = "Enter a whole number from 1 to 10,000.";
  }
  if (!v.moveInDate) errors.moveInDate = "Please choose a move-in date.";
  const bedrooms = Number(v.bedrooms);
  const bathrooms = Number(v.bathrooms);
  if (bedrooms < 0 || !Number.isSafeInteger(bedrooms)) {
    errors.bedrooms = "Enter a nonnegative whole number of bedrooms.";
  }
  if (bathrooms < 0 || !Number.isSafeInteger(bathrooms * 2)) {
    errors.bathrooms = "Enter a nonnegative bathroom count in steps of 0.5.";
  }
  if (v.hasPlace) {
    if (v.bedrooms === "") errors.bedrooms = "Enter the number of bedrooms.";
    if (v.bathrooms === "") errors.bathrooms = "Enter the number of bathrooms.";
    const spots = Number(v.openSpots);
    if (!Number.isSafeInteger(spots) || spots < 1) {
      errors.openSpots =
        "Enter how many roommates you still need (at least 1).";
    }
    const url = v.listingUrl.trim();
    if (
      url &&
      (!URL.canParse(url) ||
        !["http:", "https:"].includes(new URL(url).protocol))
    ) {
      errors.listingUrl = "Enter a full http or https link.";
    }
  }
  if (v.moveInEndDate && v.moveInEndDate < v.moveInDate) {
    errors.moveInEndDate = "Choose the earliest move-in date or a later date.";
  }
  if (v.neighborhoods.length < 1) {
    errors.neighborhoods = "Please choose at least one neighborhood.";
  }
  if (!v.sleepSchedule)
    errors.sleepSchedule = "Please choose your sleep schedule.";
  if (!v.pets) errors.pets = "Please choose an option for pets.";
  if (!v.bio.trim()) errors.bio = "Please write a few words about yourself.";
  if (v.bio.trim().length > BIO_MAX) {
    errors.bio = `About me must be at most ${BIO_MAX} characters.`;
  }
  return errors;
}

// Create and edit form for a roommate profile. onSubmit gets clean values
// (budget as a number) and returns a promise; if it fails, its message is
// shown.
function RoommateForm({ initialValues, onSubmit, submitLabel, cancelTo }) {
  const [values, setValues] = useState({ ...EMPTY_VALUES, ...initialValues });
  const [error, setError] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const errors = showErrors ? checkValues(values) : {};
  const [submitting, setSubmitting] = useState(false);
  const errorRef = useRef(null);

  // The message is at the top of a long form, so bring it into view.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center" });
  }, [error]);

  const handleChange = (event) => {
    const { name, type, value, checked } = event.target;
    setValues((v) => ({
      ...v,
      [name]: type === "checkbox" ? checked : value,
      // Changing the selection requires a fresh opt-in.
      ...(name === "gender" && { genderPublic: false }),
    }));
  };

  function errorProps(name) {
    return errors[name]
      ? {
          "aria-invalid": true,
          "aria-describedby": `roommate-${name}-error`,
        }
      : {};
  }

  function fieldError(name) {
    return (
      errors[name] && (
        <span className="roommate-form-error" id={`roommate-${name}-error`}>
          {errors[name]}
        </span>
      )
    );
  }

  // Keeps the list order, so the saved list matches the order on screen.
  const handleNeighborhood = (event) => {
    const { value, checked } = event.target;
    setValues((v) => ({
      ...v,
      neighborhoods: NEIGHBORHOODS.filter((n) =>
        n === value ? checked : v.neighborhoods.includes(n),
      ),
    }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setShowErrors(true);
    const firstError = Object.keys(checkValues(values))[0];
    if (firstError) {
      const form = event.currentTarget;
      requestAnimationFrame(() => {
        form.querySelector(`[name="${firstError}"]`)?.focus();
      });
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        budget: Number(values.budget),
        household: values.hasPlace
          ? {
              openSpots: Number(values.openSpots),
              about: values.householdAbout.trim(),
              listingUrl: values.listingUrl.trim(),
            }
          : null,
        preferredLayout:
          values.bedrooms === "" && values.bathrooms === ""
            ? null
            : {
                bedrooms:
                  values.bedrooms === "" ? null : Number(values.bedrooms),
                bathrooms:
                  values.bathrooms === "" ? null : Number(values.bathrooms),
              },
        gender: values.gender,
        genderPublic: values.genderPublic,
        moveInDate: values.moveInDate,
        moveInEndDate: values.moveInEndDate,
        neighborhoods: values.neighborhoods,
        sleepSchedule: values.sleepSchedule,
        pets: values.pets,
        smoking: values.smoking,
        bio: values.bio.trim(),
      });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  const layoutFields = (
    <fieldset className="roommate-form-layout roommate-form-wide">
      <legend>
        {values.hasPlace ? "Layout" : "Preferred layout (optional)"}
      </legend>
      <label>
        Bedrooms{values.hasPlace && " *"}
        <input
          name="bedrooms"
          required={values.hasPlace}
          type="number"
          min="0"
          step="1"
          value={values.bedrooms}
          onChange={handleChange}
          {...errorProps("bedrooms")}
        />
        {fieldError("bedrooms")}
      </label>
      <label>
        Bathrooms{values.hasPlace && " *"}
        <input
          name="bathrooms"
          required={values.hasPlace}
          type="number"
          min="0"
          step="0.5"
          value={values.bathrooms}
          onChange={handleChange}
          {...errorProps("bathrooms")}
        />
        {fieldError("bathrooms")}
      </label>
    </fieldset>
  );

  return (
    <form className="roommate-form" onSubmit={handleSubmit} noValidate>
      {error && (
        <p className="error-message" role="alert" ref={errorRef}>
          {error}
        </p>
      )}

      <p className="hint roommate-form-wide roommate-form-required">
        Fields marked with * are required.
      </p>
      <label htmlFor="roommate-budget">
        Monthly budget ($) *
        <input
          id="roommate-budget"
          name="budget"
          type="number"
          min="1"
          max="10000"
          step="1"
          inputMode="numeric"
          required
          value={values.budget}
          onChange={handleChange}
          {...errorProps("budget")}
        />
        {fieldError("budget")}
        <span className="hint">
          The most you can pay for your share of the rent.
        </span>
      </label>

      <div>
        <label htmlFor="roommate-gender">
          Gender
          <select
            id="roommate-gender"
            name="gender"
            value={values.gender}
            onChange={handleChange}
          >
            <option value="">Prefer not to say</option>
            {Object.entries(GENDER_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {values.gender && (
          <label className="roommate-form-check roommate-form-share">
            <input
              name="genderPublic"
              type="checkbox"
              checked={values.genderPublic}
              onChange={handleChange}
            />
            Show my gender on my profile and in search
          </label>
        )}
      </div>

      <label htmlFor="roommate-move-in">
        Earliest move-in date *
        <input
          id="roommate-move-in"
          name="moveInDate"
          type="date"
          required
          value={values.moveInDate}
          onChange={handleChange}
          {...errorProps("moveInDate")}
        />
        {fieldError("moveInDate")}
      </label>

      <label htmlFor="roommate-move-in-end">
        Latest move-in date (optional)
        <input
          id="roommate-move-in-end"
          name="moveInEndDate"
          type="date"
          min={values.moveInDate || undefined}
          value={values.moveInEndDate}
          onChange={handleChange}
          {...errorProps("moveInEndDate")}
        />
        {fieldError("moveInEndDate")}
        <span className="hint">Leave blank if you have one move-in date.</span>
      </label>

      {!values.hasPlace && layoutFields}

      <fieldset className="roommate-form-wide" {...errorProps("neighborhoods")}>
        <legend>
          Preferred neighborhoods *
          <span className="hint">
            Select all that work for you. ({values.neighborhoods.length} chosen)
          </span>
        </legend>
        <div className="roommate-form-hoods">
          {NEIGHBORHOODS.map((n) => {
            const checked = values.neighborhoods.includes(n);
            return (
              <label key={n} className="roommate-form-check">
                <input
                  type="checkbox"
                  name="neighborhoods"
                  value={n}
                  checked={checked}
                  onChange={handleNeighborhood}
                />
                {n}
              </label>
            );
          })}
        </div>
        {fieldError("neighborhoods")}
      </fieldset>

      <label htmlFor="roommate-sleep">
        Sleep schedule *
        <select
          id="roommate-sleep"
          name="sleepSchedule"
          required
          value={values.sleepSchedule}
          onChange={handleChange}
          {...errorProps("sleepSchedule")}
        >
          <option value="">Choose one</option>
          <option value="early">Early bird (bed before 11 PM)</option>
          <option value="late">Night owl (bed after midnight)</option>
          <option value="flexible">Flexible</option>
        </select>
        {fieldError("sleepSchedule")}
      </label>

      <label htmlFor="roommate-pets">
        Pets *
        <select
          id="roommate-pets"
          name="pets"
          required
          value={values.pets}
          onChange={handleChange}
          {...errorProps("pets")}
        >
          <option value="">Choose one</option>
          <option value="has">I have a pet</option>
          <option value="ok">I am fine with pets</option>
          <option value="no">No pets please</option>
        </select>
        {fieldError("pets")}
      </label>

      <label className="roommate-form-check roommate-form-wide">
        <input
          name="smoking"
          type="checkbox"
          checked={values.smoking}
          onChange={handleChange}
        />
        I smoke
      </label>

      <label htmlFor="roommate-bio" className="roommate-form-wide">
        About me *
        <span className="hint">
          Your program, habits, and what you want in a roommate.
        </span>
        <textarea
          id="roommate-bio"
          name="bio"
          rows={6}
          maxLength={BIO_MAX}
          required
          value={values.bio}
          onChange={handleChange}
          {...errorProps("bio")}
        />
        {fieldError("bio")}
        <span className="hint roommate-form-count">
          {values.bio.length} / {BIO_MAX}
        </span>
      </label>

      <label className="roommate-form-check roommate-form-wide">
        <input
          type="checkbox"
          name="hasPlace"
          checked={values.hasPlace}
          onChange={handleChange}
        />
        I already have a place
      </label>

      {values.hasPlace && (
        <>
          {layoutFields}
          <label>
            Open spots *
            <input
              name="openSpots"
              type="number"
              min="1"
              step="1"
              required
              value={values.openSpots}
              onChange={handleChange}
              {...errorProps("openSpots")}
            />
            {fieldError("openSpots")}
          </label>
          <label>
            Listing or photo link (optional)
            <input
              name="listingUrl"
              type="url"
              placeholder="https://"
              value={values.listingUrl}
              onChange={handleChange}
              {...errorProps("listingUrl")}
            />
            {fieldError("listingUrl")}
          </label>
          <label className="roommate-form-wide">
            About the household (optional)
            <textarea
              name="householdAbout"
              placeholder="Two of us share a 3-bed, 2-bath apartment and are looking for one more roommate. The total rent is $3,600 per month. Split three ways, that’s $1,200 per person."
              rows={5}
              maxLength={BIO_MAX}
              value={values.householdAbout}
              onChange={handleChange}
            />
          </label>
        </>
      )}

      <div className="roommate-form-wide roommate-form-actions">
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </button>
        <Link to={cancelTo}>Cancel</Link>
      </div>
    </form>
  );
}

RoommateForm.propTypes = {
  initialValues: PropTypes.shape({
    budget: PropTypes.string,
    hasPlace: PropTypes.bool,
    openSpots: PropTypes.string,
    listingUrl: PropTypes.string,
    householdAbout: PropTypes.string,
    bedrooms: PropTypes.string,
    bathrooms: PropTypes.string,
    gender: PropTypes.string,
    genderPublic: PropTypes.bool,
    moveInDate: PropTypes.string,
    moveInEndDate: PropTypes.string,
    neighborhoods: PropTypes.arrayOf(PropTypes.string),
    sleepSchedule: PropTypes.string,
    pets: PropTypes.string,
    smoking: PropTypes.bool,
    bio: PropTypes.string,
  }),
  onSubmit: PropTypes.func.isRequired,
  submitLabel: PropTypes.string.isRequired,
  cancelTo: PropTypes.string.isRequired,
};

export default RoommateForm;
