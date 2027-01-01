import { useCallback, useEffect, useState } from "react";
import socket from "./socket";

// Joins one conversation, keeps its messages, and joins again after the connection drops.
// Group chat: useChat({ room: "squad:123" }). Direct messages: useChat({ userId, roomId }).
const useChat = ({ room, userId, roomId }) => {
  const [messages, setMessages] = useState([]);
  const direct = Boolean(userId);
  const key = direct ? roomId : room;

  useEffect(() => {
    setMessages([]);
    if (!key) return;

    const join = () => (direct ? socket.emit("join_private_chat", { userId }) : socket.emit("join_room", room));
    const keyOf = (data) => (direct ? data.roomId : data.room);
    const onHistory = (data) => keyOf(data) === key && setMessages(data.messages);
    const onMessage = (msg) => keyOf(msg) === key && setMessages((prev) => [...prev, msg]);
    const [historyEvent, messageEvent] = direct
      ? ["previous_private_messages", "receive_private_message"]
      : ["previous_messages", "receive_message"];

    socket.on("connect", join);
    socket.on(historyEvent, onHistory);
    socket.on(messageEvent, onMessage);
    if (socket.connected) join();

    return () => {
      socket.off("connect", join);
      socket.off(historyEvent, onHistory);
      socket.off(messageEvent, onMessage);
      if (!direct) socket.emit("leave_room", room);
    };
  }, [key, direct, room, userId]);

  const send = useCallback(
    (content) =>
      direct ? socket.emit("send_private_message", { userId, content }) : socket.emit("send_message", { room, content }),
    [direct, room, userId]
  );

  return { messages, send };
};

export default useChat;
