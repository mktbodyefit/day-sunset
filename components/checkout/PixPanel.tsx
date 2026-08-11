"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBRL } from "@/lib/pricing";

/**
 * PAINEL DO PIX
 * ------------------------------------------------------------------
 * Mostra o QR, o copia-e-cola e espera o pagamento cair.
 *
 * O polling existe porque webhook atrasa. Ele para sozinho ao confirmar,
 * ao expirar ou depois de 15 minutos — aba esquecida não fica batendo na
 * API para sempre.
 */

const POLL_INTERVAL_MS = 3_000;
const POLL_TIMEOUT_MS = 15 * 60 * 1000;

export type PixData = {
  orderId: string;
  value: number;
  encodedImage: string;
  payload: string;
  expirationDate: string;
};

type Props = {
  pix: PixData;
  onPaid: () => void;
  onExpired: () => void;
  onRestart: () => void;
};

function useCountdown(expiration: string) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!expiration) {
      setRemaining(null);
      return;
    }

    const target = new Date(expiration).getTime();
    if (Number.isNaN(target)) {
      setRemaining(null);
      return;
    }

    const tick = () => setRemaining(Math.max(0, target - Date.now()));
    tick();

    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiration]);

  return remaining;
}

function formatRemaining(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function PixPanel({
  pix,
  onPaid,
  onExpired,
  onRestart,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [expired, setExpired] = useState(false);
  const remaining = useCountdown(pix.expirationDate);

  // Refs para que o efeito de polling não reinicie a cada render.
  const onPaidRef = useRef(onPaid);
  const onExpiredRef = useRef(onExpired);
  onPaidRef.current = onPaid;
  onExpiredRef.current = onExpired;

  useEffect(() => {
    let active = true;
    const startedAt = Date.now();

    async function check() {
      try {
        const response = await fetch(
          `/api/checkout/status?orderId=${encodeURIComponent(pix.orderId)}`,
          { cache: "no-store" },
        );
        if (!response.ok) return;

        const data = (await response.json()) as {
          status?: string;
          ticketCode?: string | null;
        };

        if (!active) return;

        if (data.status === "PAID" && data.ticketCode) {
          onPaidRef.current();
          return;
        }

        if (data.status === "OVERDUE" || data.status === "FAILED") {
          setExpired(true);
          onExpiredRef.current();
        }
      } catch {
        // Falha de rede momentânea: a próxima rodada tenta de novo.
      }
    }

    const id = setInterval(() => {
      if (!active) return;
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        clearInterval(id);
        setExpired(true);
        onExpiredRef.current();
        return;
      }
      void check();
    }, POLL_INTERVAL_MS);

    void check();

    return () => {
      active = false;
      clearInterval(id);
    };
  }, [pix.orderId]);

  useEffect(() => {
    if (remaining !== null && remaining <= 0) setExpired(true);
  }, [remaining]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(pix.payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Sem permissão de clipboard: o código continua visível para seleção.
    }
  }

  if (expired) {
    return (
      <div className="mt-6 rounded-2xl bg-pink-mist/60 p-6 text-center" role="alert">
        <p className="font-display text-[1.25rem] text-ink">
          O tempo do PIX acabou
        </p>
        <p className="mx-auto mt-2 max-w-[38ch] text-[0.875rem] leading-relaxed text-muted">
          Ninguém foi cobrado. Gere um novo código para continuar — sua vaga
          ainda não está reservada.
        </p>
        <button
          type="button"
          onClick={onRestart}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-pink px-6 py-3 text-[0.8125rem] font-semibold tracking-[0.14em] text-shell uppercase transition-colors hover:bg-pink-deep"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Gerar novo PIX
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="rounded-2xl bg-white p-6 ring-1 ring-brown/12">
        <div className="flex flex-col items-center">
          {/* O QR vem como base64 do Asaas — img nativa, sem otimizador. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/png;base64,${pix.encodedImage}`}
            alt="QR Code para pagamento via PIX"
            className="h-56 w-56 rounded-xl"
          />

          <p className="mt-4 text-center font-display text-[1.5rem] text-pink-deep">
            {formatBRL(pix.value)}
          </p>

          {remaining !== null && remaining > 0 && (
            <p className="mt-1 text-[0.8125rem] text-muted" aria-live="off">
              Expira em{" "}
              <span className="font-medium text-ink tabular-nums">
                {formatRemaining(remaining)}
              </span>
            </p>
          )}
        </div>

        <div className="mt-6 border-t border-brown/12 pt-5">
          <p className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase">
            Ou use o PIX copia e cola
          </p>

          <p className="mt-2.5 max-h-20 overflow-y-auto rounded-xl bg-cream p-3 font-mono text-[0.6875rem] leading-relaxed break-all text-muted">
            {pix.payload}
          </p>

          <button
            type="button"
            onClick={copy}
            className={cn(
              "mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5",
              "text-[0.8125rem] font-semibold tracking-[0.14em] uppercase transition-colors",
              copied
                ? "bg-pink-mist text-pink-deep"
                : "bg-ink text-shell hover:bg-ink/90",
            )}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Código copiado
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copiar código PIX
              </>
            )}
          </button>
        </div>
      </div>

      <p
        className="mt-5 flex items-center justify-center gap-2.5 text-[0.875rem] text-muted"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="h-4 w-4 animate-spin text-pink" aria-hidden="true" />
        Aguardando a confirmação do pagamento
      </p>
      <p className="mx-auto mt-2 max-w-[42ch] text-center text-[0.75rem] leading-relaxed text-muted/80">
        Pode deixar esta página aberta. Assim que o PIX cair, seu ingresso
        aparece aqui automaticamente.
      </p>
    </div>
  );
}
