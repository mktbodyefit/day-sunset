"use client";

import { useState } from "react";
import { Loader2, Ticket } from "lucide-react";
import { isValidCpf, maskCpf } from "@/lib/utils";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import SectionLabel from "@/components/graphics/SectionLabel";
import EntryTicket from "@/components/EntryTicket";

type TicketPayload = {
  name: string;
  ticketCode: string;
  qrDataUrl: string;
  checkedIn?: boolean;
};

export default function TicketRedeemSection() {
  const [cpf, setCpf] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState<TicketPayload | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setTicket(null);

    if (!isValidCpf(cpf)) {
      setError("Informe um CPF válido.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/ticket/resgate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cpf }),
      });
      const data = (await res.json()) as {
        message?: string;
        ticket?: TicketPayload;
      };

      if (!res.ok || !data.ticket) {
        setError(data.message ?? "Não encontramos seu convite.");
        return;
      }

      setTicket(data.ticket);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="resgate"
      className="relative scroll-mt-24 overflow-hidden bg-offwhite py-24 md:py-32 lg:py-40"
    >
      <div className="shell relative grid items-start gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <SectionLabel tone="brown">Convite Body&amp;Fit Day</SectionLabel>
          <AnimatedHeading
            lines={["Resgate seu", "convite"]}
            className="mt-7 text-[clamp(2.25rem,5vw,3.5rem)] text-ink"
            accentClassName="text-brown italic"
          />
          <p className="mt-6 max-w-[40ch] text-[0.9375rem] leading-relaxed text-muted">
            Depois que a equipe confirmar sua compra, digite o CPF usado no
            cadastro para ver seu convite com QR Code. Salve a imagem ou tire um
            print para apresentar na entrada.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-[1.75rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[2rem] sm:p-7 md:p-10">
            <form onSubmit={onSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="resgate-cpf"
                  className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase"
                >
                  CPF
                </label>
                <input
                  id="resgate-cpf"
                  inputMode="numeric"
                  autoComplete="off"
                  value={cpf}
                  onChange={(e) => setCpf(maskCpf(e.target.value))}
                  placeholder="000.000.000-00"
                  className="mt-2 h-12 w-full rounded-xl border border-brown/18 bg-white px-4 text-base text-ink outline-none focus:border-pink"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm text-pink-deep">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-pink px-6 py-4 text-[0.8125rem] font-semibold tracking-[0.14em] text-shell uppercase transition-colors hover:bg-pink-deep disabled:opacity-60 sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Buscando
                  </>
                ) : (
                  <>
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                    Ver meu convite
                  </>
                )}
              </button>
            </form>

            {ticket && (
              <div className="mt-10">
                <EntryTicket
                  name={ticket.name}
                  ticketCode={ticket.ticketCode}
                  qrDataUrl={ticket.qrDataUrl}
                  checkedIn={ticket.checkedIn}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
