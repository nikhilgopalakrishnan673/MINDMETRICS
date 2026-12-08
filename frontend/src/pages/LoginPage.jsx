// Log in, create an account, or (when logged in) edit your profile and log out.
// The header is hidden here; when logged in, ✕ or Esc goes back to Home.
import { useState } from "react";
import { Button, Card, Form } from "react-bootstrap";
import { Link, useLocation, useNavigate } from "react-router";
import Field from "../components/common/Field.jsx";
import Brand from "../components/layout/Brand.jsx";
import { useProfile } from "../context/ProfileContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useEscapeKey } from "../hooks/useEscapeKey.js";
import { validateAccount } from "../utils/validateForms.js";

const FIELDS = {
  name: { label: "Name", type: "text", placeholder: "Your name", autoComplete: "name" },
  email: { label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
  password: { label: "Password", type: "password", placeholder: "Your password", autoComplete: "current-password" },
  currentPassword: { label: "Current password", type: "password", placeholder: "Needed to change your email", autoComplete: "current-password" },
};

const HEADINGS = {
  login: "Log in",
  register: "Create account",
  profile: "Your profile",
};

/** @param {"login" | "register" | "profile"} view which form to show */
function AccountForm({ view, onDone }) {
  const { profile, logIn, register, logOut, saveProfile } = useProfile();
  const { showToast } = useToast();
  const [values, setValues] = useState({
    name: profile?.name ?? "",
    email: profile?.email ?? "",
    password: "",
    currentPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // The current password is only asked for when the email is being changed.
  const emailChanged = view === "profile" && values.email.trim().toLowerCase() !== profile?.email;

  let fields = ["email", "password"];
  if (view === "register") fields = ["name", "email", "password"];
  if (view === "profile") fields = ["name", "email"];
  if (emailChanged) fields = ["name", "email", "currentPassword"];

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  /** Shows server messages under their fields, or as a pop-up message. */
  function showServerError(error) {
    const forThisForm = Object.entries(error.fields ?? {}).filter(([field]) => fields.includes(field));
    if (forThisForm.length > 0) {
      setErrors(Object.fromEntries(forThisForm));
    } else {
      showToast(error.message, "error");
    }
  }

  async function submit(event) {
    event.preventDefault(); // stop the browser reloading the page

    const problems = validateAccount(view, values);
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      return;
    }

    // Send only the boxes this form shows.
    const details = Object.fromEntries(fields.map((field) => [field, values[field]]));
    const actions = { login: logIn, register, profile: saveProfile };

    setSubmitting(true);
    try {
      await actions[view](details);
      onDone();
    } catch (error) {
      showServerError(error);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogOut() {
    try {
      await logOut();
      showToast("Logged out. Your trades are saved in your account.");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  return (
    <Form noValidate onSubmit={submit} className="d-flex flex-column gap-3">
      {fields.map((name) => {
        const { label, ...inputProps } = FIELDS[name];
        if (name === "password" && view === "register") {
          inputProps.autoComplete = "new-password";
          inputProps.placeholder = "At least 8 characters";
        }
        return (
          <Field key={name} label={label} htmlFor={`account-${name}`} error={errors[name]}>
            <Form.Control
              id={`account-${name}`}
              {...inputProps}
              isInvalid={Boolean(errors[name])}
              value={values[name]}
              onChange={(event) => change(name, event.target.value)}
            />
          </Field>
        );
      })}
      <Button type="submit" disabled={submitting}>
        {view === "profile" ? "Save" : "Continue"}
      </Button>
      {view === "profile" && (
        <Button variant="light" onClick={handleLogOut}>Log out</Button>
      )}
    </Form>
  );
}

export default function LoginPage({ mode = "login" }) {
  const { profile } = useProfile();
  const navigate = useNavigate();
  const location = useLocation();
  const view = profile ? "profile" : mode;

  useEscapeKey(() => navigate("/"), Boolean(profile));

  // Go back to the page that asked for a login, otherwise Home.
  const done = () => navigate(location.state?.from ?? "/", { replace: true });

  let subtitle = "Pick up where you left off.";
  if (view === "register") subtitle = "Start your trading journal.";
  if (view === "profile") subtitle = `Logged in as ${profile.name}.`;

  return (
    <div className="login-screen d-flex justify-content-center align-items-center">
      <Card as="section" className="login-width position-relative">
        {profile && (
          <Link className="btn-close position-absolute top-0 end-0 m-3" to="/" aria-label="Close and go back to Home" title="Close" />
        )}
        <Card.Body className="d-flex flex-column gap-3 p-4">
          <div className="d-flex justify-content-center fs-5"><Brand /></div>
          <div className="text-center">
            <h1 className="fs-4">{HEADINGS[view]}</h1>
            <p className="text-muted mt-1">{subtitle}</p>
          </div>

          {/* key={view} gives each form its own fresh state */}
          <AccountForm key={view} view={view} onDone={done} />

          {!profile && (
            <div className="text-center small text-muted">
              {view === "login" ? "New here? " : "Already have an account? "}
              <Link className="fw-semibold text-decoration-none" to={view === "login" ? "/register" : "/login"} state={location.state}>
                {view === "login" ? "Create an account" : "Log in"}
              </Link>
            </div>
          )}
          <div className="text-center small text-faint">
            Your journal is saved to your account. <Link className="text-muted text-decoration-none" to="/support">Contact support</Link>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
