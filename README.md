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

### Inscrição

Em `content/event.ts`:

- `registrationMode: "form"` — formulário na página (precisa do webhook abaixo)
- `registrationMode: "external"` + `ticketUrl` — CTAs abrem checkout externo (Sympla, Hotmart, etc.)

### Contato

Preencha `whatsappUrl` / `whatsappLabel` quando o número oficial existir. Enquanto estiverem vazios, os CTAs secundários usam o Instagram.

## Variáveis de ambiente

Copie `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

| Variável | Uso |
|----------|-----|
| `REGISTRATION_WEBHOOK_URL` | Destino das leads (obrigatório no modo `form`) |
| `REGISTRATION_WEBHOOK_TOKEN` | Bearer opcional |

Sem o webhook, o formulário responde 503 com mensagem clara (não finge sucesso).

## Fonte Fleur (identidade)

A IDV usa **Fleur Regular**. O projeto usa Bodoni Moda como equivalente visual.

Para aplicar a Fleur:

1. Coloque os arquivos em `public/fonts/` (ex.: `Fleur-Regular.woff2`)
2. Em `app/layout.tsx`, troque `Bodoni_Moda` por `next/font/local`
3. Atualize `--font-display` em `app/globals.css` se necessário

## Scripts

```bash
npm run dev      # desenvolvimento
npm run build    # build de produção
npm run start    # serve o build
npm run lint     # ESLint
```

## Deploy

Compatible com Vercel. Configure as variáveis de ambiente no painel do projeto antes de publicar.
