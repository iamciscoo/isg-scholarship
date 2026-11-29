import { ActionForm } from "@/components/forms/action-form";
import { createClient } from "@/lib/supabase/server";
import { Text } from "@/lib/i18n/workspace-text";
import { passportRequirements, passportUploadsOpen } from "@/lib/validation/passport-assistance";
import { FileLinks } from "./file-links";
import { FileUpload } from "./file-upload";
import { reviewPassportAssistance, startPassportAssistance, submitPassportAssistance } from "./passport-actions";

const statusLabels: Record<string, string> = {
  collecting: "Collecting documents",
  submitted: "Submitted for review",
  needs_update: "Action needed",
  approved: "Documents reviewed and payment verified",
};

export async function PassportAssistance({
  user,
  admin = false,
  staff = false,
}: {
  user: string;
  admin?: boolean;
  staff?: boolean;
}) {
  const db = await createClient();
  const request = await db.from("passport_assistance_requests")
    .select("status,fee_tzs,review_note").eq("user_id", user).maybeSingle();
  if (request.error) throw new Error("Passport assistance unavailable");
  if (!request.data) return staff ? <PassportInvitation user={user} staff /> : <PassportInvitation />;
  const { status, fee_tzs, review_note } = request.data;
  // Staff can do the whole request for the applicant; admins additionally review it.
  const editable = staff || !admin ? passportUploadsOpen(status) : false;
  const categories = Object.entries(passportRequirements);
  const [files, instructions] = await Promise.all([
    db.from("case_files").select("id,category,original_name").eq("user_id", user).eq("kind", "support")
      .in("category", categories.map(([key]) => key)),
    editable ? db.rpc("passport_payment_instructions") : { data: "", error: null },
  ]);
  if (files.error || instructions.error) throw new Error("Passport assistance details unavailable");
  const checklist = new Map((files.data || []).map((file) => [file.category, file]));
  return (
    <section className="workspace-panel passport-assistance" id="passport-assistance">
      <h2><Text>Passport assistance</Text></h2>
      <span className="status-pill"><Text>{statusLabels[status]}</Text></span>
      <p><Text values={{ amount: fee_tzs.toLocaleString("en") }}>{"ISG passport assistance fee · TZS {amount}"}</Text></p>
      {review_note && <p className="notice preserve-lines">{review_note}</p>}
      {editable && (
        <p className="preserve-lines">
          {instructions.data || <Text>Contact ISG for the passport assistance payment instructions before paying.</Text>}
        </p>
      )}
      {!admin && status === "approved" && (
        <p><Text>ISG will contact you about the passport application and any steps you need to complete.</Text></p>
      )}
      <ul className="case-file-list">
        {categories.map(([category, { label, detail }]) => {
          const file = checklist.get(category);
          return (
            <li key={category}>
              <h3><Text>{label}</Text></h3>
              {editable && <p><Text>{detail}</Text></p>}
              {file && <FileLinks id={file.id} name={file.original_name || label} />}
              {!file && !editable && <p><Text>Awaiting upload</Text></p>}
              {editable && (
                <FileUpload
                  key={file?.id || category}
                  kind="support"
                  category={category}
                  label={label}
                  applicant={staff ? user : undefined}
                  imageOnly={category === "passport_photo"}
                  replacement={Boolean(file)}
                />
              )}
            </li>
          );
        })}
      </ul>
      {editable &&
        (checklist.size === categories.length ? (
          <ActionForm action={submitPassportAssistance} label="Submit passport assistance" trackChanges={false}>
            {staff && <input type="hidden" name="user" value={user} />}
          </ActionForm>
        ) : (
          <p>
            <Text>Upload all four files before submitting.</Text>
          </p>
        ))}
      {admin && status === "submitted" && (
        <ActionForm action={reviewPassportAssistance} decisions={{
          name: "approve",
          primary: { label: "Approve documents and verify payment", value: "yes" },
          secondary: { label: "Request corrections", value: "no" },
        }}>
          <input type="hidden" name="user" value={user} />
          <label>
            <Text>Feedback to the applicant (optional)</Text>
            <textarea name="note" rows={3} maxLength={1000} />
          </label>
        </ActionForm>
      )}
    </section>
  );
}

function PassportInvitation({ user, staff = false }: { user?: string; staff?: boolean }) {
  return (
    <section className="workspace-panel passport-assistance" id="passport-assistance">
      <h2><Text>Passport assistance</Text></h2>
      {staff ? (
        <p>
          <Text>If this applicant does not have a Tanzanian passport, ISG can handle the application for them.</Text>
        </p>
      ) : (
        <p><Text>If you don’t have a Tanzanian passport, you can ask ISG to help with the application.</Text></p>
      )}
      <p><Text>ISG passport assistance fee · TZS 300,000, separate from the consultation fee.</Text></p>
      <ActionForm
        action={startPassportAssistance}
        label={staff ? "Start passport assistance" : "Request passport assistance"}
        trackChanges={false}
      >
        {staff && user && <input type="hidden" name="user" value={user} />}
        {!staff && (
          <label className="checkbox-field">
            <input type="checkbox" name="consent" required />
            <Text>I agree to share my passport application documents with ISG for this service.</Text>
          </label>
        )}
      </ActionForm>
    </section>
  );
}
