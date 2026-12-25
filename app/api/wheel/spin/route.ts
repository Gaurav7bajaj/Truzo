import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { spinWheel } from "@/lib/wheel";

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Spin from Truzo." }, { status: 403 });
  }
  const userId = await buyerIdFromSession();
  if (!userId) return Response.json({ error: "Sign in as a buyer to spin." }, { status: 401 });

  let result: Awaited<ReturnType<typeof spinWheel>> = null;
  for (let attempt = 0; ; attempt++) {
    try {
      result = await spinWheel(userId);
      break;
    } catch (error) {
      // A simultaneous draw may have committed first. Recheck the day and stock.
      const conflict =
        error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034", "P1008"].includes(error.code);
      if (!conflict || attempt >= 3) throw error;
    }
  }
  if (!result) {
    return Response.json({ error: "All of today’s prizes are taken. Try again tomorrow." }, { status: 409 });
  }
  if (!result.alreadySpun) revalidatePath("/account");
  return Response.json(result);
}
