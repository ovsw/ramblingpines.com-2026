import type { HOME_PAGE_QUERY_RESULT, PAGE_QUERY_RESULT } from "@/sanity.types";
import { stegaClean } from "next-sanity";
import { readFormsparkFields } from "@/lib/formspark";
import FormsparkFormFields from "./formspark-form-fields";
import {
  resolveSectionTheme,
  sectionSceneClassName,
  type SectionSceneProps,
} from "./section-boundaries";

type PageBlock =
  | NonNullable<NonNullable<HOME_PAGE_QUERY_RESULT>["blocks"]>[number]
  | NonNullable<NonNullable<PAGE_QUERY_RESULT>["blocks"]>[number];

type FormsparkFormBlock = Extract<PageBlock, { _type: "formsparkForm" }>;

type FormsparkFormProps = FormsparkFormBlock & {
  dataAttribute?: (path: string) => string | undefined;
} & SectionSceneProps;

function readFields(fields: FormsparkFormBlock["fields"]) {
  return readFormsparkFields(fields, (value) => stegaClean(value));
}

// The Page Builder excludes sections without content from visible adjacency.
// Keep this rule aligned with the renderer's empty result below.
export function hasFormsparkFormContent(
  block: Pick<FormsparkFormBlock, "formId" | "fields">,
) {
  return Boolean(
    stegaClean(block.formId)?.trim() && readFields(block.fields).length,
  );
}

export default function FormsparkForm({
  _key,
  bottom = "outer",
  dataAttribute,
  description,
  fields,
  formId,
  submitLabel,
  successMessage,
  theme,
  title,
  top = "outer",
}: FormsparkFormProps) {
  if (!hasFormsparkFormContent({ formId, fields })) return null;

  const headingId = `formspark-form-${stegaClean(_key)}-title`;
  const hasIntro = Boolean(title || stegaClean(description)?.trim());

  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={`embed-section ${sectionSceneClassName(resolveSectionTheme(theme), top, bottom)}`}
      data-sanity={dataAttribute?.("theme")}
      id={`formspark-form-${stegaClean(_key)}`}
    >
      <div className="container">
        <div className="mx-auto max-w-3xl">
          {title ? (
            <h2
              className="text-3xl font-extrabold tracking-tight"
              data-sanity={dataAttribute?.("title")}
              id={headingId}
            >
              {title}
            </h2>
          ) : null}
          {stegaClean(description)?.trim() ? (
            <p
              className="mt-4 text-muted-foreground"
              data-sanity={dataAttribute?.("description")}
            >
              {description}
            </p>
          ) : null}
          <div
            className={hasIntro ? "mt-6" : undefined}
            data-sanity={dataAttribute?.("fields")}
          >
            <FormsparkFormFields
              fields={readFields(fields)}
              formId={stegaClean(formId)?.trim() ?? ""}
              submitLabel={stegaClean(submitLabel)?.trim() || "Submit"}
              successMessage={
                stegaClean(successMessage)?.trim() ||
                "Thank you. We received your form."
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}
