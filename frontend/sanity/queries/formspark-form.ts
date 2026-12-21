import { groq } from "next-sanity";

// @sanity-typegen-ignore
export const formsparkFormQuery = groq`
  _type == "formsparkForm" => {
    theme,
    title,
    description,
    formId,
    fields[]{
      _key,
      label,
      type,
      required,
      options,
      tooltip,
      example
    },
    submitLabel,
    successMessage
  }
`;
