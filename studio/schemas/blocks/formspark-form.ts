import { ClipboardList } from "lucide-react";
import { defineArrayMember, defineField, defineType } from "sanity";
import { hasExamplePrefix } from "../../../shared/form-example.ts";
import sectionTheme from "./shared/section-theme";

export const formsparkFieldTypes = [
  { title: "Short text", value: "text" },
  { title: "Email", value: "email" },
  { title: "Phone", value: "phone" },
  { title: "Long text", value: "textarea" },
  { title: "Drop-down list (one answer)", value: "select" },
  { title: "Radio buttons (one answer)", value: "radio" },
  { title: "Checkboxes (many answers)", value: "checkboxes" },
] as const;

const choiceTypes = new Set(["select", "radio", "checkboxes"]);
const exampleTypes = new Set(["text", "email", "phone", "textarea"]);

function fieldType(parent: unknown) {
  return (parent as { type?: string } | undefined)?.type ?? "text";
}

export default defineType({
  name: "formsparkForm",
  title: "Formspark form",
  type: "object",
  icon: ClipboardList,
  fields: [
    sectionTheme,
    defineField({ name: "title", type: "string" }),
    defineField({ name: "description", type: "text", rows: 3 }),
    defineField({
      name: "formId",
      title: "Formspark form ID",
      type: "string",
      description:
        "The ID of the form in Formspark. Formspark sends each submission to the inbox set for that form.",
      validation: (rule) =>
        rule
          .required()
          .error("Add the Formspark form ID. Without it the form cannot send.")
          .regex(/^[A-Za-z0-9]{6,20}$/, { name: "Formspark form ID" }),
    }),
    defineField({
      name: "fields",
      type: "array",
      description:
        "The questions, in order. Each label is also the name of the answer in the notification email, so each label must be different.",
      validation: (rule) =>
        rule
          .required()
          .min(1)
          .error("Add at least one field. A form without fields does not show.")
          .custom((fields) => {
            const labels = ((fields ?? []) as Array<{ label?: string }>)
              .map((field) => field.label?.trim().toLowerCase())
              .filter(Boolean);
            return new Set(labels).size === labels.length
              ? true
              : "Two fields have the same label. Give each field its own label.";
          }),
      of: [
        defineArrayMember({
          name: "formsparkField",
          title: "Field",
          type: "object",
          fields: [
            defineField({
              name: "label",
              type: "string",
              validation: (rule) =>
                rule
                  .required()
                  .error("Add a label. It names the answer in the email."),
            }),
            defineField({
              name: "type",
              type: "string",
              options: { list: [...formsparkFieldTypes] },
              initialValue: "text",
              validation: (rule) =>
                rule.required().error("Choose the kind of answer."),
            }),
            defineField({
              name: "required",
              title: "Required",
              type: "boolean",
              initialValue: false,
            }),
            defineField({
              name: "options",
              title: "Answers",
              type: "array",
              of: [defineArrayMember({ type: "string" })],
              hidden: ({ parent }) => !choiceTypes.has(fieldType(parent)),
              validation: (rule) =>
                rule.custom((value, context) =>
                  !choiceTypes.has(fieldType(context.parent)) ||
                  ((value ?? []) as string[]).some((answer) => answer?.trim())
                    ? true
                    : "Add at least one answer.",
                ),
            }),
            defineField({
              name: "tooltip",
              title: "Help text",
              type: "text",
              rows: 2,
              description:
                "Explains the field. The visitor opens it from the “?” button beside the label.",
              validation: (rule) =>
                rule
                  .required()
                  .error("Add help text. Each field must explain itself."),
            }),
            defineField({
              name: "example",
              title: "Example answer",
              type: "string",
              description:
                "Shown in the empty field after “e.g.”. Write only the example, with no instruction.",
              hidden: ({ parent }) => !exampleTypes.has(fieldType(parent)),
              validation: (rule) =>
                rule.custom((value) =>
                  hasExamplePrefix(value)
                    ? "Leave out “e.g.”. The Website adds it."
                    : true,
                ),
            }),
          ],
          preview: {
            select: { title: "label", type: "type", required: "required" },
            prepare: ({ title, type, required }) => ({
              title: title || "Untitled field",
              subtitle: [
                formsparkFieldTypes.find((item) => item.value === type)?.title,
                required ? "required" : null,
              ]
                .filter(Boolean)
                .join(", "),
            }),
          },
        }),
      ],
    }),
    defineField({
      name: "submitLabel",
      title: "Button label",
      type: "string",
      initialValue: "Submit",
    }),
    defineField({
      name: "successMessage",
      title: "Message after sending",
      type: "text",
      rows: 2,
      initialValue: "Thank you. We received your form.",
    }),
  ],
  preview: {
    select: { title: "title", formId: "formId" },
    prepare: ({ title: previewTitle, formId }) => ({
      title: previewTitle || "Formspark form",
      subtitle: formId ? `Formspark form ${formId}` : "Formspark form",
    }),
  },
});
