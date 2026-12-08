// Contact form, email address and common questions.
import { useRef, useState } from "react";
import { Accordion, Button, Card, Col, Form, Row } from "react-bootstrap";
import { sendSupportMessage } from "../api/endpoints.js";
import Field from "../components/common/Field.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import { SUPPORT_EMAIL } from "../config.js";
import { useProfile } from "../context/ProfileContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { SUPPORT_TOPICS } from "../rules/utils/validation.js";
import { validateSupport } from "../utils/validateForms.js";

// One description for each topic in SUPPORT_TOPICS, in the same order.
const TOPIC_HINTS = ["Login, profile, plan", "Missing or wrong entries", "Stats look off", "Ideas, feedback"];

const QUESTIONS = [
  {
    question: "How is profit factor calculated?",
    answer: "Total won divided by total lost, using closed trades only. Running trades are left out.",
  },
  {
    question: "Why isn’t a trade on my calendar?",
    answer: "Only closed trades show. A trade marked RUNNING appears under Open positions until you close it.",
  },
  {
    question: "Where are my trades saved?",
    answer: "In your account on our server, so they’re there wherever you log in. Deleting a trade removes it from your account.",
  },
];

/** An empty form, with the name and email filled in when logged in. */
function emptyMessage(profile) {
  return {
    topic: SUPPORT_TOPICS[0],
    name: profile?.name ?? "",
    email: profile?.email ?? "",
    subject: "",
    message: "",
  };
}

export default function SupportPage() {
  const { profile } = useProfile();
  const { showToast } = useToast();
  const [values, setValues] = useState(() => emptyMessage(profile));
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [screenshot, setScreenshot] = useState(null); // only its file name is sent
  const fileInput = useRef(null);

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function submit(event) {
    event.preventDefault();

    const problems = validateSupport(values);
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      return;
    }

    setSending(true);
    try {
      await sendSupportMessage({ ...values, screenshotName: screenshot?.name.slice(-255) ?? null });
      showToast("Message received. Thanks for telling us.");
      setValues(emptyMessage(profile));
      setScreenshot(null);
      if (fileInput.current) fileInput.current.value = "";
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setSending(false);
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      showToast("Email copied");
    } catch {
      showToast("Couldn’t copy. Select the address and copy it yourself.", "error");
    }
  }

  /** A labelled text box connected to `values`. */
  function textField(name, label, extraProps) {
    return (
      <Field label={label} htmlFor={`support-${name}`} error={errors[name]}>
        <Form.Control
          id={`support-${name}`}
          isInvalid={Boolean(errors[name])}
          value={values[name]}
          onChange={(event) => change(name, event.target.value)}
          {...extraProps}
        />
      </Field>
    );
  }

  return (
    <>
      <PageHeader title="Support" subtitle="Tell us what’s wrong and we’ll get back to you by email." />

      <Row className="g-3">
        <Col lg={7}>
          <Card as="section">
            <Card.Body>
              <Form noValidate onSubmit={submit} className="d-flex flex-column gap-3">
                <Field label="What is it about?">
                  <Row className="g-2" role="group">
                    {SUPPORT_TOPICS.map((topic, index) => (
                      <Col sm={6} key={topic}>
                        <button type="button" className="topic-button" aria-pressed={values.topic === topic} onClick={() => change("topic", topic)}>
                          <b className="d-block small">{topic}</b>
                          <span className="small text-muted">{TOPIC_HINTS[index]}</span>
                        </button>
                      </Col>
                    ))}
                  </Row>
                </Field>

                <Row className="g-3">
                  <Col sm={6}>{textField("name", "Name", { autoComplete: "name", placeholder: "Your name" })}</Col>
                  <Col sm={6}>{textField("email", "Email", { type: "email", autoComplete: "email", placeholder: "you@example.com" })}</Col>
                </Row>
                {textField("subject", "Subject", { placeholder: "e.g. Calendar shows the wrong day" })}
                {textField("message", "Message", { as: "textarea", rows: 4, placeholder: "What happened, and what did you expect?" })}

                <Field label="Screenshot (optional)">
                  <label className="drop-zone" htmlFor="support-file">
                    {screenshot ? <>Attached: <b>{screenshot.name}</b> · <u>change</u></> : <>Choose an image or <u>browse</u></>}
                  </label>
                  <input ref={fileInput} id="support-file" type="file" accept="image/*" hidden onChange={(event) => setScreenshot(event.target.files[0] ?? null)} />
                </Field>

                <div className="d-flex justify-content-end">
                  <Button type="submit" disabled={sending}>{sending ? "Sending…" : "Send message"}</Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5} className="d-flex flex-column gap-3">
          <Card as="section">
            <Card.Body>
              <div className="fw-medium">Email us</div>
              <p className="text-muted mt-1 mb-2">We usually reply within 24 hours, Monday to Friday.</p>
              <div className="d-flex justify-content-between align-items-center gap-2 border rounded p-2">
                <span className="text-truncate user-select-all">{SUPPORT_EMAIL}</span>
                <Button variant="light" onClick={copyEmail}>Copy</Button>
              </div>
            </Card.Body>
          </Card>
          <Card as="section">
            <Card.Body>
              <h2 className="fs-6 mb-2">Quick answers</h2>
              <Accordion flush>
                {QUESTIONS.map((item) => (
                  <Accordion.Item key={item.question} eventKey={item.question}>
                    <Accordion.Header>{item.question}</Accordion.Header>
                    <Accordion.Body className="text-muted">{item.answer}</Accordion.Body>
                  </Accordion.Item>
                ))}
              </Accordion>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );
}
