// Building blocks used by both the Terms and the Privacy pages.
import { Card } from "react-bootstrap";
import { CONTACT_EMAIL, LEGAL_LAST_UPDATED } from "../../config.js";
import PageHeader from "../layout/PageHeader.jsx";

/** A detail you still have to fill in. Highlighted so it isn't mistaken for real text. */
export function Placeholder({ children }) {
  return <span className="placeholder-mark">[{children}]</span>;
}

/** The page frame: title, date, "draft" notice, then the sections. */
export default function LegalDocument({ title, children }) {
  return (
    <div className="legal-width">
      <PageHeader title={title} subtitle={`Last updated: ${LEGAL_LAST_UPDATED}`} />
      <Card as="article">
        <Card.Body className="p-md-4">
          <p className="alert alert-warning small mb-4">
            <b>Draft template.</b> Anything shown as a highlighted <Placeholder>placeholder</Placeholder> still needs your real
            details. Have a qualified legal professional review this page before you rely on it.
          </p>
          <div className="d-flex flex-column gap-4">{children}</div>
        </Card.Body>
      </Card>
    </div>
  );
}

/** One numbered section with a heading. */
export function Section({ number, title, children }) {
  return (
    <section className="d-flex flex-column gap-2">
      <h2 className="fs-5">
        {number}. {title}
      </h2>
      {children}
    </section>
  );
}

export function P({ children }) {
  return <p className="text-muted lh-lg mb-0">{children}</p>;
}

export function List({ children }) {
  return <ul className="text-muted lh-lg mb-0">{children}</ul>;
}

/** The contact line: a real email link when one is set in config.js, otherwise a placeholder. */
export function ContactDetails() {
  if (!CONTACT_EMAIL) {
    return (
      <P>
        Contact details: <Placeholder>contact email address and, if required, postal address</Placeholder>
      </P>
    );
  }
  return (
    <P>
      You can contact us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
    </P>
  );
}
