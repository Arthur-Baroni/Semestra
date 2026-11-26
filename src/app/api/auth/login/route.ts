import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getExpectedPasscode,
  timingSafeCompare,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { passcode?: string };
    const passcode = (body.passcode ?? "").trim();
    const expected = getExpectedPasscode();

    if (!passcode || !timingSafeCompare(passcode, expected)) {
      return NextResponse.json(
        { error: "Código de acesso inválido." },
        { status: 401 }
      );
    }

    const isHttps =
      request.url.startsWith("https://") ||
      request.headers.get("x-forwarded-proto") === "https";
    const token = await createSessionToken();
    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Não foi possível validar o acesso." },
      { status: 400 }
    );
  }
}
