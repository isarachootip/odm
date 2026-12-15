import { NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { GET as branchGet, POST as branchPost } from "./[branch]/route";

const PREFERRED_BRANCH_CODES = ["HQ", "JHOUSE", "ODM", "VIDWA"];

async function resolveDefaultBranchCode(): Promise<string | null> {
  const envBranch = process.env.DEFAULT_BRANCH_CODE?.trim().toUpperCase();
  if (envBranch) {
    const found = await prisma.branch.findUnique({ where: { code: envBranch } });
    if (found) return found.code;
  }

  for (const code of PREFERRED_BRANCH_CODES) {
    const found = await prisma.branch.findUnique({ where: { code } });
    if (found) return found.code;
  }

  const firstBranch = await prisma.branch.findFirst({ orderBy: { createdAt: "asc" } });
  return firstBranch?.code ?? null;
}

export async function GET(req: Request): Promise<NextResponse> {
  const branchCode = await resolveDefaultBranchCode();
  if (!branchCode) {
    return NextResponse.json({ error: "No default branch configured" }, { status: 404 });
  }
  return branchGet(req, { params: Promise.resolve({ branch: branchCode }) });
}

export async function POST(req: Request): Promise<NextResponse> {
  const branchCode = await resolveDefaultBranchCode();
  if (!branchCode) {
    return NextResponse.json({ error: "No default branch configured" }, { status: 404 });
  }
  return branchPost(req, { params: Promise.resolve({ branch: branchCode }) });
}
