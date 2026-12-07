import { NextResponse } from "next/server";
import { getJson } from "@/lib/eleven";
import { clean, handler, pickParams, readJson } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: Request) => {
  const params = pickParams(req, ["cursor", "page_size", "sort", "sort_direction"]);
  if (!params.page_size) params.page_size = 50;
  const data = await getJson("/v1/pronunciation-dictionaries", { query: params });
  return NextResponse.json(data ?? { pronunciation_dictionaries: [] });
});

/** Creates a dictionary from inline rules (alias or CMU/IPA phoneme). */
export const POST = handler(async (req: Request) => {
  const body = await readJson<{
    name: string;
    description?: string;
    rules: Record<string, unknown>[];
    workspace_access?: string;
  }>(req);
  const data = await getJson("/v1/pronunciation-dictionaries/add-from-rules", {
    method: "POST",
    json: clean({
      name: body.name,
      description: body.description,
      rules: body.rules ?? [],
      workspace_access: body.workspace_access,
    }),
  });
  return NextResponse.json(data ?? {});
});
