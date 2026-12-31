import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sign } from "jsonwebtoken";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const token = sign({ userId: session.user.id }, process.env.SOCKET_JWT_SECRET!, {
    expiresIn: "1h",
  });

  return Response.json({ token });
}