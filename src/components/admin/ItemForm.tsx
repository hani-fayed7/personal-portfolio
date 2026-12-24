"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { EditState } from "@/admin/actions";
import { linksToText } from "@/admin/form-values";
import type { Field } from "@/admin/registry";
import { button, field as fieldStyle, message } from "@/components/ui/styles";

type Option = { id: string; label: string };
type Props = {
  action: (state: EditState, form: FormData) => Promise<EditState>;
  fields: Field[];
  values: Record<string, unknown>;
  options?: { experiences: Option[]; projects: Option[] };
};

const input = `mt-2 ${fieldStyle.input}`;

function Buttons() {
  const { pending } = useFormStatus();
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-ink/10 bg-paper px-4 py-3 md:mx-0 md:rounded-lg md:border md:px-4">
      <button type="submit" name="intent" value="draft" disabled={pending} className={button.secondary}>
        Save draft
      </button>
      <button type="submit" name="intent" value="publish" disabled={pending} className={button.primary}>
        Publish
      </button>
      {pending ? <span className="self-center text-sm text-muted">Saving…</span> : null}
    </div>
  );
}

function asText(field: Field, value: unknown): string {
  if (field.kind === "lines") return Array.isArray(value) ? value.join("\n") : "";
  if (field.kind === "links") return Array.isArray(value) ? linksToText(value as { label: string; url: string }[]) : "";
  return value === null || value === undefined ? "" : String(value);
}

export function ItemForm({ action, fields, values: saved, options }: Props) {
  const [state, formAction] = useActionState(action, { status: "idle" });
  const form = useRef<HTMLFormElement>(null);
  // When the saved values change on the server (a discarded draft), show them in the
  // fields. Messages such as "Draft saved." stay, because the form isn't rebuilt.
  const savedKey = JSON.stringify(saved);
  useEffect(() => {
    form.current?.reset();
  }, [savedKey]);
  // Marks the form as ready once React has taken it over (automated checks wait for this
  // before typing, so typing never races the page starting up).
  useEffect(() => {
    form.current?.setAttribute("data-ready", "");
  }, []);
  // After a failed save, show what was typed (React clears a form once it is submitted).
  const values: Record<string, unknown> =
    state.status === "invalid"
      ? { ...Object.fromEntries(fields.filter((field) => field.kind === "checkbox").map((field) => [field.name, false])), ...state.values }
      : saved;
  const errors = state.status === "invalid" ? state.errors : {};

  const describe = (name: string, hint?: string) => {
    const ids = [hint ? `${name}-hint` : null, errors[name] ? `${name}-error` : null].filter(Boolean).join(" ");
    return { "aria-invalid": errors[name] ? (true as const) : undefined, "aria-describedby": ids || undefined };
  };

  return (
    <form ref={form} action={formAction} noValidate className="mt-8 max-w-2xl space-y-7">
      {state.status === "saved" ? (
        <p role="status" className={message.success}>
          {state.message}
        </p>
      ) : null}
      {state.status === "invalid" ? (
        <p role="alert" className={message.error}>
          {state.message}
        </p>
      ) : null}

      {fields.map((field) => {
        const id = `field-${field.name}`;
        const hint = "hint" in field ? field.hint : undefined;
        const error = errors[field.name] ? (
          <p id={`${field.name}-error`} className={fieldStyle.error}>
            {errors[field.name]}
          </p>
        ) : null;
        const hintText = hint ? (
          <p id={`${field.name}-hint`} className={fieldStyle.hint}>
            {hint}
          </p>
        ) : null;

        if (field.kind === "checkbox") {
          return (
            <div key={field.name}>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" name={field.name} defaultChecked={Boolean(values[field.name])} className={fieldStyle.checkbox} />
                {field.label}
              </label>
              {hintText}
            </div>
          );
        }

        if (field.kind === "skill-links") {
          const groups = [
            { name: "experienceIds", legend: "Jobs where you used it", items: options?.experiences ?? [] },
            { name: "projectIds", legend: "Projects where you used it", items: options?.projects ?? [] },
          ];
          return groups.map((group) => {
            const chosen = new Set((values[group.name] as string[] | undefined) ?? []);
            return (
              <fieldset key={group.name}>
                <legend className={fieldStyle.label}>{group.legend}</legend>
                <div className="mt-2 grid gap-1 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <label key={item.id} className="flex min-h-11 items-center gap-3 text-sm">
                      <input type="checkbox" name={group.name} value={item.id} defaultChecked={chosen.has(item.id)} className={fieldStyle.checkbox} />
                      {item.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          });
        }

        return (
          <div key={field.name}>
            <label htmlFor={id} className={fieldStyle.label}>
              {field.label}
              {"optional" in field && field.optional ? <span className="font-normal text-muted"> (optional)</span> : null}
            </label>
            {hintText}
            {field.kind === "select" ? (
              <select id={id} name={field.name} defaultValue={asText(field, values[field.name])} className={input} {...describe(field.name, hint)}>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.kind === "textarea" || field.kind === "lines" || field.kind === "links" ? (
              <textarea
                id={id}
                name={field.name}
                rows={field.kind === "textarea" ? 4 : 6}
                defaultValue={asText(field, values[field.name])}
                className={input}
                {...describe(field.name, hint)}
              />
            ) : (
              <input
                id={id}
                name={field.name}
                type={field.kind === "month" ? "month" : field.kind === "url" ? "url" : "text"}
                defaultValue={asText(field, values[field.name])}
                className={input}
                {...describe(field.name, hint)}
              />
            )}
            {error}
          </div>
        );
      })}
      <Buttons />
    </form>
  );
}
