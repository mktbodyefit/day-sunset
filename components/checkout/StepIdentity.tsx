"use client";

import { eventData } from "@/content/event";
import { maskCpf, maskPhone } from "@/lib/utils";
import { ColorPicker, LookPicker } from "@/components/LookPicker";
import CheckoutField from "@/components/checkout/CheckoutField";
import MagneticButton from "@/components/animations/MagneticButton";

/**
 * PASSO 1 — quem está comprando e qual look.
 * Nada é cobrado aqui: só validação e avanço.
 */

export type IdentityValues = {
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

export const EMPTY_IDENTITY: IdentityValues = {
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

type Props = {
  values: IdentityValues;
  errors: Partial<Record<keyof IdentityValues, string>>;
  onChange: <K extends keyof IdentityValues>(
    key: K,
    value: IdentityValues[K],
  ) => void;
  onSubmit: () => void;
};

export default function StepIdentity({
  values,
  errors,
  onChange,
  onSubmit,
}: Props) {
  const { birthdate: askBirthdate, instagram: askInstagram } =
    eventData.formFields;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <CheckoutField
          id="name"
          label="Nome completo"
          value={values.name}
          onChange={(v) => onChange("name", v)}
          error={errors.name}
          autoComplete="name"
          required
          className="sm:col-span-2"
        />

        <CheckoutField
          id="email"
          label="E-mail"
          type="email"
          inputMode="email"
          value={values.email}
          onChange={(v) => onChange("email", v)}
          error={errors.email}
          autoComplete="email"
          required
        />

        <CheckoutField
          id="phone"
          label="Telefone"
          type="tel"
          inputMode="tel"
          value={values.phone}
          onChange={(v) => onChange("phone", maskPhone(v))}
          error={errors.phone}
          autoComplete="tel"
          placeholder="(61) 90000-0000"
          required
        />

        <CheckoutField
          id="cpf"
          label="CPF"
          inputMode="numeric"
          value={values.cpf}
          onChange={(v) => onChange("cpf", maskCpf(v))}
          error={errors.cpf}
          placeholder="000.000.000-00"
          required
        />

        {askBirthdate && (
          <CheckoutField
            id="birthdate"
            label="Data de nascimento"
            type="date"
            value={values.birthdate}
            onChange={(v) => onChange("birthdate", v)}
            error={errors.birthdate}
            optional
          />
        )}

        {askInstagram && (
          <CheckoutField
            id="instagram"
            label="Instagram"
            value={values.instagram}
            onChange={(v) => onChange("instagram", v)}
            error={errors.instagram}
            placeholder="@seuperfil"
            optional
            className={askBirthdate ? undefined : "sm:col-span-2"}
          />
        )}
      </div>

      <LookPicker
        id="look"
        value={values.look}
        color={values.color}
        onChange={(v) => onChange("look", v)}
        error={errors.look}
      />

      <ColorPicker
        id="color"
        value={values.color}
        onChange={(v) => onChange("color", v)}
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
            onChange={(event) => onChange("terms", event.target.checked)}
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

      <div className="mt-8">
        <MagneticButton type="submit" variant="primary" className="w-full">
          Ir para o pagamento
        </MagneticButton>
      </div>
    </form>
  );
}
