/**
 * DIAGNÓSTICO DO PIX
 * ------------------------------------------------------------------
 * Roda com: npm run check:pix
 *
 * Responde a pergunta que decide se o checkout mostra o PIX: a conta do
 * Asaas tem chave cadastrada? Usa as MESMAS funções que a página
 * `/inscricao` chama, então o veredito aqui é o que a compradora vê.
 *
 * Faz rede (consulta o Asaas) e não altera nada na conta.
 */

import { hasPixKey, isAsaasConfigured } from "@/lib/asaas";
import { checkoutPricing } from "@/content/checkout";
import { formatBRL, installmentOptions } from "@/lib/pricing";

const ok = (text: string) => `\x1b[32m✓\x1b[0m ${text}`;
const fail = (text: string) => `\x1b[31m✗\x1b[0m ${text}`;
const dim = (text: string) => `\x1b[2m${text}\x1b[0m`;

console.log("\nPREÇOS CONFIGURADOS");
console.log(`  PIX ................ ${formatBRL(checkoutPricing.pix)}`);
console.log(`  Cartão ............. ${formatBRL(checkoutPricing.creditCard)}`);
for (const option of installmentOptions()) {
  console.log(dim(`    ${option.count}x ............... ${option.label}`));
}

console.log("\nMEIO DE PAGAMENTO");

if (!isAsaasConfigured()) {
  console.log(fail("ASAAS_API_KEY ausente — o checkout inteiro responde 503."));
  console.log(
    dim("    A chave começa com \"$\": escape como \\$aact_... no .env.local."),
  );
  process.exit(1);
}

console.log(ok("ASAAS_API_KEY presente"));

const pix = await hasPixKey();

if (pix) {
  console.log(ok("Chave PIX ativa na conta — o PIX aparece no checkout."));
} else {
  console.log(fail("Nenhuma chave PIX ativa — o checkout mostra só o cartão."));
  console.log(
    dim("    Cadastre em Asaas › PIX › Minhas chaves. Depende da conta"),
  );
  console.log(
    dim("    bancária aprovada (Asaas › Minha conta › Dados bancários)."),
  );
}

console.log("");
process.exit(pix ? 0 : 1);
