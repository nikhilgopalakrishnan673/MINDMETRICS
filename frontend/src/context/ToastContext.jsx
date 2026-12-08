// Short confirmation or error messages at the bottom of the screen.
// Show one with:  const { showToast } = useToast();  showToast("Saved");
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Toast, ToastContainer } from "react-bootstrap";

const ToastContext = createContext(null);

// How long each kind stays on screen, in milliseconds.
const VISIBLE_FOR = { success: 2200, error: 5000 };

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null); // { id, message, tone }

  const showToast = useCallback((message, tone = "success") => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* zIndex keeps the message above the side panel. */}
      <ToastContainer position="bottom-center" className="position-fixed p-3" style={{ zIndex: 1090 }}>
        {toast && (
          <Toast
            key={toast.id}
            autohide
            delay={VISIBLE_FOR[toast.tone]}
            onClose={() => setToast(null)}
            bg={toast.tone === "error" ? "danger" : "dark"}
            role={toast.tone === "error" ? "alert" : "status"}
          >
            <Toast.Body className="text-white text-center fw-semibold">{toast.message}</Toast.Body>
          </Toast>
        )}
      </ToastContainer>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>");
  return context;
}
