"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Check,
  Loader2,
  Pencil,
  QrCode,
  RotateCcw,
  Ticket,
  Trash2,
} from "lucide-react";
import { maskCpf } from "@/lib/utils";
import AdminLeadEditor from "@/components/admin/AdminLeadEditor";

type Payment = {
  billing_type: "PIX" | "CREDIT_CARD";
  installment_count: number;
  value: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  coupon_code: string | null;
  discount_value: number;
};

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
  birthdate: string | null;
  instagram: string | null;
  look_intent?: string | null;
  color_intent?: string | null;
  payment?: Payment | null;
};

type Sort = "arrival" | "recent";

/** Rótulos dos status de pagamento vindos do Asaas. */
const PAYMENT_LABELS: Record<string, string> = {
  PENDING: "Aguardando",
  AWAITING_RISK_ANALYSIS: "Em análise",
  CONFIRMED: "Pago",
  RECEIVED: "Pago",
  OVERDUE: "Expirado",
  REFUNDED: "Estornado",
  CHARGEBACK: "Chargeback",
  FAILED: "Falhou",
};

/** "Cartão 3x · R$ 499,00" — ou "—" para inscrição sem checkout. */
function PaymentCell({ payment }: { payment?: Payment | null }) {
  if (!payment) return <span className="text-muted">—</span>;

  const pago = payment.status === "CONFIRMED" || payment.status === "RECEIVED";
  const problema = ["REFUNDED", "CHARGEBACK", "FAILED"].includes(payment.status);

  const method =
    payment.billing_type === "PIX"
      ? "PIX"
      : payment.installment_count > 1
        ? `Cartão ${payment.installment_count}x`
        : "Cartão";

  return (
    <span className="flex flex-col gap-0.5">
      <span className={pago ? "text-ink" : problema ? "text-pink-deep" : "text-muted"}>
        {PAYMENT_LABELS[payment.status] ?? payment.status}
      </span>
      <span className="text-xs text-muted">
        {method} ·{" "}
        {payment.value.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        })}
      </span>
      {payment.coupon_code && (
        <span className="text-xs text-pink-deep">
          cupom {payment.coupon_code} (−
          {payment.discount_value.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}
          )
        </span>
      )}
    </span>
  );
}

/** "Macacão Flare Bellagio · Amêndoa" ou "—" enquanto não informado. */
function lookSummary(lead: Lead) {
  const parts = [lead.look_intent, lead.color_intent].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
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

function IconButton({
  label,
  onClick,
  disabled,
  tone = "neutral",
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: "neutral" | "danger";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
        tone === "danger"
          ? "border-brown/20 text-muted hover:border-pink-deep hover:text-pink-deep"
          : "border-brown/20 text-muted hover:border-brown/50 hover:text-ink"
      }`}
    >
      {children}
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

/** Confirmação obrigatória — excluir apaga também o ingresso já emitido. */
function DeleteDialog({
  lead,
  busy,
  onCancel,
  onConfirm,
}: {
  lead: Lead;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-70 flex items-center justify-center bg-ink/45 p-5 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        className="w-full max-w-md rounded-[1.75rem] bg-shell p-6 sm:p-7"
      >
        <p className="eyebrow text-cappuccino">Excluir inscrição</p>
        <h3 id="delete-title" className="mt-2 font-display text-2xl text-ink">
          {lead.name}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Os dados saem do banco em definitivo
          {lead.ticket_code ? ", junto com o ingresso já emitido" : ""}. Não dá
          para desfazer.
        </p>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-brown/25 px-6 py-3 text-xs font-semibold tracking-[0.12em] text-muted uppercase transition-colors hover:border-brown/50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-pink-deep px-7 py-3 text-xs font-semibold tracking-[0.12em] text-shell uppercase transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            Excluir
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminLeadsPanel() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed" | "in">(
    "all",
  );
  const [sort, setSort] = useState<Sort>("arrival");
  const [editing, setEditing] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState<Lead | null>(null);

  function goToLogin() {
    router.replace("/admin/login");
  }

  async function load() {
    setError("");
    try {
      const res = await fetch("/api/admin/leads", { cache: "no-store" });
      if (res.status === 401) {
        goToLogin();
        return;
      }
      const data = (await res.json()) as { leads?: Lead[]; message?: string };
      if (!res.ok) {
        setError(data.message ?? "Falha ao carregar inscrições.");
        return;
      }
      setLeads(data.leads ?? []);
    } catch {
      setError("Falha de conexão ao carregar inscrições.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Nº de chegada: 1 = primeira pessoa a se inscrever. Calculado sobre a
     lista inteira, então não muda quando o filtro ou a ordem mudam. */
  const arrivalById = useMemo(() => {
    const map = new Map<string, number>();
    [...leads]
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      )
      .forEach((lead, index) => map.set(lead.id, index + 1));
    return map;
  }, [leads]);

  async function act(id: string, action: "confirm" | "revoke") {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.status === 401) {
        goToLogin();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "Não foi possível concluir a ação.");
        return;
      }
      await load();
    } catch {
      setError("Falha de conexão.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(lead: Lead) {
    setBusyId(lead.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        goToLogin();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "Não foi possível excluir.");
        return;
      }
      setDeleting(null);
      await load();
    } catch {
      setError("Falha de conexão ao excluir.");
    } finally {
      setBusyId(null);
    }
  }

  const visible = useMemo(() => {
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

    return filtered.sort((a, b) => {
      const diff =
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sort === "arrival" ? diff : -diff;
    });
  }, [leads, filter, sort]);

  const confirmedCount = leads.filter((l) => l.status === "confirmed").length;
  const checkedInCount = leads.filter((l) => l.checked_in_at).length;

  return (
    <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-2xl text-ink">Inscrições</h2>
          <p className="mt-1 max-w-[48ch] text-sm text-muted">
            Ordem de chegada, edição dos dados e validação de compra. O sistema
            gera o ingresso com QR Code para resgate por CPF.
          </p>
          <p className="mt-3 text-xs text-muted">
            {leads.length} inscrita{leads.length === 1 ? "" : "s"}
            {" · "}
            {confirmedCount} ingresso{confirmedCount === 1 ? "" : "s"} emitido
            {confirmedCount === 1 ? "" : "s"}
            {" · "}
            {checkedInCount} check-in{checkedInCount === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex flex-col gap-2">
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

          <button
            type="button"
            onClick={() =>
              setSort((s) => (s === "arrival" ? "recent" : "arrival"))
            }
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-brown/20 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-muted uppercase transition-colors hover:border-brown/45 md:self-end"
          >
            {sort === "arrival" ? (
              <ArrowUpNarrowWide className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ArrowDownWideNarrow className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {sort === "arrival" ? "Ordem de chegada" : "Mais recentes"}
          </button>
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
          Carregando inscrições…
        </p>
      ) : visible.length === 0 ? (
        <p className="mt-8 text-sm text-muted">Nenhuma inscrição neste filtro.</p>
      ) : (
        <>
          {/* Mobile: lista de cards */}
          <ul className="mt-6 space-y-3 md:hidden">
            {visible.map((lead) => {
              const busy = busyId === lead.id;
              return (
                <li
                  key={lead.id}
                  className="rounded-2xl border border-brown/10 bg-cream/50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="mt-0.5 inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-pink/15 px-1.5 font-display text-[0.8125rem] text-pink-deep">
                        {arrivalById.get(lead.id)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">
                          {lead.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {lead.email}
                        </p>
                      </div>
                    </div>
                    <LeadStatus lead={lead} />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-muted">CPF</dt>
                      <dd className="mt-0.5 text-ink">{maskCpf(lead.cpf)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Inscrição</dt>
                      <dd className="mt-0.5 text-ink">
                        {formatDateTime(lead.created_at)}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted">Look</dt>
                      <dd className="mt-0.5 text-ink">{lookSummary(lead)}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted">Pagamento</dt>
                      <dd className="mt-0.5">
                        <PaymentCell payment={lead.payment} />
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted">Ingresso</dt>
                      <dd className="mt-0.5 font-mono text-ink">
                        {lead.ticket_code ?? "—"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-center gap-2">
                    <div className="flex-1">
                      <LeadActions
                        lead={lead}
                        busy={busy}
                        onConfirm={() => void act(lead.id, "confirm")}
                        onRevoke={() => void act(lead.id, "revoke")}
                      />
                    </div>
                    <IconButton
                      label={`Editar ${lead.name}`}
                      onClick={() => setEditing(lead)}
                      disabled={busy}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Excluir ${lead.name}`}
                      onClick={() => setDeleting(lead)}
                      disabled={busy}
                      tone="danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop: tabela */}
          <div className="mt-6 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[58rem] text-left text-sm">
              <thead>
                <tr className="border-b border-brown/15 text-[0.625rem] tracking-[0.18em] text-muted uppercase">
                  <th className="py-3 pr-3 font-medium">#</th>
                  <th className="py-3 pr-3 font-medium">Nome</th>
                  <th className="py-3 pr-3 font-medium">CPF</th>
                  <th className="py-3 pr-3 font-medium">Inscrição</th>
                  <th className="py-3 pr-3 font-medium">Status</th>
                  <th className="py-3 pr-3 font-medium">Pagamento</th>
                  <th className="py-3 pr-3 font-medium">Look</th>
                  <th className="py-3 pr-3 font-medium">Ingresso</th>
                  <th className="py-3 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((lead) => {
                  const busy = busyId === lead.id;
                  return (
                    <tr key={lead.id} className="border-b border-brown/8">
                      <td className="py-3.5 pr-3">
                        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-pink/15 px-1.5 font-display text-[0.8125rem] text-pink-deep">
                          {arrivalById.get(lead.id)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-medium text-ink">{lead.name}</p>
                        <p className="text-xs text-muted">{lead.email}</p>
                      </td>
                      <td className="py-3.5 pr-3 text-muted">
                        {maskCpf(lead.cpf)}
                      </td>
                      <td className="py-3.5 pr-3 text-xs text-muted">
                        {formatDateTime(lead.created_at)}
                      </td>
                      <td className="py-3.5 pr-3">
                        <LeadStatus lead={lead} />
                      </td>
                      <td className="py-3.5 pr-3 text-sm">
                        <PaymentCell payment={lead.payment} />
                      </td>
                      <td className="py-3.5 pr-3 text-xs text-muted">
                        {lookSummary(lead)}
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-xs text-ink">
                        {lead.ticket_code ?? "—"}
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <LeadActions
                            lead={lead}
                            busy={busy}
                            onConfirm={() => void act(lead.id, "confirm")}
                            onRevoke={() => void act(lead.id, "revoke")}
                          />
                          <IconButton
                            label={`Editar ${lead.name}`}
                            onClick={() => setEditing(lead)}
                            disabled={busy}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </IconButton>
                          <IconButton
                            label={`Excluir ${lead.name}`}
                            onClick={() => setDeleting(lead)}
                            disabled={busy}
                            tone="danger"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </IconButton>
                        </div>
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
          Após confirmar, a pessoa resgata o convite em{" "}
          <span className="text-ink">#resgate</span> com o CPF. No dia, use o
          check-in mobile para ler o QR.
        </span>
      </p>

      {editing && (
        <AdminLeadEditor
          lead={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
          onUnauthorized={goToLogin}
        />
      )}

      {deleting && (
        <DeleteDialog
          lead={deleting}
          busy={busyId === deleting.id}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void remove(deleting)}
        />
      )}
    </section>
  );
}
