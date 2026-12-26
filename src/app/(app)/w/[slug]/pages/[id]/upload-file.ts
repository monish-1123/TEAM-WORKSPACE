import { fileType, MAX_FILE_BYTES, type PageFile } from "@/lib/page-doc";
import { createClient } from "@/lib/supabase/client";

/** Stores a file with the page and returns what its card shows. Throws an Error with a message for the person. */
export async function uploadFile(page: string, file: File): Promise<PageFile> {
  const { name, size } = file;
  const type = fileType(name);
  if (file.type.startsWith("image/")) throw new Error("Pictures can't be added to pages yet.");
  if (!type) throw new Error(`${name} can't be added. Use a Word, Excel, CSV or PDF file.`);
  if (!size) throw new Error(`${name} is empty.`);
  if (size > MAX_FILE_BYTES) throw new Error(`${name} is over ${MAX_FILE_BYTES / 1_000_000} MB.`);
  const id = crypto.randomUUID();
  // slice() sets the type: Supabase checks the one inside the file object, not an upload option
  const { error } = await createClient().storage.from("page-files").upload(`${page}/${id}`, file.slice(0, size, type));
  if (error) throw new Error(/row-level security/i.test(error.message) ? "You can't add this file: you may not edit the page, or your 100 MB for files are used up." : `Couldn't add ${name}. Check your connection and try again.`);
  return { page, id, name, size };
}

/** The files in a drop or a paste; none when it is text. Text copied from Word or Excel brings a picture of itself along. */
export function filesIn(data: DataTransfer) {
  return data.types.includes("text/html") && data.getData("text/plain").trim() ? [] : [...data.files];
}
