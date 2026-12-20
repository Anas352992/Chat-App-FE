import { io } from "socket.io-client";

let socket = null;

export const connectSocket = () => {
  if (socket) return socket;

  socket = io(process.env.NEXT_PUBLIC_SOCKET_URL, {
    auth: (cb) => cb({ token: localStorage.getItem("token") }),
  });

  socket.on("connect", () => console.log("SOCKET CONNECTED", socket.id));
  socket.on("connect_error", (err) =>
    console.log("SOCKET ERROR:", err.message),
  );
  socket.on("disconnect", (reason) =>
    console.log("SOCKET DISCONNECTED:", reason),
  );

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
