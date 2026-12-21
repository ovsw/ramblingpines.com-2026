import { describe, expect, it, vi } from "vitest";
import {
  buildFormsparkPayload,
  readFormsparkFields,
  submitFormsparkForm,
  type FormsparkField,
} from "./formspark";

const fields: FormsparkField[] = [
  { key: "a", label: "Email", type: "email", required: true, options: [], tooltip: "", example: "" },
  { key: "b", label: "Roles", type: "checkboxes", required: false, options: ["Lifeguard", "Leadership Staff"], tooltip: "", example: "" },
  { key: "c", label: "Message", type: "textarea", required: false, options: [], tooltip: "", example: "" },
];
const answers = { a: " pat@example.com ", b: ["Lifeguard", "Leadership Staff"], c: "  " };

function statusFetch(status: number) {
  return vi.fn(async () => ({ ok: status < 300, status }) as Response);
}

describe("readFormsparkFields", () => {
  it("drops fields without a label, defaults the type and removes a typed e.g.", () => {
    expect(
      readFormsparkFields([
        { _key: "k1", label: " Town ", type: "unknown", example: "e.g. Princeton" },
        { _key: "k3", label: "Country", example: "Egypt" },
        { _key: "k2", label: " ", type: "text" },
        { label: "Roles", type: "radio", options: ["Yes", null, " No "] },
      ]),
    ).toEqual([
      { key: "k1", label: "Town", type: "text", required: false, options: [], tooltip: "", example: "Princeton" },
      { key: "k3", label: "Country", type: "text", required: false, options: [], tooltip: "", example: "Egypt" },
      { key: "field-3", label: "Roles", type: "radio", required: false, options: ["Yes", "No"], tooltip: "", example: "" },
    ]);
  });
});

describe("buildFormsparkPayload", () => {
  it("names each answer by its label, joins checkbox answers and leaves out empty ones", () => {
    expect(buildFormsparkPayload(fields, answers)).toEqual({
      Email: "pat@example.com",
      Roles: "Lifeguard, Leadership Staff",
    });
  });
});

describe("buildFormsparkPayload with an unusual label", () => {
  it("keeps an answer whose label is __proto__", () => {
    const field: FormsparkField = { ...fields[0], key: "p", label: "__proto__" };
    const payload = buildFormsparkPayload([field], { p: "kept" });
    expect(JSON.parse(JSON.stringify(payload))).toEqual(JSON.parse('{"__proto__":"kept"}'));
    expect(Object.keys(payload)).toEqual(["__proto__"]);
  });
});

describe("submitFormsparkForm", () => {
  it("sends nothing when the honeypot is filled", async () => {
    const fetcher = statusFetch(200);
    const result = await submitFormsparkForm({ answers, fetcher, fields, formId: "abc123", honeypot: "bot" });
    expect(result).toEqual({ status: "blocked" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("posts the answers to the form and reports success", async () => {
    const fetcher = statusFetch(200);
    const result = await submitFormsparkForm({ answers, fetcher, fields, formId: "abc123", honeypot: "" });
    expect(result).toEqual({ status: "sent" });
    expect(fetcher).toHaveBeenCalledWith("https://submit-form.com/abc123", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ Email: "pat@example.com", Roles: "Lifeguard, Leadership Staff" }),
    });
  });

  it("reports failure when Formspark rejects the submission", async () => {
    const result = await submitFormsparkForm({ answers, fetcher: statusFetch(422), fields, formId: "abc123", honeypot: "" });
    expect(result).toEqual({ status: "failed" });
  });

  it("reports failure for a success status other than 200", async () => {
    const result = await submitFormsparkForm({ answers, fetcher: statusFetch(204), fields, formId: "abc123", honeypot: "" });
    expect(result).toEqual({ status: "failed" });
  });

  it("reports failure when the request does not reach Formspark", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("offline");
    });
    const result = await submitFormsparkForm({ answers, fetcher, fields, formId: "abc123", honeypot: "" });
    expect(result).toEqual({ status: "failed" });
  });
});
