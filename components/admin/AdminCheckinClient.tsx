"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, ScanLine } from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";

type ResultState =
  | { kind: "idle" }
  | { kind: "ok"; name: string; code: string }
  | { kind: "error"; message: string; name?: string };

export default function AdminCheckinClient() {
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ResultState>({ kind: "idle" });
  const [cameraError, setCameraError] = useState("");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScan = useRef("");
  const processing = useRef(false);

  async function validateCode(raw: string) {
    if (processing.current) return;
    processing.current = true;
    setBusy(true);
    setResult({ kind: "idle" });

    try {
      const res = await fetch("/api/admin/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        lead?: { name?: string; ticket_code?: string; cpf?: string };
      };

      if (!res.ok || !data.ok) {
        setResult({
          kind: "error",
          message: data.message ?? "Ingresso inválido.",
          name: data.lead?.name,
        });
        return;
      }

      setResult({
        kind: "ok",
        name: data.lead?.name ?? "Convidada",
        code: data.lead?.ticket_code ?? "",
      });
    } catch {
      setResult({ kind: "error", message: "Falha de conexão." });
    } finally {
      setBusy(false);
      window.setTimeout(() => {
        processing.current = false;
        lastScan.current = "";
      }, 2500);
    }
  }

  useEffect(() => {
    const id = "bf-qr-reader";
    const scanner = new Html5Qrcode(id);
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 8, qrbox: { width: 240, height: 240 } },
        (decoded) => {
          if (decoded === lastScan.current) return;
          lastScan.current = decoded;
          void validateCode(decoded);
        },
        () => undefined,
      )
      .catch(() => {
        setCameraError(
          "Não foi possível abrir a câmera. Use o campo manual abaixo ou permita o acesso no navegador.",
        );
      });

    return () => {
      void scanner
        .stop()
        .catch(() => undefined)
        .finally(() => {
          try {
            scanner.clear();
          } catch {
            /* ignore */
          }
        });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-lg space-y-6 px-safe pt-[max(1.25rem,env(safe-area-inset-top))] pb-safe">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-muted"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Admin
        </Link>
        <p className="eyebrow text-cappuccino">Check-in</p>
      </div>

      <div>
        <h1 className="font-display text-[clamp(1.85rem,6vw,2.25rem)] text-ink">
          Validar ingresso
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Aponte a câmera para o QR do ingresso ou digite o código.
        </p>
      </div>

      <div className="overflow-hidden rounded-[1.25rem] bg-shell ring-1 ring-brown/15 sm:rounded-[1.5rem]">
        <div id="bf-qr-reader" className="min-h-[260px] w-full bg-cream sm:min-h-[280px]" />
        {cameraError && (
          <p className="border-t border-brown/10 px-4 py-3 text-sm text-muted">
            {cameraError}
          </p>
        )}
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (manual.trim()) void validateCode(manual.trim());
        }}
      >
        <label
          htmlFor="manual-code"
          className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase"
        >
          Código manual
        </label>
        <div className="flex gap-2">
          <input
            id="manual-code"
            value={manual}
            onChange={(e) => setManual(e.target.value.toUpperCase())}
            placeholder="BF-XXXX-XXXX"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="h-12 min-w-0 flex-1 rounded-xl border border-brown/18 bg-white px-4 font-mono text-base text-ink outline-none focus:border-pink"
          />
          <button
            type="submit"
            disabled={busy || !manual.trim()}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-pink px-5 text-xs font-semibold tracking-[0.12em] text-shell uppercase disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ScanLine className="h-4 w-4" aria-hidden="true" />
            )}
            OK
          </button>
        </div>
      </form>

      {result.kind === "ok" && (
        <div
          role="status"
          className="rounded-[1.5rem] bg-pink-mist p-5 text-center ring-1 ring-pink/30"
        >
          <CheckCircle2
            className="mx-auto h-8 w-8 text-pink-deep"
            aria-hidden="true"
          />
          <p className="mt-3 font-display text-2xl text-ink">Entrada liberada</p>
          <p className="mt-1 text-sm text-muted">{result.name}</p>
          <p className="mt-2 font-mono text-xs text-ink">{result.code}</p>
        </div>
      )}

      {result.kind === "error" && (
        <div
          role="alert"
          className="rounded-[1.5rem] bg-shell p-5 text-center ring-1 ring-brown/20"
        >
          <p className="font-display text-2xl text-ink">Atenção</p>
          <p className="mt-2 text-sm text-muted">{result.message}</p>
          {result.name && (
            <p className="mt-1 text-sm text-ink">{result.name}</p>
          )}
        </div>
      )}

      <p className="text-center text-[0.6875rem] text-muted">
        Dica: adicione esta página à tela inicial do celular para acesso rápido.
      </p>
    </div>
  );
}
