"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { lookIntent } from "@/content/ticket";
import { cn, maskCpf, maskPhone } from "@/lib/utils";

export type EditableLead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthdate: string | null;
  instagram: string | null;
  look_intent?: string | null;
  color_intent?: string | null;
};

type Props = {
  lead: EditableLead;
  onClose: () => void;
  onSaved: () => void;
  onUnauthorized: () => void;
};

type Fields = {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthdate: string;
  instagram: string;
  look_intent: string;
  color_intent: string;
};

/** Junta as opções atuais com o valor já gravado (pode ser de uma peça antiga). */
function optionsWith(current: string | null | undefined, options: string[]) {
  const list = [...options];
  if (current && !list.includes(current)) list.unshift(current);
  return list;
}

export default function AdminLeadEditor({
  lead,
  onClose,
  onSaved,
  onUnauthorized,
}: Props) {
  const [values, setValues] = useState<Fields>({
    name: lead.name ?? "",
    email: lead.email ?? "",
    phone: maskPhone(lead.phone ?? ""),
    cpf: maskCpf(lead.cpf ?? ""),
    birthdate: lead.birthdate ?? "",
    instagram: lead.instagram ?? "",
    look_intent: lead.look_intent ?? "",
    color_intent: lead.color_intent ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  /* Foco inicial, ESC e trap de Tab */
  useEffect(() => {
    firstFieldRef.current?.focus();
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'input, select, button:not([disabled])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", fields: values }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "Não foi possível salvar.");
        return;
      }

      onSaved();
    } catch {
      setError("Falha de conexão ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-70 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[1.75rem] bg-shell p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_60px_-30px_rgba(0,0,0,0.4)] sm:max-w-lg sm:rounded-[1.75rem] sm:p-7 sm:pb-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow text-cappuccino">Editar inscrição</p>
            <h3
              id="editor-title"
              className="mt-1.5 font-display text-2xl text-ink"
            >
              {lead.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brown/20 text-muted transition-colors hover:border-brown/45 hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* noValidate: quem valida é o servidor, com mensagem em português */}
        <form onSubmit={save} noValidate className="mt-6 space-y-4">
          <EditField
            ref={firstFieldRef}
            id="edit-name"
            label="Nome completo"
            value={values.name}
            onChange={(v) => update("name", v)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <EditField
              id="edit-email"
              label="E-mail"
              type="email"
              value={values.email}
              onChange={(v) => update("email", v)}
            />
            <EditField
              id="edit-phone"
              label="Telefone"
              value={values.phone}
              onChange={(v) => update("phone", maskPhone(v))}
            />
            <EditField
              id="edit-cpf"
              label="CPF"
              value={values.cpf}
              onChange={(v) => update("cpf", maskCpf(v))}
            />
            <EditField
              id="edit-birthdate"
              label="Nascimento"
              type="date"
              value={values.birthdate}
              onChange={(v) => update("birthdate", v)}
            />
          </div>

          <EditField
            id="edit-instagram"
            label="Instagram"
            value={values.instagram}
            onChange={(v) => update("instagram", v)}
            placeholder="@perfil"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <EditSelect
              id="edit-look"
              label="Intenção de look"
              value={values.look_intent}
              onChange={(v) => update("look_intent", v)}
              options={optionsWith(
                lead.look_intent,
                lookIntent.lookOptions.map((l) => l.value),
              )}
            />
            <EditSelect
              id="edit-color"
              label="Intenção de cor"
              value={values.color_intent}
              onChange={(v) => update("color_intent", v)}
              options={optionsWith(
                lead.color_intent,
                lookIntent.colorOptions.map((c) => c.value),
              )}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-pink-mist px-4 py-3 text-sm text-ink"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-brown/25 px-6 py-3 text-xs font-semibold tracking-[0.12em] text-muted uppercase transition-colors hover:border-brown/50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-pink px-7 py-3 text-xs font-semibold tracking-[0.12em] text-shell uppercase transition-colors hover:bg-pink-deep disabled:opacity-60"
            >
              {saving && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const fieldClass =
  "mt-1.5 h-11 w-full rounded-xl border border-brown/18 bg-white px-3.5 text-[0.9375rem] text-ink outline-none transition-colors focus:border-pink";

const labelClass = "text-[0.625rem] tracking-[0.16em] text-muted uppercase";

function EditField({
  ref,
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  ref?: React.Ref<HTMLInputElement>;
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={fieldClass}
      />
    </div>
  );
}

function EditSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(fieldClass, "cursor-pointer appearance-none pr-8")}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236f625c' stroke-width='2' stroke-linecap='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E\")",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 0.75rem center",
          backgroundSize: "1rem",
        }}
      >
        <option value="">Não informado</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
