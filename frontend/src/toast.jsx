import { createContext, useCallback, useContext, useState } from "react";
import { Alert, Button, Snackbar } from "@mui/material";
import { Link } from "react-router-dom";

const ToastContext = createContext(() => {});

// const toast = useToast(); toast("Saved"); toast("Could not save", "error"); toast("Ana joined", "info", "/squads/1")
export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState({ open: false });

  const show = useCallback(
    (message, severity = "success", link) => setToast({ open: true, message, severity, link, key: Date.now() }),
    []
  );
  const close = (_, reason) => reason !== "clickaway" && setToast((t) => ({ ...t, open: false }));

  return (
    <ToastContext.Provider value={show}>
      {children}
      <Snackbar
        key={toast.key}
        open={toast.open}
        autoHideDuration={toast.link ? 8000 : 4000}
        onClose={close}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={close}
          action={
            toast.link && (
              <Button color="inherit" size="small" component={Link} to={toast.link} onClick={close}>
                Open
              </Button>
            )
          }
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
};
