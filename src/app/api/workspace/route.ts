import { connection } from "next/server";
import { getWorkspaceData } from "@/lib/repositories/academic-repository";

export async function GET() {
  await connection();
  try {
    const data = await getWorkspaceData();
    return Response.json(data);
  } catch (error) {
    console.error("Erro em GET /api/workspace:", error);
    return Response.json(
      { error: "Erro ao carregar dados do Semestra." },
      { status: 500 }
    );
  }
}
