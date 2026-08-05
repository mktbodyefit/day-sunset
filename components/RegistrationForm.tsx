"use client";

import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { eventData } from "@/content/event";
import { contactCta } from "@/lib/cta";
import {
  cn,
  isValidCpf,
  isValidEmail,
  isValidPhone,
  maskCpf,
  maskPhone,
  normalizeInstagram,
} from "@/lib/utils";
import MagneticButton from "@/components/animations/MagneticButton";
import InterestTicket from "@/components/InterestTicket";
import PreSalePrice from "@/components/PreSalePrice";
import { lookIntent, preSaleCta } from "@/content/ticket";

type Fields = {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthdate: string;
  instagram: string;
  look: string;
  color: string;
  terms: boolean;
};

const EMPTY: Fields = {
  name: "",
  email: "",
  phone: "",
  cpf: "",
  birthdate: "",
  instagram: "",
  look: "",
  color: "",
  terms: false,
};

type Status = "idle" | "loading" | "success" | "error";

type Props = {
  /** Na página dedicada de pré-venda usamos h1; no embed legado, h3. */
  headingAs?: "h1" | "h3";
};

export default function RegistrationForm({ headingAs = "h3" }: Props) {
  const Heading = headingAs;
  const [values, setValues] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");

  const { cpf: askCpf, birthdate: askBirthdate, instagram: askInstagram } =
    eventData.formFields;

  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate() {
    const next: Partial<Record<keyof Fields, string>> = {};

    if (values.name.trim().length < 3) next.name = "Informe seu nome completo.";
    if (!isValidEmail(values.email)) next.email = "Informe um e-mail válido.";
    if (!isValidPhone(values.phone)) next.phone = "Informe um telefone com DDD.";
    if (askCpf && !isValidCpf(values.cpf)) next.cpf = "Informe um CPF válido.";
    if (!values.look) next.look = "Escolha o look da sua preferência.";
    if (!values.color) next.color = "Escolha a cor da sua preferência.";
    if (!values.terms) next.terms = "É preciso aceitar os termos para continuar.";

    setErrors(next);

    const order: (keyof Fields)[] = [
      "name",
      "email",
      "phone",
      "cpf",
      "birthdate",
      "instagram",
      "look",
      "color",
      "terms",
    ];
    const first = order.find((key) => next[key]);
    if (first) {
      requestAnimationFrame(() => {
        document.getElementById(first)?.focus();
      });
    }

    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading") return;
    if (!validate()) return;

    setStatus("loading");
    setServerMessage("");

    try {
      const response = await fetch("/api/inscricao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          phone: values.phone,
          cpf: askCpf ? values.cpf : undefined,
          birthdate: askBirthdate ? values.birthdate : undefined,
          instagram: askInstagram
            ? normalizeInstagram(values.instagram)
            : undefined,
          lookIntent: values.look,
          colorIntent: values.color,
          event: eventData.name,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
      };

      if (!response.ok) {
        setServerMessage(
          data.message ??
            "Não conseguimos concluir sua inscrição agora. Tente novamente em instantes.",
        );
        setStatus("error");
        return;
      }

      setStatus("success");
      setValues(EMPTY);
    } catch {
      setServerMessage(
        "Não conseguimos falar com o servidor. Verifique sua conexão e tente novamente.",
      );
      setStatus("error");
    }
  }

  const errorContact = contactCta(
    "Tentei me inscrever no Body&Fit Day Sunset pelo site.",
  );

  /* ---------------- Estado de sucesso ---------------- */
  if (status === "success") {
    return <InterestTicket />;
  }

  /* ---------------- Formulário ---------------- */
  return (
    <form onSubmit={handleSubmit} noValidate>
      <Heading className="font-display text-[1.85rem] leading-tight text-ink md:text-[2.25rem]">
        {preSaleCta.label}
      </Heading>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
        {preSaleCta.description}
      </p>
      <PreSalePrice size="lg" className="mt-5" />

      <div className="mt-7 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5">
        <Field
          id="name"
          label="Nome completo"
          value={values.name}
          onChange={(v) => update("name", v)}
          error={errors.name}
          autoComplete="name"
          required
          className="sm:col-span-2"
        />

        <Field
          id="email"
          label="E-mail"
          type="email"
          inputMode="email"
          value={values.email}
          onChange={(v) => update("email", v)}
          error={errors.email}
          autoComplete="email"
          required
        />

        <Field
          id="phone"
          label="Telefone"
          type="tel"
          inputMode="tel"
          value={values.phone}
          onChange={(v) => update("phone", maskPhone(v))}
          error={errors.phone}
          autoComplete="tel"
          placeholder="(61) 90000-0000"
          required
        />

        {askCpf && (
          <Field
            id="cpf"
            label="CPF"
            inputMode="numeric"
            value={values.cpf}
            onChange={(v) => update("cpf", maskCpf(v))}
            error={errors.cpf}
            placeholder="000.000.000-00"
            required
          />
        )}

        {askBirthdate && (
          <Field
            id="birthdate"
            label="Data de nascimento"
            type="date"
            value={values.birthdate}
            onChange={(v) => update("birthdate", v)}
            error={errors.birthdate}
            optional
          />
        )}

        {askInstagram && (
          <Field
            id="instagram"
            label="Instagram"
            value={values.instagram}
            onChange={(v) => update("instagram", v)}
            error={errors.instagram}
            placeholder="@seuperfil"
            optional
          />
        )}
      </div>

      <ChoiceGroup
        id="look"
        label={lookIntent.lookLabel}
        options={lookIntent.lookOptions}
        value={values.look}
        onChange={(v) => update("look", v)}
        error={errors.look}
      />

      <ChoiceGroup
        id="color"
        label={lookIntent.colorLabel}
        options={lookIntent.colorOptions}
        value={values.color}
        onChange={(v) => update("color", v)}
        error={errors.color}
      />

      <div className="mt-7">
        <label
          htmlFor="terms"
          className="flex cursor-pointer items-start gap-3 py-1 text-[0.875rem] leading-relaxed text-muted"
        >
          <input
            id="terms"
            name="terms"
            type="checkbox"
            checked={values.terms}
            onChange={(e) => update("terms", e.target.checked)}
            aria-invalid={Boolean(errors.terms)}
            aria-describedby={errors.terms ? "terms-error" : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 appearance-none rounded-[0.35rem] border border-brown/35 bg-white bg-[length:0.75rem] bg-center bg-no-repeat transition-colors checked:border-pink checked:bg-pink"
            style={{
              backgroundImage: values.terms
                ? `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fffaf4' stroke-width='3.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='20 6 9 17 4 12'/%3E%3C/svg%3E")`
                : undefined,
            }}
          />
          <span>
            Autorizo o contato da equipe Body&amp;Fit, o uso dos meus dados para
            a organização do evento e a captação e utilização da minha imagem,
            voz e vídeos registrados durante o evento, conforme a{" "}
            <a
              href="/privacidade"
              className="text-pink-deep underline underline-offset-4"
            >
              Política de Privacidade
            </a>{" "}
            e os{" "}
            <a
              href="/termos"
              className="text-pink-deep underline underline-offset-4"
            >
              Termos de Uso
            </a>
            .
          </span>
        </label>
        {errors.terms && (
          <p id="terms-error" className="mt-2 text-[0.8125rem] text-pink-deep">
            {errors.terms}
          </p>
        )}
      </div>

      {status === "error" && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-2xl bg-pink-mist p-4 text-[0.875rem] leading-relaxed text-ink"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-pink-deep"
            aria-hidden="true"
            strokeWidth={1.8}
          />
          <div>
            <p>{serverMessage}</p>
            {errorContact && (
              <a
                href={errorContact.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block font-medium text-pink-deep underline underline-offset-4"
              >
                {errorContact.channel === "whatsapp"
                  ? "Falar com a equipe pelo WhatsApp"
                  : errorContact.label}
              </a>
            )}
          </div>
        </div>
      )}

      <div className="mt-8">
        <MagneticButton
          type="submit"
          variant="primary"
          className="w-full"
          disabled={status === "loading"}
          icon={status !== "loading"}
        >
          {status === "loading" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Enviando
            </>
          ) : (
            "Quero garantir minha vaga"
          )}
        </MagneticButton>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */

type ChoiceGroupProps = {
  id: string;
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

/** Grupo de escolha única em formato de pills (intenção de look / cor). */
function ChoiceGroup({
  id,
  label,
  options,
  value,
  onChange,
  error,
}: ChoiceGroupProps) {
  return (
    <fieldset className="mt-7">
      <legend className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase">
        {label}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2.5">
        {options.map((option, index) => {
          const selected = value === option;
          return (
            <label
              key={option}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-2.5 text-[0.875rem] transition-colors duration-300",
                selected
                  ? "border-pink bg-pink text-shell"
                  : "border-brown/25 bg-white text-ink hover:border-pink",
              )}
            >
              <input
                id={index === 0 ? id : undefined}
                type="radio"
                name={id}
                value={option}
                checked={selected}
                onChange={() => onChange(option)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="sr-only"
              />
              {option}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[0.8125rem] text-pink-deep">
          {error}
        </p>
      )}
    </fieldset>
  );
}

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
};

function Field({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  inputMode,
  autoComplete,
  placeholder,
  required,
  optional,
  className,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col", className)}>
      <label
        htmlFor={id}
        className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase"
      >
        {label}
        {optional && (
          <span className="ml-1.5 normal-case opacity-60">(opcional)</span>
        )}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          "mt-2 h-12 w-full rounded-xl border bg-white px-4 text-base text-ink",
          "transition-colors duration-300 outline-none placeholder:text-muted/45",
          error
            ? "border-pink-deep"
            : "border-brown/18 focus:border-pink hover:border-brown/35",
        )}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[0.8125rem] text-pink-deep">
          {error}
        </p>
      )}
    </div>
  );
}
