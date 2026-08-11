import { createServiceClient } from "@/lib/supabase/server";

export type LeadRow = {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string;
  birthdate: string | null;
  instagram: string | null;
  source: string;
  status: string;
};

export type AgeBucket = { label: string; count: number };
export type SourceBucket = { source: string; count: number };
export type DayBucket = { date: string; label: string; count: number };

/** Receita do checkout. Valores em reais. */
export type RevenueStats = {
  paid: number;
  pending: number;
  paidCount: number;
  pendingCount: number;
  byMethod: Array<{ method: "PIX" | "CREDIT_CARD"; count: number; total: number }>;
};

export type AdminStats = {
  total: number;
  withBirthdate: number;
  averageAge: number | null;
  ageBuckets: AgeBucket[];
  sources: SourceBucket[];
  byDay: DayBucket[];
  registrationOpen: boolean;
  revenue: RevenueStats;
  recent: Array<{
    id: string;
    name: string;
    email: string;
    created_at: string;
    source: string;
    age: number | null;
  }>;
};

function ageFromBirthdate(birthdate: string, now = new Date()) {
  const born = new Date(`${birthdate}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  let age = now.getFullYear() - born.getFullYear();
  const m = now.getMonth() - born.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < born.getDate())) age -= 1;
  if (age < 0 || age > 120) return null;
  return age;
}

function ageBucketLabel(age: number) {
  if (age < 25) return "18–24";
  if (age < 35) return "25–34";
  if (age < 45) return "35–44";
  return "45+";
}

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

function formatDayLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export async function getRegistrationOpen() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("app_config")
    .select("registration_open")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("[app_config]", error.message);
    return true;
  }
  return data?.registration_open ?? true;
}

export async function setRegistrationOpen(open: boolean) {
  const supabase = createServiceClient();
  const { error } = await supabase.from("app_config").upsert({
    id: 1,
    registration_open: open,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

/**
 * Receita a partir dos pedidos.
 *
 * "Pago" é só CONFIRMED/RECEIVED — o resto é expectativa, não dinheiro.
 * Estornado e chargeback ficam de fora dos dois lados.
 */
async function getRevenue(): Promise<RevenueStats> {
  const empty: RevenueStats = {
    paid: 0,
    pending: 0,
    paidCount: 0,
    pendingCount: 0,
    byMethod: [],
  };

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("orders")
    .select("billing_type, value, status");

  if (error) {
    // Antes da migration do checkout a tabela não existe: o painel segue
    // funcionando sem o bloco de receita.
    console.warn("[admin-stats] receita indisponível", error.message);
    return empty;
  }

  const methodTotals = new Map<string, { count: number; total: number }>();

  for (const row of data ?? []) {
    const order = row as { billing_type: string; value: number; status: string };
    const value = Number(order.value);
    const pago = order.status === "CONFIRMED" || order.status === "RECEIVED";

    if (pago) {
      empty.paid += value;
      empty.paidCount += 1;

      const current = methodTotals.get(order.billing_type) ?? {
        count: 0,
        total: 0,
      };
      methodTotals.set(order.billing_type, {
        count: current.count + 1,
        total: current.total + value,
      });
      continue;
    }

    if (order.status === "PENDING" || order.status === "AWAITING_RISK_ANALYSIS") {
      empty.pending += value;
      empty.pendingCount += 1;
    }
  }

  empty.byMethod = Array.from(methodTotals.entries())
    .map(([method, stats]) => ({
      method: method as "PIX" | "CREDIT_CARD",
      ...stats,
    }))
    .sort((a, b) => b.total - a.total);

  return empty;
}

export async function getAdminStats(): Promise<AdminStats> {
  const supabase = createServiceClient();

  const [leadsRes, configOpen, revenue] = await Promise.all([
    supabase
      .from("leads")
      .select("id, created_at, name, email, phone, birthdate, instagram, source, status")
      .order("created_at", { ascending: false }),
    getRegistrationOpen(),
    getRevenue(),
  ]);

  if (leadsRes.error) throw new Error(leadsRes.error.message);

  const leads = (leadsRes.data ?? []) as LeadRow[];
  const total = leads.length;

  const ages: number[] = [];
  const ageMap = new Map<string, number>([
    ["18–24", 0],
    ["25–34", 0],
    ["35–44", 0],
    ["45+", 0],
  ]);

  for (const lead of leads) {
    if (!lead.birthdate) continue;
    const age = ageFromBirthdate(lead.birthdate);
    if (age == null) continue;
    ages.push(age);
    const label = ageBucketLabel(age);
    ageMap.set(label, (ageMap.get(label) ?? 0) + 1);
  }

  const sourceMap = new Map<string, number>();
  for (const lead of leads) {
    const key = lead.source || "desconhecido";
    sourceMap.set(key, (sourceMap.get(key) ?? 0) + 1);
  }

  const days = 14;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const dayCounts = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayCounts.set(key, 0);
  }
  for (const lead of leads) {
    const key = dayKey(lead.created_at);
    if (dayCounts.has(key)) {
      dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
    }
  }

  const averageAge =
    ages.length > 0
      ? Math.round((ages.reduce((a, b) => a + b, 0) / ages.length) * 10) / 10
      : null;

  return {
    total,
    withBirthdate: ages.length,
    averageAge,
    ageBuckets: Array.from(ageMap.entries()).map(([label, count]) => ({
      label,
      count,
    })),
    sources: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    byDay: Array.from(dayCounts.entries()).map(([date, count]) => ({
      date,
      label: formatDayLabel(date),
      count,
    })),
    registrationOpen: configOpen,
    revenue,
    recent: leads.slice(0, 12).map((lead) => ({
      id: lead.id,
      name: lead.name,
      email: lead.email,
      created_at: lead.created_at,
      source: lead.source,
      age: lead.birthdate ? ageFromBirthdate(lead.birthdate) : null,
    })),
  };
}
