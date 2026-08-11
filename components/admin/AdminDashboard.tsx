"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Loader2,
  LogOut,
  QrCode,
  RefreshCw,
  Users,
} from "lucide-react";
import type { AdminStats } from "@/lib/admin-stats";
import { formatBRL } from "@/lib/pricing";
import AdminLeadsPanel from "@/components/admin/AdminLeadsPanel";
import Link from "next/link";

type Props = {
  initial: AdminStats | null;
};

function sourceLabel(source: string) {
  if (source === "landing-page") return "Landing page";
  if (source === "checkout") return "Checkout";
  return source;
}

export default function AdminDashboard({ initial }: Props) {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(initial);
  const [error, setError] = useState(
    initial ? "" : "Não foi possível carregar as métricas. Confira a migration de app_config.",
  );
  const [pending, startTransition] = useTransition();
  const [toggling, setToggling] = useState(false);

  const maxDay = useMemo(
    () => Math.max(1, ...(stats?.byDay.map((d) => d.count) ?? [1])),
    [stats],
  );

  const maxAge = useMemo(
    () => Math.max(1, ...(stats?.ageBuckets.map((d) => d.count) ?? [1])),
    [stats],
  );

  async function refresh() {
    setError("");
    try {
      const res = await fetch("/api/admin/stats", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = (await res.json()) as AdminStats & { message?: string };
      if (!res.ok) {
        setError(data.message ?? "Falha ao atualizar.");
        return;
      }
      setStats(data);
    } catch {
      setError("Falha de conexão ao atualizar.");
    }
  }

  async function toggleRegistration() {
    if (!stats) return;
    setToggling(true);
    setError("");
    const next = !stats.registrationOpen;
    try {
      const res = await fetch("/api/admin/registration", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationOpen: next }),
      });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setError(data.message ?? "Não foi possível alterar o formulário.");
        return;
      }
      setStats({ ...stats, registrationOpen: next });
    } catch {
      setError("Falha de conexão ao alterar o formulário.");
    } finally {
      setToggling(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="space-y-8 md:space-y-10">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-6">
        <div>
          <p className="eyebrow text-cappuccino">Body&amp;Fit Day Sunset</p>
          <h1 className="mt-3 font-display text-[clamp(1.85rem,6vw,3rem)] text-ink">
            Painel de interesses
          </h1>
          <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-muted">
            Totais, idade, origem e ritmo diário das leads capturadas na landing.
          </p>
        </div>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar md:flex-wrap md:overflow-visible">
          <Link
            href="/admin/checkin"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-pink px-5 py-3 text-xs font-semibold tracking-[0.14em] text-shell uppercase transition-colors hover:bg-pink-deep"
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            Check-in
          </Link>
          <button
            type="button"
            onClick={() => startTransition(() => void refresh())}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-brown/25 px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase transition-colors hover:border-brown/50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Atualizar
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-brown/25 px-5 py-3 text-xs font-semibold tracking-[0.14em] uppercase transition-colors hover:border-brown/50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sair
          </button>
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-pink-mist px-5 py-4 text-sm text-ink"
        >
          {error}
        </p>
      )}

      {stats && (
        <>
          {/* Toggle formulário */}
          <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between md:gap-6">
              <div>
                <p className="eyebrow text-cappuccino">Formulário da landing</p>
                <h2 className="mt-2 font-display text-2xl text-ink">
                  {stats.registrationOpen
                    ? "Inscrições abertas"
                    : "Inscrições fechadas"}
                </h2>
                <p className="mt-2 max-w-[42ch] text-sm text-muted">
                  {stats.registrationOpen
                    ? "Visitantes podem enviar interesse pelo site."
                    : "O formulário está oculto e a API recusa novos envios."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void toggleRegistration()}
                disabled={toggling}
                className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-7 py-4 text-xs font-semibold tracking-[0.14em] uppercase transition-colors disabled:opacity-60 sm:w-auto sm:min-w-[14rem] ${
                  stats.registrationOpen
                    ? "border border-brown/30 text-ink hover:bg-brown/5"
                    : "bg-pink text-shell hover:bg-pink-deep"
                }`}
              >
                {toggling ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                {stats.registrationOpen ? "Fechar formulário" : "Abrir formulário"}
              </button>
            </div>
          </section>

          {/* KPIs */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={<Users className="h-4 w-4" aria-hidden="true" />}
              label="Total de inscritos"
              value={String(stats.total)}
            />
            <StatCard
              label="Idade média"
              value={
                stats.averageAge != null ? String(stats.averageAge).replace(".", ",") : "—"
              }
              hint={
                stats.withBirthdate > 0
                  ? `com base em ${stats.withBirthdate} lead${stats.withBirthdate === 1 ? "" : "s"}`
                  : "sem datas de nascimento"
              }
            />
            <StatCard
              label="Origem principal"
              value={
                stats.sources[0]
                  ? sourceLabel(stats.sources[0].source)
                  : "—"
              }
              hint={
                stats.sources[0]
                  ? `${stats.sources[0].count} lead${stats.sources[0].count === 1 ? "" : "s"}`
                  : undefined
              }
            />
            <StatCard
              icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
              label="Hoje"
              value={String(stats.byDay.at(-1)?.count ?? 0)}
              hint="últimos registros do dia"
            />
          </section>

          {/* Receita do checkout */}
          <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
            <h2 className="font-display text-2xl text-ink">Receita</h2>
            <p className="mt-1 text-sm text-muted">
              Só entra em “recebido” o pagamento confirmado pelo Asaas.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-cream/60 p-5">
                <p className="text-[0.625rem] tracking-[0.18em] text-muted uppercase">
                  Recebido
                </p>
                <p className="mt-2 font-display text-3xl text-pink-deep">
                  {formatBRL(stats.revenue.paid)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {stats.revenue.paidCount} pagamento
                  {stats.revenue.paidCount === 1 ? "" : "s"}
                </p>
              </div>

              <div className="rounded-2xl bg-cream/60 p-5">
                <p className="text-[0.625rem] tracking-[0.18em] text-muted uppercase">
                  Aguardando
                </p>
                <p className="mt-2 font-display text-3xl text-ink">
                  {formatBRL(stats.revenue.pending)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {stats.revenue.pendingCount} pendente
                  {stats.revenue.pendingCount === 1 ? "" : "s"}
                </p>
              </div>
            </div>

            {stats.revenue.byMethod.length > 0 && (
              <ul className="mt-5 space-y-2 border-t border-brown/12 pt-4">
                {stats.revenue.byMethod.map((entry) => (
                  <li
                    key={entry.method}
                    className="flex items-baseline justify-between gap-3 text-sm"
                  >
                    <span className="text-muted">
                      {entry.method === "PIX" ? "PIX" : "Cartão de crédito"}
                      <span className="ml-2 text-xs opacity-70">
                        {entry.count}x
                      </span>
                    </span>
                    <span className="text-ink">{formatBRL(entry.total)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Idade */}
            <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
              <h2 className="font-display text-2xl text-ink">Idade</h2>
              <p className="mt-1 text-sm text-muted">
                Distribuição por faixa etária (quando informada).
              </p>
              <ul className="mt-8 space-y-4">
                {stats.ageBuckets.map((bucket) => (
                  <li key={bucket.label}>
                    <div className="mb-1.5 flex items-baseline justify-between text-sm">
                      <span className="text-ink">{bucket.label}</span>
                      <span className="text-muted">{bucket.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-sand">
                      <div
                        className="h-full rounded-full bg-pink"
                        style={{
                          width: `${(bucket.count / maxAge) * 100}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            {/* Origem */}
            <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
              <h2 className="font-display text-2xl text-ink">Origem do lead</h2>
              <p className="mt-1 text-sm text-muted">
                Canal de captura registrado em cada envio.
              </p>
              {stats.sources.length === 0 ? (
                <p className="mt-8 text-sm text-muted">Nenhum lead ainda.</p>
              ) : (
                <ul className="mt-8 space-y-4">
                  {stats.sources.map((item) => (
                    <li
                      key={item.source}
                      className="flex items-center justify-between border-b border-brown/10 pb-3"
                    >
                      <span className="text-ink">{sourceLabel(item.source)}</span>
                      <span className="font-display text-xl text-pink-deep">
                        {item.count}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Por dia */}
          <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
            <h2 className="font-display text-2xl text-ink">Inscritos por dia</h2>
            <p className="mt-1 text-sm text-muted">Últimos 14 dias.</p>

            <div className="-mx-1 mt-8 overflow-x-auto px-1 pb-1">
              <div className="flex h-48 min-w-[28rem] items-end gap-2 sm:min-w-0 sm:gap-3 md:w-full">
                {stats.byDay.map((day) => (
                  <div
                    key={day.date}
                    className="flex h-full min-w-7 flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-[0.6875rem] text-muted">{day.count}</span>
                    <div
                      className="w-full max-w-8 rounded-t-md bg-pink/90"
                      style={{
                        height: `${Math.max(4, (day.count / maxDay) * 100)}%`,
                      }}
                      title={`${day.label}: ${day.count}`}
                    />
                    <span className="text-[0.625rem] tracking-wide text-muted uppercase">
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-[1.5rem] bg-shell p-5 ring-1 ring-brown/12 sm:rounded-[1.75rem] sm:p-6 md:p-8">
            <h2 className="font-display text-2xl text-ink">Últimos interesses</h2>

            {/* Mobile cards */}
            <ul className="mt-5 space-y-3 md:hidden">
              {stats.recent.length === 0 ? (
                <li className="py-6 text-sm text-muted">
                  Nenhum interesse registrado ainda.
                </li>
              ) : (
                stats.recent.map((lead) => (
                  <li
                    key={lead.id}
                    className="rounded-2xl border border-brown/10 bg-cream/50 p-4"
                  >
                    <p className="font-medium text-ink">{lead.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {lead.email}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      <span>
                        Idade:{" "}
                        <span className="text-ink">
                          {lead.age != null ? lead.age : "—"}
                        </span>
                      </span>
                      <span>
                        Origem:{" "}
                        <span className="text-ink">
                          {sourceLabel(lead.source)}
                        </span>
                      </span>
                      <span>
                        {new Date(lead.created_at).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </li>
                ))
              )}
            </ul>

            <div className="mt-6 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-brown/15 text-[0.625rem] tracking-[0.18em] text-muted uppercase">
                    <th className="py-3 pr-4 font-medium">Nome</th>
                    <th className="py-3 pr-4 font-medium">E-mail</th>
                    <th className="py-3 pr-4 font-medium">Idade</th>
                    <th className="py-3 pr-4 font-medium">Origem</th>
                    <th className="py-3 font-medium">Quando</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-muted">
                        Nenhum interesse registrado ainda.
                      </td>
                    </tr>
                  ) : (
                    stats.recent.map((lead) => (
                      <tr
                        key={lead.id}
                        className="border-b border-brown/8 text-ink"
                      >
                        <td className="py-3.5 pr-4 font-medium">{lead.name}</td>
                        <td className="py-3.5 pr-4 text-muted">{lead.email}</td>
                        <td className="py-3.5 pr-4">
                          {lead.age != null ? lead.age : "—"}
                        </td>
                        <td className="py-3.5 pr-4">
                          {sourceLabel(lead.source)}
                        </td>
                        <td className="py-3.5 text-muted">
                          {new Date(lead.created_at).toLocaleString("pt-BR", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <AdminLeadsPanel />
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-[1.25rem] bg-shell p-4 ring-1 ring-brown/12 sm:rounded-[1.5rem] sm:p-5 md:p-6">
      <div className="flex items-center gap-2 text-cappuccino">
        {icon}
        <p className="text-[0.625rem] tracking-[0.2em] uppercase">{label}</p>
      </div>
      <p className="mt-3 font-display text-3xl text-ink md:text-4xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
