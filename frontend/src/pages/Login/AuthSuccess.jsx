import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { safeNext, useAuth } from "../../auth";
import Loading from "../../components/Loading";

const AuthSuccess = () => {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    // Runs once, so the saved address is not read again after it has been removed.
    if (started.current) return;
    started.current = true;
    refresh().then((user) => {
      const search = `?next=${encodeURIComponent(sessionStorage.getItem("next") || "")}`;
      sessionStorage.removeItem("next");
      navigate(user ? safeNext(search) : `/login${search}&error=server`, { replace: true });
    });
  }, [refresh, navigate]);

  return <Loading label="Signing you in" />;
};

export default AuthSuccess;
