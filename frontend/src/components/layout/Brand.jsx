import logoMark from "../../assets/logo-mark.svg";

/** The logo and the name. */
export default function Brand() {
  return (
    <span className="d-inline-flex align-items-center gap-2 fw-bold text-nowrap">
      <img src={logoMark} alt="" width="26" height="26" />
      <span className="brand-name">MIND METRICS</span>
    </span>
  );
}
