import { NextResponse } from "next/server";
import { ElevenError, getJson } from "@/lib/eleven";
import { appendField, handler, pickParams } from "@/lib/route-helpers";

export const dynamic = "force-dynamic";
export const maxDuration = 600;

/** Agent knowledge base documents. */
export const GET = handler(async (req: Request) => {
  const params = pickParams(req, ["cursor", "page_size", "search"]);
  if (!params.page_size) params.page_size = 30;
  const data = await getJson("/v1/convai/knowledge-base", { query: params });
  return NextResponse.json(data ?? { documents: [] });
});

/**
 * Adds a document from a URL, pasted text or a file upload.
 * multipart/form-data with one of: `url`, `text`, `file`.
 */
export const POST = handler(async (req: Request) => {
  const incoming = await req.formData();
  const url = incoming.get("url");
  const text = incoming.get("text");
  const file = incoming.get("file");
  const name = incoming.get("name");

  if (url) {
    const data = await getJson("/v1/convai/knowledge-base/url", {
      method: "POST",
      json: { url: String(url), name: name ? String(name) : undefined },
    });
    return NextResponse.json(data ?? {});
  }
  if (text) {
    const data = await getJson("/v1/convai/knowledge-base/text", {
      method: "POST",
      json: { text: String(text), name: name ? String(name) : undefined },
    });
    return NextResponse.json(data ?? {});
  }
  if (file instanceof Blob) {
    const form = new FormData();
    form.append("file", file, (file as File).name || "document.pdf");
    appendField(form, "name", name);
    const data = await getJson("/v1/convai/knowledge-base/file", { method: "POST", form });
    return NextResponse.json(data ?? {});
  }
  throw new ElevenError("Provide a `url`, `text` or `file`", 400);
});
