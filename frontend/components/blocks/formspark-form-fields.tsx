"use client";

import { useId, useState, type FormEvent } from "react";
import { CircleHelp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  submitFormsparkForm,
  type FormsparkAnswers,
  type FormsparkField,
} from "@/lib/formspark";

type Status = "idle" | "sending" | "sent" | "failed";

const controlClassName =
  "border-input placeholder:text-muted-foreground flex w-full min-w-0 rounded-control border bg-transparent px-4 py-3.5 text-base shadow-xs focus-ring disabled:cursor-not-allowed disabled:opacity-50";

const inputTypes = { text: "text", email: "email", phone: "tel" } as const;
const autoComplete = { email: "email", phone: "tel" } as const;

/** The explanation of a field. A click, a tap or keyboard focus opens it. */
function FieldHelp({ id, label, text }: { id: string; label: string; text: string }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  return (
    <>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground focus-ring inline-flex size-6 items-center justify-center rounded-full"
            aria-label={`Help for ${label}`}
            // Without preventDefault the tooltip closes again on a tap.
            onClick={(event) => {
              event.preventDefault();
              setOpen(true);
            }}
          >
            <CircleHelp aria-hidden="true" className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent>{text}</TooltipContent>
      </Tooltip>
      {/* Screen readers get the explanation from the field itself. */}
      <span id={id} className="sr-only">
        {text}
      </span>
    </>
  );
}

function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-destructive">
      {" "}
      *
    </span>
  );
}

export default function FormsparkFormFields({
  fields,
  formId,
  submitLabel,
  successMessage,
}: {
  fields: FormsparkField[];
  formId: string;
  submitLabel: string;
  successMessage: string;
}) {
  const baseId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [groupError, setGroupError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const answers: FormsparkAnswers = {};
    for (const field of fields) {
      answers[field.key] =
        field.type === "checkboxes"
          ? data.getAll(field.key).map(String)
          : String(data.get(field.key) ?? "");
    }

    // The browser cannot require "at least one" of a checkbox group.
    const emptyGroup = fields.find(
      (field) =>
        field.type === "checkboxes" &&
        field.required &&
        (answers[field.key] as string[]).length === 0,
    );
    setGroupError(emptyGroup?.key ?? null);
    if (emptyGroup) return;

    setStatus("sending");
    const result = await submitFormsparkForm({
      answers,
      fields,
      formId,
      honeypot: String(data.get("_honeypot") ?? ""),
    });
    setStatus(result.status === "failed" ? "failed" : "sent");
  }

  if (status === "sent") {
    return (
      <p role="status" className="rounded-md border p-6 text-lg font-medium">
        {successMessage}
      </p>
    );
  }

  const sending = status === "sending";

  return (
    <TooltipProvider>
      <form className="grid gap-6" onSubmit={handleSubmit}>
        {/* Honeypot: people do not see this field; a filled one stops the send. */}
        <div aria-hidden="true" className="hidden">
          <label>
            Leave this field empty
            <input type="text" name="_honeypot" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {fields.map((field) => {
          const id = `${baseId}-${field.key}`;
          const helpId = `${id}-help`;
          const describedBy = field.tooltip ? helpId : undefined;
          const placeholder = field.example ? `e.g. ${field.example}` : undefined;
          const isGroup = field.type === "radio" || field.type === "checkboxes";

          if (isGroup) {
            const failed = groupError === field.key;
            return (
              <fieldset
                key={field.key}
                aria-describedby={describedBy}
                className="grid gap-3"
                onChange={() => {
                  if (failed) setGroupError(null);
                }}
              >
                {/* The legend must be the first child to name the group. */}
                <legend className="text-base font-semibold">
                  <span className="flex items-center gap-1">
                    <span>
                      {field.label}
                      {field.required ? <RequiredMark /> : null}
                      {field.required && field.type === "checkboxes" ? (
                        <span className="sr-only">
                          {" "}
                          (required, choose at least one)
                        </span>
                      ) : null}
                    </span>
                    <FieldHelp id={helpId} label={field.label} text={field.tooltip} />
                  </span>
                </legend>
                <div className="grid gap-2">
                  {field.options.map((option, index) => (
                    <label key={option} className="flex items-start gap-3 text-base">
                      <input
                        className="mt-1 size-4 shrink-0"
                        type={field.type === "radio" ? "radio" : "checkbox"}
                        name={field.key}
                        value={option}
                        disabled={sending}
                        // One required radio makes the whole group required.
                        required={field.type === "radio" && field.required && index === 0}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
                {failed ? (
                  <p role="alert" className="text-destructive text-sm">
                    Choose at least one answer.
                  </p>
                ) : null}
              </fieldset>
            );
          }

          return (
            <div key={field.key} className="grid gap-2">
              <div className="flex items-center gap-1">
                <label htmlFor={id} className="text-base font-semibold">
                  {field.label}
                  {field.required ? <RequiredMark /> : null}
                </label>
                <FieldHelp id={helpId} label={field.label} text={field.tooltip} />
              </div>
              {field.type === "textarea" ? (
                <textarea
                  id={id}
                  name={field.key}
                  rows={5}
                  className={controlClassName}
                  required={field.required}
                  disabled={sending}
                  placeholder={placeholder}
                  aria-describedby={describedBy}
                />
              ) : field.type === "select" ? (
                <select
                  id={id}
                  name={field.key}
                  className={controlClassName}
                  required={field.required}
                  disabled={sending}
                  defaultValue=""
                  aria-describedby={describedBy}
                >
                  <option value="">Choose an answer</option>
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  id={id}
                  name={field.key}
                  type={inputTypes[field.type as keyof typeof inputTypes] ?? "text"}
                  autoComplete={autoComplete[field.type as keyof typeof autoComplete]}
                  required={field.required}
                  disabled={sending}
                  placeholder={placeholder}
                  aria-describedby={describedBy}
                />
              )}
            </div>
          );
        })}

        {status === "failed" ? (
          <p role="alert" className="text-destructive">
            The form was not sent. Check your connection and try again.
          </p>
        ) : null}

        <div>
          <Button type="submit" size="lg" disabled={sending}>
            {sending ? "Sending…" : submitLabel}
          </Button>
        </div>
      </form>
    </TooltipProvider>
  );
}
