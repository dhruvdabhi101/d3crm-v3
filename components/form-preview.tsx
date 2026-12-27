import { ATTACHMENT_ACCEPT, ATTACHMENT_HELP } from "@/lib/forms/file-limits";
import { Label } from "@/components/ui/label";
import { useId } from "react";
import { ArrowRight } from "lucide-react";
import type { FormField } from "@/lib/forms/types";

export const fieldNames: Record<FormField["type"], string> = {
  text: "Short text",
  email: "Email",
  tel: "Phone",
  number: "Number",
  textarea: "Long text",
  select: "Dropdown",
  checkbox: "Checkbox",
  file: "File upload",
};

function PreviewField({ field }: { field: FormField }) {
  const help = useId();
  const label = (
    <span>
      {field.label || "Untitled field"}
      {field.required && " *"}
    </span>
  );
  if (field.type === "checkbox")
    return (
      <Label className="check">
        <input type="checkbox" required={field.required} />
        {label}
      </Label>
    );
  return (
    <Label className="field">
      {label}
      {field.type === "textarea" ? (
        <textarea rows={3} maxLength={field.maxLength} required={field.required} />
      ) : field.type === "select" ? (
        <select defaultValue="" required={field.required}>
          <option value="">Choose an option</option>
          {field.options?.map((option, i) => (
            <option key={i}>{option}</option>
          ))}
        </select>
      ) : field.type === "file" ? (
        <>
          <input
            type="file"
            aria-label={field.label || "Untitled field"}
            aria-describedby={help}
            accept={ATTACHMENT_ACCEPT}
            disabled
          />
          <small id={help}>{ATTACHMENT_HELP}</small>
        </>
      ) : (
        <input
          type={field.type}
          step={field.type === "number" ? "any" : undefined}
          maxLength={field.maxLength}
          required={field.required}
        />
      )}
    </Label>
  );
}
export function FormPreview({ name, fields }: { name: string; fields: FormField[] }) {
  return (
    <aside className="visitor-preview" aria-label="Live preview">
      <header className="spread">
        <strong>Live preview</strong>
        <small>No data is sent</small>
      </header>
      <div className="visitor-form">
        <h2>{name.trim() || "Get in touch"}</h2>
        {fields.map((field, index) => (
          <PreviewField key={index} field={field} />
        ))}
        <button type="button" disabled>
          Send enquiry <ArrowRight size={16} />
        </button>
      </div>
    </aside>
  );
}
