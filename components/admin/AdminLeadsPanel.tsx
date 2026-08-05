"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, QrCode, RotateCcw, Ticket } from "lucide-react";
import { maskCpf } from "@/lib/utils";

type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  status: string;
  ticket_code: string | null;
  ticket_issued_at: string | null;
  checked_in_at: string | null;
  created_at: string;
  look_intent?: string | null;
  color_intent?: string | null;
};

/** "Macacão Flare Bellagio · Amêndoa" ou "—" enquanto não informado. */
function lookSummary(lead: Lead) {
  const parts = [lead.look_intent, lead.color_intent].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function LeadActions({
  lead,
  busy,
  onConfirm,
  onRevoke,
}: {
  lead: Lead;
  busy: boolean;
  onConfirm: () => void;
  onRevoke: () => void;
}) {
  const hasTicket = lead.status === "confirmed" && Boolean(lead.ticket_code);

  if (!hasTicket) {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={onConfirm}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-pink px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-shell uppercase disabled:opacity-60 sm:w-auto"
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        Confirmar compra
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={onRevoke}
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-brown/25 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-muted uppercase disabled:opacity-60 sm:w-auto"
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      Revogar
    </button>
  );
}

function LeadStatus({ lead }: { lead: Lead }) {
  const hasTicket = lead.status === "confirmed" && Boolean(lead.ticket_code);

  if (lead.checked_in_at) {
    return (
      <span className="inline-flex items-center gap-1 text-pink-deep">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Entrou
      </span>
    );
  }
  if (hasTicket) return <span className="text-ink">Confirmado</span>;
  return <span className="text-muted">Pendente</span>;
}

export default function AdminLeadsPanel() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed" | "in">(
    "all",
  );

  async function load() {
    setError("");
    try {
      const res = await fetch("/api/admin/leads", { cache: "no-store" });
      const data = (await res.json()) as { leads?: Lead[]; message?: string };
      if (!res.ok) {
        setError(data.message ?? "Falha ao carregar leads.");
        return;
      }
      setLeads(data.leads ?? []);
    } catch {
      setError("Falha de conexão ao carregar leads.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function confirm(id: string) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm" }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "Não foi possível confirmar.");
        return;
      }
      await load();
    } catch {
      setError("Falha de conexão ao confirmar.");
    } finally {
      setBusyId(null);
    }
  }

  async function revoke(id: string) {
    if (!window.confirm("Revogar ingresso desta pessoa?")) return;
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke" }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "Não foi possível revogar.");
        return;
      }
      await load();
    } catch {
      setError("Falha de conexão ao revogar.");
    } finally {
      setBusyId(null);
    }
  }

  const filtered = leads.filter((lead) => {
    if (filter === "pending") {
      return lead.status !== "confirmed" && !lead.ticket_code;
    }
    if (filter === "confirmed") {
      return lead.status === "confirmed" && !lead.checked_in_at;
    }
    if (filter === "in") return Boolean(lead.checked_in_at);
    return true;
  });

  const confirmedCount = leads.filter((l) => l.status === "confirmed").length;
  const checkedInCount = leads.filter((l) => l.checked_in_at).length;

  return (
    <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-2xl text-ink">Validar compras</h2>
          <p className="mt-1 max-w-[48ch] text-sm text-muted">
            Marque quem já pagou. O sistema gera o ingresso com QR Code para
            resgate por CPF e check-in na porta.
          </p>
          <p className="mt-3 text-xs text-muted">
            {confirmedCount} ingresso{confirmedCount === 1 ? "" : "s"} emitido
            {confirmedCount === 1 ? "" : "s"}
            {" · "}
            {checkedInCount} check-in{checkedInCount === 1 ? "" : "s"}
          </p>
        </div>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
          {(
            [
              ["all", "Todos"],
              ["pending", "Pendentes"],
              ["confirmed", "Com ingresso"],
              ["in", "Já entraram"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-11 shrink-0 rounded-full px-4 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase ${
                filter === key
                  ? "bg-pink text-shell"
                  : "border border-brown/20 text-muted hover:border-brown/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-2xl bg-pink-mist px-4 py-3 text-sm text-ink"
        >
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-8 flex items-center gap-2 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Carregando leads…
        </p>
      ) : filtered.length === 0 ? (
        <p className="mt-8 text-sm text-muted">Nenhuma lead neste filtro.</p>
      ) : (
        <>
          {/* Mobile: lista de cards */}
          <ul className="mt-6 space-y-3 md:hidden">
            {filtered.map((lead) => {
              const busy = busyId === lead.id;
              return (
                <li
                  key={lead.id}
                  className="rounded-2xl border border-brown/10 bg-cream/50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{lead.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {lead.email}
                      </p>
                    </div>
                    <LeadStatus lead={lead} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-muted">CPF</dt>
                      <dd className="mt-0.5 text-ink">{maskCpf(lead.cpf)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Ingresso</dt>
                      <dd className="mt-0.5 font-mono text-ink">
                        {lead.ticket_code ?? "—"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted">Look</dt>
                      <dd className="mt-0.5 text-ink">{lookSummary(lead)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4">
                    <LeadActions
                      lead={lead}
                      busy={busy}
                      onConfirm={() => void confirm(lead.id)}
                      onRevoke={() => void revoke(lead.id)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop: tabela */}
          <div className="mt-6 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead>
                <tr className="border-b border-brown/15 text-[0.625rem] tracking-[0.18em] text-muted uppercase">
                  <th className="py-3 pr-3 font-medium">Nome</th>
                  <th className="py-3 pr-3 font-medium">CPF</th>
                  <th className="py-3 pr-3 font-medium">Status</th>
                  <th className="py-3 pr-3 font-medium">Look</th>
                  <th className="py-3 pr-3 font-medium">Ingresso</th>
                  <th className="py-3 font-medium">Ação</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => {
                  const busy = busyId === lead.id;
                  return (
                    <tr key={lead.id} className="border-b border-brown/8">
                      <td className="py-3.5 pr-3">
                        <p className="font-medium text-ink">{lead.name}</p>
                        <p className="text-xs text-muted">{lead.email}</p>
                      </td>
                      <td className="py-3.5 pr-3 text-muted">
                        {maskCpf(lead.cpf)}
                      </td>
                      <td className="py-3.5 pr-3">
                        <LeadStatus lead={lead} />
                      </td>
                      <td className="py-3.5 pr-3 text-xs text-muted">
                        {lookSummary(lead)}
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-xs text-ink">
                        {lead.ticket_code ?? "—"}
                      </td>
                      <td className="py-3.5">
                        <LeadActions
                          lead={lead}
                          busy={busy}
                          onConfirm={() => void confirm(lead.id)}
                          onRevoke={() => void revoke(lead.id)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="mt-6 flex items-start gap-2 text-xs text-muted">
        <QrCode className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Após confirmar, a pessoa resgata o ingresso em{" "}
          <span className="text-ink">#resgate</span> com o CPF. No dia, use o
          check-in mobile para ler o QR.
        </span>
      </p>
    </section>
  );
}
