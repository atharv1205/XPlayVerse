import { io } from "socket.io-client";
import { BACKEND_URL } from "./api";

// One connection for the whole app. AuthProvider opens it after login and closes it on logout.
const socket = io(BACKEND_URL, { withCredentials: true, autoConnect: false });

export default socket;
