/**
 * VERIFICAÇÃO DO CHECKOUT
 * ------------------------------------------------------------------
 * Roda com: npm run test:checkout
 *
 * Cobre a lógica pura que decide QUANTO cobrar e o que é dado válido —
 * exatamente onde um erro custa dinheiro ou deixa alguém sem ingresso.
 * Não faz rede: nenhuma chamada ao Asaas ou ao Supabase.
 */

import assert from "node:assert/strict";
import test from "node:test";

import { checkoutPricing } from "@/content/checkout";
import {
  applyDiscount,
  formatBRL,
  installmentOptions,
  MIN_CHARGE_VALUE,
  priceFor,
  resolveCharge,
} from "@/lib/pricing";
import { normalizeCouponCode } from "@/lib/coupons";
import { isValidCpf, isValidEmail, isValidPhone, maskCpf } from "@/lib/utils";

test("cada método cobra o valor da tabela do servidor", () => {
  assert.equal(priceFor("PIX"), checkoutPricing.pix);
  assert.equal(priceFor("CREDIT_CARD"), checkoutPricing.creditCard);
  // Hoje os dois métodos custam o mesmo. Se um dia voltarem a divergir,
  // as igualdades acima continuam valendo — é a tabela que manda.
  assert.ok(checkoutPricing.pix > 0 && checkoutPricing.creditCard > 0);
});

test("o parcelamento máximo oferecido é o configurado", () => {
  const options = installmentOptions();
  assert.equal(options.length, checkoutPricing.maxInstallments);
  assert.equal(options.at(-1)?.count, checkoutPricing.maxInstallments);
});

test("cada parcelamento soma exatamente o total — nunca cobra centavo a mais", () => {
  for (const option of installmentOptions()) {
    const parcelasSeguintes = (option.count - 1) * Math.round(option.each * 100);
    const somaCents = Math.round(option.first * 100) + parcelasSeguintes;

    assert.equal(
      somaCents,
      Math.round(checkoutPricing.creditCard * 100),
      `${option.count}x não soma o total`,
    );
  }
});

test("resolveCharge devolve o valor do servidor, ignorando qualquer preço do cliente", () => {
  const pix = resolveCharge("PIX", 1);
  assert.equal(pix.value, checkoutPricing.pix);
  assert.equal(pix.installmentCount, 1);
  assert.equal(pix.installmentValue, null);
  assert.equal(pix.discountValue, 0);

  const cartao = resolveCharge("CREDIT_CARD", 3);
  assert.equal(cartao.value, checkoutPricing.creditCard);
  assert.equal(cartao.installmentCount, 3);
});

test("resolveCharge recusa combinações inválidas em vez de cobrar errado", () => {
  assert.throws(() => resolveCharge("PIX", 3), /não pode ser parcelado/);
  assert.throws(() => resolveCharge("CREDIT_CARD", 0), /Parcelamento inválido/);
  assert.throws(
    () => resolveCharge("CREDIT_CARD", checkoutPricing.maxInstallments + 1),
    /Parcelamento inválido/,
  );
  assert.throws(() => resolveCharge("CREDIT_CARD", 1.5), /Parcelamento inválido/);
  // @ts-expect-error — método inexistente precisa falhar, não virar cobrança
  assert.throws(() => resolveCharge("BOLETO", 1), /Método de pagamento inválido/);
});

test("formatBRL usa o formato brasileiro", () => {
  //   é o espaço não-quebrável que o Intl insere depois de "R$"
  assert.equal(formatBRL(449).replace(/ /g, " "), "R$ 449,00");
  assert.equal(formatBRL(149.66).replace(/ /g, " "), "R$ 149,66");
});

test("449,00 em 3x é 149,68 + 149,66 + 149,66", () => {
  const tres = installmentOptions(449).find((option) => option.count === 3);

  assert.ok(tres, "3x precisa estar disponível");
  assert.equal(tres.first, 149.68, "os centavos do resíduo vão na primeira parcela");
  assert.equal(tres.each, 149.66);
  assert.equal(tres.total, 449);
});

test("CPF inválido é rejeitado antes de virar cobrança", () => {
  assert.equal(isValidCpf("111.111.111-11"), false, "repetido");
  assert.equal(isValidCpf("123.456.789-00"), false, "dígito errado");
  assert.equal(isValidCpf("529.982.247-25"), true, "válido");
  assert.equal(isValidCpf(""), false);
});

test("e-mail e telefone seguem as regras do formulário", () => {
  assert.equal(isValidEmail("alguem@exemplo.com.br"), true);
  assert.equal(isValidEmail("sem-arroba"), false);
  assert.equal(isValidPhone("(61) 99991-8243"), true);
  assert.equal(isValidPhone("619999"), false);
});

test("máscara de CPF não deixa passar mais de 11 dígitos", () => {
  assert.equal(maskCpf("52998224725"), "529.982.247-25");
  assert.equal(maskCpf("529982247259999"), "529.982.247-25");
});

// ---------------------------------------------------------------------------
// Cupons
// ---------------------------------------------------------------------------

test("95% de desconto deixa a compradora pagando 5% do valor", () => {
  const pix = applyDiscount(449, 95);
  assert.equal(pix.final, 22.45);
  assert.equal(pix.discount, 426.55);
  assert.equal(pix.final + pix.discount, 449, "as partes somam o total");

  // Valor com centavo quebrado: o arredondamento não pode criar nem sumir centavo.
  const quebrado = applyDiscount(99.99, 30);
  assert.equal(quebrado.final + quebrado.discount, 99.99);
});

test("desconto de 100% seria recusado por ficar abaixo do mínimo do gateway", () => {
  assert.throws(
    () => resolveCharge("PIX", 1, { code: "TUDO", percent: 100 }),
    /abaixo do mínimo/,
  );
});

test("desconto que derruba abaixo do mínimo do Asaas é recusado", () => {
  // 99% de 449 = R$ 4,49, abaixo do piso de R$ 5,00.
  assert.throws(
    () => resolveCharge("PIX", 1, { code: "QUASE", percent: 99 }),
    /abaixo do mínimo/,
  );
  assert.ok(MIN_CHARGE_VALUE > 0);
});

test("resolveCharge com cupom devolve valor final, original e abatimento", () => {
  const charge = resolveCharge("PIX", 1, { code: "DANIELXP", percent: 95 });

  assert.equal(charge.value, 22.45, "é isso que vai para o Asaas");
  assert.equal(charge.originalValue, 449);
  assert.equal(charge.discountValue, 426.55);
  assert.equal(charge.couponCode, "DANIELXP");
});

test("sem cupom, nada muda no valor", () => {
  const charge = resolveCharge("CREDIT_CARD", 3, null);
  assert.equal(charge.value, checkoutPricing.creditCard);
  assert.equal(charge.discountValue, 0);
  assert.equal(charge.couponCode, null);
});

test("parcelas com cupom somam o valor com desconto, não o cheio", () => {
  const comDesconto = applyDiscount(checkoutPricing.creditCard, 95).final;

  for (const option of installmentOptions(comDesconto)) {
    const soma =
      Math.round(option.first * 100) +
      (option.count - 1) * Math.round(option.each * 100);
    assert.equal(soma, Math.round(comDesconto * 100), `${option.count}x`);
  }
});

test("código do cupom é normalizado antes de comparar", () => {
  assert.equal(normalizeCouponCode("  danielxp "), "DANIELXP");
  assert.equal(normalizeCouponCode("Daniel XP"), "DANIELXP");
  assert.equal(normalizeCouponCode(""), "");
});
