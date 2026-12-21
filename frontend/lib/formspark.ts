import { stripExamplePrefix } from "../../shared/form-example";

export type FormsparkFieldType =
  "text" | "email" | "phone" | "textarea" | "select" | "radio" | "checkboxes";

export type FormsparkField = {
  key: string;
  label: string;
  type: FormsparkFieldType;
  required: boolean;
  options: string[];
  tooltip: string;
  example: string;
};

export type FormsparkAnswers = Record<string, string | string[]>;

export type FormsparkResult =
  | { status: "sent" }
  // A filled honeypot. The visitor sees the success state; nothing is sent.
  | { status: "blocked" }
  | { status: "failed" };

const fieldTypes = new Set<string>([
  "text",
  "email",
  "phone",
  "textarea",
  "select",
  "radio",
  "checkboxes",
]);

type RawField = {
  _key?: string | null;
  label?: string | null;
  type?: string | null;
  required?: boolean | null;
  options?: Array<string | null> | null;
  tooltip?: string | null;
  example?: string | null;
};

/** Stored fields as the form uses them. Fields without a label are left out. */
export function readFormsparkFields(
  fields: readonly RawField[] | null | undefined,
  clean: (value: string) => string = (value) => value,
): FormsparkField[] {
  return (fields ?? []).flatMap((field, index) => {
    const label = clean(field.label ?? "").trim();
    if (!label) return [];
    const type = clean(field.type ?? "");
    return [
      {
        key: clean(field._key ?? "") || `field-${index}`,
        label,
        type: (fieldTypes.has(type) ? type : "text") as FormsparkFieldType,
        required: Boolean(field.required),
        options: (field.options ?? [])
          .map((option) => clean(option ?? "").trim())
          .filter(Boolean),
        tooltip: clean(field.tooltip ?? "").trim(),
        // The Website adds "e.g."; drop one an editor typed.
        example: stripExamplePrefix(clean(field.example ?? "")),
      },
    ];
  });
}

/**
 * The body Formspark receives. Each answer goes under its field label, which
 * is the name the camp reads in the notification email. Empty answers are left
 * out, and checkbox answers become one line.
 */
export function buildFormsparkPayload(
  fields: readonly FormsparkField[],
  answers: FormsparkAnswers,
) {
  // No prototype, so a label such as "__proto__" is an ordinary key.
  const payload: Record<string, string> = Object.create(null);
  for (const field of fields) {
    const answer = answers[field.key];
    const value = (Array.isArray(answer) ? answer.join(", ") : (answer ?? ""))
      .trim();
    if (value) payload[field.label] = value;
  }
  return payload;
}

export async function submitFormsparkForm({
  answers,
  fetcher = fetch,
  fields,
  formId,
  honeypot,
}: {
  answers: FormsparkAnswers;
  fetcher?: typeof fetch;
  fields: readonly FormsparkField[];
  formId: string;
  honeypot: string;
}): Promise<FormsparkResult> {
  if (honeypot.trim()) return { status: "blocked" };

  try {
    const response = await fetcher(
      `https://submit-form.com/${encodeURIComponent(formId)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(buildFormsparkPayload(fields, answers)),
      },
    );
    // Formspark answers an accepted submission with 200.
    return { status: response.status === 200 ? "sent" : "failed" };
  } catch {
    return { status: "failed" };
  }
}
