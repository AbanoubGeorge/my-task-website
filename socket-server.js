import { createServer } from "http";
import next from "next";
import { Server } from "socket.io";
import { parse } from "url";
import jwt from "jsonwebtoken";
const { verify } = jwt;
import { config } from "dotenv";
config({ path: ".env.local" });

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(server, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
    },
  });

  // Verify JWT on handshake; derive userId server-side
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("unauthorized"));
    try {
      const payload = verify(token, process.env.SOCKET_JWT_SECRET);
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;
    console.log("✅ Client connected:", socket.id, "user:", userId);

    // Server joins the room — client cannot choose
    socket.join(`user:${userId}`);

    socket.on("task-created", (task) => {
      const safeTask = { ...task, userId };
      io.to(`user:${userId}`).emit("new-task", safeTask);
    });

    socket.on("task-updated", (task) => {
      const safeTask = { ...task, userId };
      io.to(`user:${userId}`).emit("task-updated", safeTask);
    });

    socket.on("task-deleted", (data) => {
      // handle both { taskId } and bare taskId shapes from older clients
      const taskId = typeof data === "string" ? data : data?.taskId;
      io.to(`user:${userId}`).emit("task-deleted", taskId);
    });

    socket.on("disconnect", () => {
      console.log("❌ Client disconnected:", socket.id);
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`🚀 Server ready on http://localhost:${PORT}`);
    console.log(`🔌 Socket.IO server running on port ${PORT}`);
  });
});