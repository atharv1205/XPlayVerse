import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, RequireAuth } from "./auth";
import { ToastProvider } from "./toast";
import Loading from "./components/Loading";
import Shell from "./components/Shell";
import Home from "./pages/Home/Home";

// The pages in the menu. Their code is fetched soon after the first page shows, so a click does not wait for it.
const menu = {
  Squads: () => import("./pages/Squads/Squads"),
  SquadPage: () => import("./pages/Squads/SquadPage"),
  Feeds: () => import("./pages/Feed/Feeds"),
  Rooms: () => import("./pages/Rooms/Rooms"),
  Chat: () => import("./pages/Chat/Chat"),
  Games: () => import("./pages/Games/Games"),
  Profile: () => import("./pages/Profile/Profile"),
};

const Signup = lazy(() => import("./pages/Signup/Signup"));
const Login = lazy(() => import("./pages/Login/Login"));
const AuthSuccess = lazy(() => import("./pages/Login/AuthSuccess"));
const Squads = lazy(menu.Squads);
const SquadPage = lazy(menu.SquadPage);
const Feeds = lazy(menu.Feeds);
const Rooms = lazy(menu.Rooms);
const Chat = lazy(menu.Chat);
const Games = lazy(menu.Games);
const GameSuggestor = lazy(() => import("./pages/GameSuggestor/GameSuggestor"));
const Profile = lazy(menu.Profile);
const Player = lazy(() => import("./pages/Profile/Player"));
const VerifyPayment = lazy(() => import("./pages/VerifyPayment/VerifyPayment"));
const Privacy = lazy(() => import("./pages/Privacy/Privacy"));
const NotFound = lazy(() => import("./pages/NotFound/NotFound"));

const App = () => {
  useEffect(() => {
    const timer = setTimeout(() => Object.values(menu).forEach((fetchPage) => fetchPage().catch(() => {})), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/login" element={<Login />} />
              <Route path="/auth/success" element={<AuthSuccess />} />

              <Route element={<Shell />}>
                {/* Open to everyone, so a squad link works for friends without an account */}
                <Route path="/squads/:id" element={<SquadPage />} />
                <Route path="/games" element={<Games />} />

                <Route element={<RequireAuth />}>
                  <Route path="/squads" element={<Squads />} />
                  <Route path="/feeds" element={<Feeds />} />
                  <Route path="/rooms" element={<Rooms />} />
                  <Route path="/chat" element={<Chat />} />
                  <Route path="/chat/:userId" element={<Chat />} />
                  <Route path="/suggest" element={<GameSuggestor />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/players/:id" element={<Player />} />
                  <Route path="/verify" element={<VerifyPayment />} />
                </Route>
              </Route>

              {/* Old addresses */}
              <Route path="/squad" element={<Navigate to="/rooms" replace />} />
              <Route path="/leaderboard" element={<Navigate to="/games" replace />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
