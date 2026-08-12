# Body&Fit Day Sunset

Landing page do evento **Body&Fit Day Sunset** (Brasília, 23 de agosto).

## Stack

- Next.js 16 (App Router) · React 19 · TypeScript
- Tailwind CSS v4 · GSAP + ScrollTrigger

## Desenvolvimento

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Conteúdo editável

Tudo que a equipe altera no dia a dia fica em `content/`:

| Arquivo | Responsabilidade |
|---------|------------------|
| `content/event.ts` | Nome, data, local, preço, WhatsApp, Instagram, modo de inscrição |
| `content/schedule.ts` | Programação (`scheduleValidated` libera os horários) |
| `content/faq.ts` | Perguntas frequentes |
| `content/partners.ts` | Marcas parceiras (seção some se a lista estiver vazia) |
| `content/ticket.ts` | Inclusões e frases de reforço |
| `content/venue.ts` / `experience.ts` / `audience.ts` | Textos das seções |

Campos vazios (`""`) são tratados como “ainda não divulgado” — a interface se adapta sozinha.

### Inscrição e pagamento

Em `content/event.ts`:

- `registrationMode: "form"` — checkout transparente na própria página (`/inscricao`)
- `registrationMode: "external"` + `ticketUrl` — CTAs abrem checkout externo (Sympla, Hotmart, etc.)

Os valores cobrados ficam em `content/checkout.ts`:

| Campo | Hoje | Uso |
|-------|------|-----|
| `checkoutPricing.pix` | R$ 349,00 | Valor à vista no PIX |
| `checkoutPricing.creditCard` | R$ 349,00 | Valor no cartão |
| `checkoutPricing.maxInstallments` | 3 | Parcelas sem juros |

Os dois métodos custam o mesmo: R$ 349,00 no PIX ou em até 3x sem juros no
cartão (3x de R$ 116,34 + 2x R$ 116,33 — o resíduo de centavos vai na primeira
parcela, então a soma bate exata).

Ao mudar esses valores, atualize também `ticketPrice`, `ticketPriceOriginal` e
`ticketInstallments` em `content/event.ts`, que são o preço e a frase exibidos
nos CTAs da landing.

### Checkout transparente (Asaas)

Quem paga confirma a vaga na hora: o ingresso com QR Code é emitido
automaticamente quando o Asaas confirma o pagamento. A confirmação manual no
`/admin` continua existindo para venda presencial.

**1. Rodar a migration** `supabase/migrations/20260810000000_checkout_asaas.sql`
no SQL Editor do Supabase. Ela cria `orders` e `asaas_webhook_events`.

**2. Preencher as variáveis** do bloco Asaas no `.env.local` (veja o aviso sobre
o `\$` na chave em `.env.example`).

**3. Configurar o webhook** em Integrações › Webhooks no painel do Asaas, **depois
que a rota estiver publicada** — o Asaas testa a URL ao salvar e desativa a fila
se receber erro:

| Campo | Valor |
|-------|-------|
| URL | `https://day-sunset.vercel.app/api/asaas/webhook` |
| Versão da API | v3 |
| Tipo de envio | Sequencial |
| Fila de sincronização | Ativada |
| Token de autenticação | o mesmo valor de `ASAAS_WEBHOOK_TOKEN` |

Eventos a marcar, em *Cobranças*: `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`,
`PAYMENT_OVERDUE`, `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED` e
`PAYMENT_DELETED`.

**PIX exige chave cadastrada na conta Asaas.** Sem ela o QR Code volta vazio, e
por isso o checkout esconde a opção PIX automaticamente e oferece só o cartão. A
chave PIX, por sua vez, depende da conta bancária aprovada no painel do Asaas
(*Minha conta › Dados bancários*); com ela aprovada, cadastre em *PIX › Minhas
chaves*.

Para saber se o PIX já vai aparecer no checkout, rode:

```bash
npm run check:pix
```

Ele consulta o Asaas pelas mesmas funções que a página usa e imprime os preços
configurados. Sai com código 0 quando o PIX está no ar. Nada é alterado na conta.

### Contato

Preencha `whatsappUrl` / `whatsappLabel` quando o número oficial existir. Enquanto estiverem vazios, os CTAs secundários usam o Instagram.

## Variáveis de ambiente

Copie `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

| Variável | Uso |
|----------|-----|
| `SUPABASE_SERVICE_ROLE_KEY` | Acesso do servidor ao banco (obrigatório) |
| `ASAAS_API_KEY` | Chave de produção do Asaas — **escape o `$` inicial** |
| `ASAAS_WEBHOOK_TOKEN` | Autentica o webhook do Asaas |
| `REGISTRATION_WEBHOOK_URL` | Espelho opcional das leads para CRM |
| `REGISTRATION_WEBHOOK_TOKEN` | Bearer opcional do espelho |

Sem as variáveis do Asaas, o checkout responde 503 com mensagem clara e aponta
para o contato da equipe — nunca finge que o pagamento foi feito.

## Fonte Fleur (identidade)

A IDV usa **Fleur Regular**. O projeto usa Bodoni Moda como equivalente visual.

Para aplicar a Fleur:

1. Coloque os arquivos em `public/fonts/` (ex.: `Fleur-Regular.woff2`)
2. Em `app/layout.tsx`, troque `Bodoni_Moda` por `next/font/local`
3. Atualize `--font-display` em `app/globals.css` se necessário

## Scripts

```bash
npm run dev            # desenvolvimento
npm run build          # build de produção
npm run start          # serve o build
npm run lint           # ESLint
npm run test:checkout  # verifica preços, parcelamento e validações
```

## Deploy

Compatible com Vercel. Configure as variáveis de ambiente no painel do projeto antes de publicar.
