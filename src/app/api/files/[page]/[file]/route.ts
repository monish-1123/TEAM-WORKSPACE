import { NextResponse, type NextRequest } from "next/server";
import { fileType, UUID } from "@/lib/page-doc";
import { createClient } from "@/lib/supabase/server";

// Sends the reader to a link that works for a minute. Supabase decides, as the signed-in person, whether they may open the page.
export async function GET(request: NextRequest, { params }: { params: Promise<{ page: string; file: string }> }) {
  const { page, file } = await params;
  const name = request.nextUrl.searchParams.get("name") ?? "";
  if (UUID.test(page) && UUID.test(file) && fileType(name)) {
    const supabase = await createClient();
    const { data } = await supabase.storage.from("page-files").createSignedUrl(`${page}/${file}`, 60);
    // the name is added here because the `download` option of createSignedUrl encodes it twice
    if (data) return NextResponse.redirect(`${data.signedUrl}&download=${encodeURIComponent(name)}`);
  }
  return new Response("This file could not be opened. It may be gone, or you may not have access to its page.", { status: 404 });
}
