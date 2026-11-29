import { Text } from "@/lib/i18n/workspace-text";
import { createClient } from "@/lib/supabase/server";
import { applicationDocumentCategories } from "@/lib/validation/application-review";
import { isPassportCategory, passportRequirements } from "@/lib/validation/passport-assistance";
import { FileLinks } from "./file-links";

export async function UserFiles({ user }: { user: string }) {
  const db = await createClient();
  const { data, error } = await db
    .from("case_files")
    .select("id,kind,category,original_name,mime,application_id,created_at")
    .eq("user_id", user)
    .order("created_at", { ascending: false })
    .order("id");
  if (error) throw Error("Applicant files unavailable");
  const files = data;
  if (!files?.length) return null;
  return (
    <section className="workspace-panel">
      <h2>
        <Text>{"Applicant files"}</Text>
      </h2>
      <ul className="case-file-list">
        {files.map((file) => (
          <li key={file.id}>
            <span className="status-pill">
              <Text>
                {file.kind === "receipt"
                  ? file.application_id
                    ? "Package receipt"
                    : "Consultation receipt"
                  : isPassportCategory(file.category)
                    ? passportRequirements[file.category].label
                    : applicationDocumentCategories[
                        file.category as keyof typeof applicationDocumentCategories
                      ] || "Document"}
              </Text>
            </span>
            <FileLinks
              id={file.id}
              name={
                file.original_name ||
                `${file.mime === "application/pdf" ? "PDF" : "Image"} ${file.id.slice(0, 8)}`
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
