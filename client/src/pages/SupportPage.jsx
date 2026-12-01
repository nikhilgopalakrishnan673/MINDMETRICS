import { zodResolver } from "@hookform/resolvers/zod";
import { supportSchema } from "@mm/shared/schemas/support.js";
import { SUPPORT_TOPICS } from "@mm/shared/utils/validation.js";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { sendSupportMessage } from "../api/endpoints.js";
import Field from "../components/common/Field.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { SUPPORT_EMAIL } from "../config.js";
import { useProfile } from "../context/ProfileContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

// One description per topic in SUPPORT_TOPICS.
const TOPIC_HINTS = ["Login, profile, plan", "Missing or wrong entries", "Stats look off", "Ideas, feedback"];

const FAQ = [
  ["How is profit factor calculated?", "Total won divided by total lost, using closed trades only. Running trades are left out."],
  ["Why isn’t a trade on my calendar?", "Only closed trades show. A trade marked RUNNING appears under Open positions until you close it."],
  ["Where are my trades saved?", "In your account on our server, so they’re there wherever you log in. Deleting a trade removes it from your account."],
];

function FaqItem({ question, answer }) {
  return (
    <details className="group border-t border-line py-3 first-of-type:border-t-0 first-of-type:pt-0">
      <summary className="flex min-h-8 cursor-pointer items-center justify-between gap-2.5 font-medium">
        {question}<span className="text-faint group-open:hidden">+</span><span className="hidden text-faint group-open:inline">–</span>
      </summary>
      <p className="mt-2 text-muted">{answer}</p>
    </details>
  );
}

const emptyMessage = (profile) => ({ topic: SUPPORT_TOPICS[0], name: profile?.name ?? "", email: profile?.email ?? "", subject: "", message: "" });

export default function SupportPage() {
  const { profile } = useProfile();
  const { showToast } = useToast();
  const [screenshot, setScreenshot] = useState(null); // only its file name is sent
  const fileInput = useRef(null);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(supportSchema), defaultValues: emptyMessage(profile) });
  const topic = useWatch({ control, name: "topic" });

  const submit = handleSubmit(async (values) => {
    try {
      await sendSupportMessage({ ...values, screenshotName: screenshot?.name.slice(-255) ?? null });
      showToast("Message received. Thanks for telling us.");
      reset(emptyMessage(profile));
      setScreenshot(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (error) {
      showToast(error.message, "error");
    }
  });

  const copyEmail = () => {
    navigator.clipboard?.writeText(SUPPORT_EMAIL)
      .then(() => showToast("Email copied"))
      .catch(() => showToast("Couldn’t copy. Select the address and copy it yourself.", "error"));
  };

  return (
    <>
      <PageHeader title="Support" subtitle="Tell us what’s wrong and we’ll get back to you by email." />
      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card">
          <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
            <Field label="What is it about?">
              <div className="grid gap-2 sm:grid-cols-2" role="group">
                {SUPPORT_TOPICS.map((option, i) => (
                  <button key={option} type="button" aria-pressed={topic === option} onClick={() => setValue("topic", option)}
                    className="cursor-pointer rounded-[10px] border border-line bg-bg p-3 text-left aria-pressed:border-accent aria-pressed:bg-accent/10">
                    <b className="block text-[0.8125rem]">{option}</b><span className="text-xs text-muted">{TOPIC_HINTS[i]}</span>
                  </button>
                ))}
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-3.5">
              <Field label="Name" htmlFor="s-name" error={errors.name?.message}>
                <input className={`input ${errors.name ? "border-loss" : ""}`} id="s-name" autoComplete="name" placeholder="Your name" {...register("name")} />
              </Field>
              <Field label="Email" htmlFor="s-email" error={errors.email?.message}>
                <input className={`input ${errors.email ? "border-loss" : ""}`} id="s-email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
              </Field>
            </div>
            <Field label="Subject" htmlFor="s-subj" error={errors.subject?.message}>
              <input className={`input ${errors.subject ? "border-loss" : ""}`} id="s-subj" placeholder="e.g. Calendar shows the wrong day" {...register("subject")} />
            </Field>
            <Field label="Message" htmlFor="s-msg" error={errors.message?.message}>
              <textarea className={`input min-h-[110px] resize-y ${errors.message ? "border-loss" : ""}`} id="s-msg" placeholder="What happened, and what did you expect?" {...register("message")} />
            </Field>
            <Field label="Screenshot (optional)">
              <label className="cursor-pointer rounded-[10px] border border-dashed border-line p-4 text-center text-[0.8125rem]" htmlFor="s-file">
                {screenshot ? <>Attached: <b>{screenshot.name}</b> · <u>change</u></> : <>Drop an image or <u>browse</u></>}
              </label>
              <input ref={fileInput} id="s-file" type="file" accept="image/*" hidden onChange={(e) => setScreenshot(e.target.files[0] ?? null)} />
            </Field>
            <div className="flex justify-end">
              <button className="btn btn-primary w-full disabled:opacity-60 sm:w-auto" type="submit" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send message"}</button>
            </div>
          </form>
        </section>
        <div className="flex min-w-0 flex-col gap-4 sm:gap-5">
          <section className="card">
            <div className="font-medium">Email us</div>
            <p className="sub">We usually reply within 24 hours, Monday to Friday.</p>
            <div className="mt-2.5 flex items-center justify-between gap-2.5 rounded-[9px] border border-line bg-bg py-2 pr-2 pl-3">
              <code className="min-w-0 truncate font-sans select-all">{SUPPORT_EMAIL}</code>
              <button className="btn shrink-0" type="button" onClick={copyEmail}>Copy</button>
            </div>
          </section>
          <section className="card">
            <h2 className="mb-3 text-base">Quick answers</h2>
            {FAQ.map(([q, a]) => <FaqItem key={q} question={q} answer={a} />)}
          </section>
        </div>
      </div>
    </>
  );
}
