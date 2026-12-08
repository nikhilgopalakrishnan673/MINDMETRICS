// Log in, create an account, or (when signed in) edit your profile and log out.
// The header is hidden here; when signed in, ✕ or Esc goes back to Home.
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import Field from "../components/common/Field.jsx";
import Brand from "../components/layout/Brand.jsx";
import { useProfile } from "../context/ProfileContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { loginSchema, profileSchema, registerSchema } from "../forms/schemas.js";
import { useEscapeKey } from "../hooks/useEscapeKey.js";

const FIELDS = {
  name: { label: "Name", type: "text", placeholder: "Your name", autoComplete: "name" },
  email: { label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
  password: { label: "Password", type: "password", placeholder: "Your password", autoComplete: "current-password" },
  currentPassword: { label: "Current password", type: "password", placeholder: "Needed to change your email", autoComplete: "current-password" },
};

const SCHEMAS = { login: loginSchema, register: registerSchema, profile: profileSchema };

function AccountForm({ view, onDone }) {
  const { profile, logIn, register: createAccount, logOut, saveProfile } = useProfile();
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(SCHEMAS[view]),
    defaultValues: { name: profile?.name ?? "", email: profile?.email ?? "", password: "", currentPassword: "" },
  });
  const email = useWatch({ control, name: "email" });
  const emailChanged = view === "profile" && email.trim().toLowerCase() !== profile?.email;

  const fields = {
    login: ["email", "password"],
    register: ["name", "email", "password"],
    profile: emailChanged ? ["name", "email", "currentPassword"] : ["name", "email"],
  }[view];

  const showError = (error) => {
    const known = Object.entries(error.fields ?? {}).filter(([field]) => fields.includes(field));
    known.forEach(([field, message], i) => setError(field, { message }, { shouldFocus: i === 0 }));
    if (!known.length) showToast(error.message, "error");
  };

  const submit = handleSubmit(async (values) => {
    try {
      await { login: logIn, register: createAccount, profile: saveProfile }[view](values);
      onDone();
    } catch (error) {
      showError(error);
    }
  });

  const handleLogOut = async () => {
    try {
      await logOut();
      showToast("Logged out. Your trades are saved in your account.");
    } catch (error) {
      showToast(error.message, "error");
    }
  };

  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
      {fields.map((name) => {
        const { label, ...input } = FIELDS[name];
        if (name === "password" && view === "register") Object.assign(input, { autoComplete: "new-password", placeholder: "At least 8 characters" });
        return (
          <Field key={name} label={label} htmlFor={`l-${name}`} error={errors[name]?.message}>
            <input className={`input ${errors[name] ? "border-loss" : ""}`} id={`l-${name}`} {...input} {...register(name)} />
          </Field>
        );
      })}
      <button className="btn btn-primary min-h-11 disabled:opacity-60" type="submit" disabled={isSubmitting}>
        {view === "profile" ? "Save" : "Continue"}
      </button>
      {view === "profile" && <button className="btn min-h-11" type="button" onClick={handleLogOut}>Log out</button>}
    </form>
  );
}

export default function LoginPage({ mode = "login" }) {
  const { profile } = useProfile();
  const navigate = useNavigate();
  const location = useLocation();
  const view = profile ? "profile" : mode;

  useEscapeKey(() => navigate("/"), !!profile);

  // Return to the page that asked for a login, otherwise Home.
  const done = () => navigate(location.state?.from ?? "/", { replace: true });

  const heading = { login: "Log in", register: "Create account", profile: "Your profile" }[view];
  const subtitle = {
    login: "Pick up where you left off.",
    register: "Start your trading journal.",
    profile: `Logged in as ${profile?.name}.`,
  }[view];

  return (
    <div className="grid min-h-[calc(100dvh-7rem)] place-items-center py-4">
      <section className="card relative flex w-full max-w-[400px] flex-col gap-[22px] p-6 sm:p-8">
        {profile && (
          <Link className="absolute top-2 right-2 grid size-10 place-items-center rounded-lg border border-transparent text-base text-muted no-underline hover:border-line hover:bg-surface-2 hover:text-fg sm:top-3 sm:right-3 sm:size-8" to="/" aria-label="Close and go back to Home" title="Close">✕</Link>
        )}
        <div className="flex justify-center text-lg"><Brand /></div>
        <div className="text-center">
          <h1 className="text-2xl">{heading}</h1>
          <p className="sub">{subtitle}</p>
        </div>
        <AccountForm key={view} view={view} onDone={done} />
        {!profile && (
          <div className="text-center text-[0.8125rem] text-muted">
            {view === "login" ? "New here? " : "Already have an account? "}
            <Link className="inline-block py-1 font-semibold text-accent" to={view === "login" ? "/register" : "/login"} state={location.state}>
              {view === "login" ? "Create an account" : "Log in"}
            </Link>
          </div>
        )}
        <div className="text-center text-xs text-faint">
          Your journal is saved to your account. <Link className="inline-block py-2 text-muted" to="/support">Contact support</Link>
        </div>
      </section>
    </div>
  );
}
