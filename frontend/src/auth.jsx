import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import api from "./api";
import socket from "./socket";
import { seen } from "./seen";
import Loading from "./components/Loading";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get("/me");
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await api.post("/users/logout");
    seen.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const userId = user?._id;
  useEffect(() => {
    if (!userId) return;
    socket.connect();
    return () => socket.disconnect();
  }, [userId]);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, refresh, logout }}>{children}</AuthContext.Provider>
  );
};

// Only paths inside this site: "//evil.com" would leave it.
export const safeNext = (search) => {
  const next = new URLSearchParams(search).get("next");
  return next && /^\/(?![/\\])/.test(next) ? next : "/squads";
};

export const RequireAuth = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <Outlet />;
};
