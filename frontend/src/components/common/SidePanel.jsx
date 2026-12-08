// A panel that slides in from the right: full screen on phones, 480px wide on larger screens.
// Used by the trade form and the trade details view.
// Bootstrap's Offcanvas closes it with Esc and stops the page behind from scrolling.
import { Offcanvas } from "react-bootstrap";

export default function SidePanel({ title, onClose, children, footer }) {
  return (
    <Offcanvas show onHide={onClose} placement="end" className="side-panel" aria-labelledby="panel-title">
      <Offcanvas.Header closeButton>
        <Offcanvas.Title id="panel-title" as="h2" className="fs-6">{title}</Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body>{children}</Offcanvas.Body>
      {footer && <div className="side-panel-footer">{footer}</div>}
    </Offcanvas>
  );
}
