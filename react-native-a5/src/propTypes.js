// Shared PropTypes shapes. The project uses JavaScript, so PropTypes give runtime
// type checking in development and ESLint (react/prop-types) enforces that every
// component declares its props.
import PropTypes from 'prop-types';

export const medicineShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  strength: PropTypes.string.isRequired,
  instructions: PropTypes.string.isRequired,
  times: PropTypes.arrayOf(PropTypes.string).isRequired,
  supply: PropTypes.number.isRequired,
  archived: PropTypes.bool.isRequired,
});

export const navigationShape = PropTypes.shape({
  navigate: PropTypes.func,
  goBack: PropTypes.func,
  popTo: PropTypes.func,
  canGoBack: PropTypes.func,
});

export const routeShape = PropTypes.shape({ params: PropTypes.object });

export const doseStatus = PropTypes.oneOf(['Due', 'Taken', 'Skipped']);
