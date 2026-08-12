/**
 * CLIENTE ASAAS
 * ------------------------------------------------------------------
 * Único lugar do sistema que fala HTTP com o Asaas.
 *
 * SEGURANÇA: este módulo lê ASAAS_API_KEY, que dá acesso total à conta.
 * Nunca importe daqui em componente "use client" — só em Route Handler.
 *
 * A chave do Asaas começa com "$". O Next expande "$VAR" nos arquivos .env,
 * então ela precisa estar escapada como "\$aact_..." no .env. Fazemos a
 * limpeza defensiva em readKey() para o caso de alguém colar sem escapar.
 */

const TIMEOUT_MS = 20_000;
const USER_AGENT = "BodyFitDaySunset/1.0";

/** Erro do gateway com uma mensagem que pode ser exibida à compradora. */
export class AsaasError extends Error {
  status: number;
  code: string | null;
  userMessage: string;

  constructor(
    message: string,
    options: { status: number; code?: string | null; userMessage?: string },
  ) {
    super(message);
    this.name = "AsaasError";
    this.status = options.status;
    this.code = options.code ?? null;
    this.userMessage =
      options.userMessage ??
      "Não conseguimos processar o pagamento agora. Tente novamente em instantes.";
  }
}

export type AsaasPayment = {
  id: string;
  status: string;
  value: number;
  billingType: string;
  dueDate: string;
  invoiceUrl?: string;
  externalReference?: string | null;
};

export type AsaasPixQrCode = {
  encodedImage: string;
  payload: string;
  expirationDate: string;
};

export type CardInput = {
  holderName: string;
  number: string;
  expiryMonth: string;
  expiryYear: string;
  ccv: string;
};

export type CardHolderInput = {
  name: string;
  email: string;
  cpfCnpj: string;
  postalCode: string;
  addressNumber: string;
  addressComplement?: string | null;
  phone: string;
};

function readKey() {
  const raw = process.env.ASAAS_API_KEY ?? "";
  // Remove a barra de escape do .env e aspas acidentais.
  return raw.replace(/^\\/, "").replace(/^["']|["']$/g, "").trim();
}

function readBaseUrl() {
  return (process.env.ASAAS_API_URL ?? "https://api.asaas.com/v3").replace(
    /\/+$/,
    "",
  );
}

export function isAsaasConfigured() {
  return readKey().length > 0;
}

/**
 * Extrai a mensagem de erro do Asaas sem ecoar dado sensível.
 * As recusas do Asaas são propositalmente genéricas — repassamos como vêm
 * quando são seguras, e caímos num texto padrão quando não reconhecemos.
 */
function describeError(status: number, body: unknown): AsaasError {
  const errors =
    body && typeof body === "object" && "errors" in body
      ? (body as { errors?: Array<{ code?: string; description?: string }> })
          .errors
      : undefined;

  const first = errors?.[0];
  const description = first?.description?.trim();
  const code = first?.code ?? null;

  if (status === 401 || status === 403) {
    return new AsaasError(`Asaas rejeitou a autenticação (${status})`, {
      status,
      code,
      userMessage:
        "O meio de pagamento está indisponível no momento. Fale com a nossa equipe.",
    });
  }

  return new AsaasError(description ?? `Asaas respondeu ${status}`, {
    status,
    code,
    userMessage:
      description && description.length <= 180
        ? description
        : "Não conseguimos processar o pagamento agora. Tente novamente em instantes.",
  });
}

type RequestOptions = {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
};

async function asaasFetch<T>(
  path: string,
  { method = "GET", body }: RequestOptions = {},
): Promise<T> {
  const key = readKey();
  if (!key) {
    throw new AsaasError("ASAAS_API_KEY ausente", {
      status: 500,
      userMessage:
        "O pagamento pelo site ainda não está ativo. Fale com a nossa equipe.",
    });
  }

  let response: Response;
  try {
    response = await fetch(`${readBaseUrl()}${path}`, {
      method,
      headers: {
        access_token: key,
        "User-Agent": USER_AGENT,
        // GET com Content-Type e body vazio faz o Asaas devolver 403.
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new AsaasError(
      timedOut ? "Timeout ao falar com o Asaas" : "Falha de rede com o Asaas",
      {
        status: 504,
        userMessage:
          "O meio de pagamento demorou para responder. Confira em instantes antes de tentar de novo.",
      },
    );
  }

  const text = await response.text();
  const data = text ? safeParse(text) : null;

  if (!response.ok) {
    throw describeError(response.status, data);
  }

  return data as T;
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Chave PIX
// ---------------------------------------------------------------------------

/** Guarda apenas o "sim" — ver o comentário em hasPixKey(). */
let pixKeyCache: { at: number } | null = null;
const PIX_CACHE_MS = 5 * 60 * 1000;

/**
 * A conta tem chave PIX cadastrada?
 *
 * Sem chave, a cobrança PIX até é criada mas o QR Code volta vazio — a
 * compradora ficaria olhando para um quadrado em branco. O checkout usa
 * isso para esconder a opção em vez de oferecer um caminho que falha.
 *
 * Só o resultado positivo é cacheado. Cachear o "não" faria o PIX continuar
 * escondido por até 5 minutos depois de a chave ser cadastrada no painel —
 * tempo em que ninguém entende por que a opção não apareceu. O custo é uma
 * consulta por render enquanto a conta não tem chave, e ela some assim que
 * a chave existe.
 */
export async function hasPixKey(): Promise<boolean> {
  const now = Date.now();
  if (pixKeyCache && now - pixKeyCache.at < PIX_CACHE_MS) return true;

  if (!isAsaasConfigured()) return false;

  try {
    const data = await asaasFetch<{ data?: Array<{ status?: string }> }>(
      "/pix/addressKeys",
    );
    const active = (data?.data ?? []).some((key) => key.status === "ACTIVE");
    if (active) pixKeyCache = { at: now };
    return active;
  } catch (error) {
    console.error("[asaas] falha ao consultar chaves PIX", error);
    // Não cacheia a falha: a próxima tentativa consulta de novo.
    return false;
  }
}

// ---------------------------------------------------------------------------
// Clientes
// ---------------------------------------------------------------------------

/**
 * Devolve o customerId, reaproveitando o cadastro se o CPF já existir.
 * Criar em duplicidade é responsabilidade da integração evitar — por isso
 * a busca por cpfCnpj vem antes.
 */
export async function findOrCreateCustomer(input: {
  name: string;
  cpfCnpj: string;
  email: string;
  mobilePhone: string;
  externalReference: string;
}): Promise<string> {
  const found = await asaasFetch<{ data?: Array<{ id: string }> }>(
    `/customers?cpfCnpj=${encodeURIComponent(input.cpfCnpj)}&limit=1`,
  );

  const existing = found?.data?.[0]?.id;
  if (existing) return existing;

  const created = await asaasFetch<{ id: string }>("/customers", {
    method: "POST",
    body: {
      name: input.name,
      cpfCnpj: input.cpfCnpj,
      email: input.email,
      mobilePhone: input.mobilePhone,
      externalReference: input.externalReference,
      notificationDisabled: false,
    },
  });

  return created.id;
}

// ---------------------------------------------------------------------------
// Cobranças
// ---------------------------------------------------------------------------

/** Vencimento no formato exigido pelo Asaas, no fuso de Brasília. */
function dueDateToday(): string {
  const now = new Date();
  const brasilia = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return brasilia.toISOString().slice(0, 10);
}

export async function createPixPayment(input: {
  customerId: string;
  value: number;
  description: string;
  externalReference: string;
}): Promise<AsaasPayment> {
  return asaasFetch<AsaasPayment>("/payments", {
    method: "POST",
    body: {
      customer: input.customerId,
      billingType: "PIX",
      value: input.value,
      dueDate: dueDateToday(),
      description: input.description,
      externalReference: input.externalReference,
    },
  });
}

export async function getPixQrCode(paymentId: string): Promise<AsaasPixQrCode> {
  const data = await asaasFetch<Partial<AsaasPixQrCode>>(
    `/payments/${encodeURIComponent(paymentId)}/pixQrCode`,
  );

  if (!data?.encodedImage || !data?.payload) {
    throw new AsaasError("Asaas não devolveu o QR Code do PIX", {
      status: 502,
      userMessage:
        "Não conseguimos gerar o QR Code do PIX. Você pode concluir no cartão.",
    });
  }

  return {
    encodedImage: data.encodedImage,
    payload: data.payload,
    expirationDate: data.expirationDate ?? "",
  };
}

/**
 * Cria a cobrança no cartão. A autorização acontece nesta chamada:
 * o Asaas responde 200 se aprovou e 400 se recusou (sem salvar a cobrança).
 *
 * Nada do que entra aqui é logado ou persistido.
 */
export async function createCardPayment(input: {
  customerId: string;
  value: number;
  installmentCount: number;
  description: string;
  externalReference: string;
  card: CardInput;
  holder: CardHolderInput;
  remoteIp: string;
}): Promise<AsaasPayment> {
  const parcelado = input.installmentCount > 1;

  return asaasFetch<AsaasPayment>("/payments", {
    method: "POST",
    body: {
      customer: input.customerId,
      billingType: "CREDIT_CARD",
      value: input.value,
      dueDate: dueDateToday(),
      description: input.description,
      externalReference: input.externalReference,
      // Parcelado: mandamos o total e deixamos o Asaas dividir, para não
      // divergir do arredondamento deles.
      ...(parcelado
        ? { installmentCount: input.installmentCount, totalValue: input.value }
        : {}),
      creditCard: {
        holderName: input.card.holderName,
        number: input.card.number,
        expiryMonth: input.card.expiryMonth,
        expiryYear: input.card.expiryYear,
        ccv: input.card.ccv,
      },
      creditCardHolderInfo: {
        name: input.holder.name,
        email: input.holder.email,
        cpfCnpj: input.holder.cpfCnpj,
        postalCode: input.holder.postalCode,
        addressNumber: input.holder.addressNumber,
        addressComplement: input.holder.addressComplement || null,
        phone: input.holder.phone,
        mobilePhone: input.holder.phone,
      },
      // O Asaas recusa por suspeita de fraude se receber o IP do servidor.
      remoteIp: input.remoteIp,
    },
  });
}

export async function getPayment(paymentId: string): Promise<AsaasPayment> {
  return asaasFetch<AsaasPayment>(
    `/payments/${encodeURIComponent(paymentId)}`,
  );
}

/**
 * Usado na recuperação de timeout: antes de recriar uma cobrança, procura
 * pela referência para não cobrar a mesma pessoa duas vezes.
 */
export async function findPaymentByExternalReference(
  reference: string,
): Promise<AsaasPayment | null> {
  const data = await asaasFetch<{ data?: AsaasPayment[] }>(
    `/payments?externalReference=${encodeURIComponent(reference)}&limit=1`,
  );
  return data?.data?.[0] ?? null;
}

/** Cancela a cobrança — usado quando a gravação local falha após cobrar. */
export async function cancelPayment(paymentId: string): Promise<void> {
  await asaasFetch(`/payments/${encodeURIComponent(paymentId)}`, {
    method: "DELETE",
  });
}
