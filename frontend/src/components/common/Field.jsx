// A form field: label, the control itself, then an error message or a hint.
import { Form } from "react-bootstrap";

/**
 * @param {string} [htmlFor] id of the input. Leave out when the control is a group of buttons.
 */
export default function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div className="d-flex flex-column gap-2">
      {htmlFor ? (
        <Form.Label htmlFor={htmlFor} className="label mb-0">{label}</Form.Label>
      ) : (
        <span className="label">{label}</span>
      )}
      {children}
      {error && <span className="small text-danger" role="alert">{error}</span>}
      {!error && hint && <span className="hint">{hint}</span>}
    </div>
  );
}
