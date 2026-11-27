# PLUMB — Jogo Diário sobre a Composição Real do Mundo

**PLUMB** é um jogo web diário em Português (PT-PT) de ~2 minutos (**5 rondas progressivas por dia**, de 2 a 6 camadas) inspirado no espírito editorial e curioso de *Farflung*.

Arrasta as divisórias centradas dentro de objetos vivos em SVG até calibrar a composição real das coisas — da **Superfície da Terra** e **Cappuccino Clássico** ao **Custo de um Smartphone** e aos **Elementos do Corpo Humano**.

## Funcionalidades
- **5 rondas diárias progressivas (`/500`):** 2 → 3 → 4 → 5 → 6 camadas.
- **Manipulação direta a 60fps:** Pointer Events (`touch-action: none`), pegas táteis centradas com área de toque de 44px e total sempre igual a **100%**.
- **Física e texturas vivas:** divisórias adaptadas ao `material_style` (`liquid` com ondas que reagem à velocidade de arrasto, `gas`, `solid`, `tech`) e texturas SVG animadas (`foam_bubbles`, `gas_particles`, `grain`, `dots`, `stripes`, `grid`).
- **Caça à Gema (💎 PLUMB):** acerta na camada surpreendente com erro ≤ 2% para desbloquear micro-celebração.
- **16 objetos SVG curados + `custom_svg` validado** com fallback automático.
- **7 dias completos pré-carregados (35 rondas PT-PT)** + **Arquivo**, **Séries (`localStorage`)** e **Partilha sem spoilers**.
- **Analytics dual:**
  - Self-hosted sem cookies em SQLite + painel privado em `/?analytics=1` (protegido por `ANALYTICS_TOKEN` em produção).
  - Integração opcional com **Google Analytics 4** (`VITE_GA_MEASUREMENT_ID`) com banner de consentimento RGPD automático (só aparece se GA4 estiver ativo).

---

## Executar Localmente

```bash
# 1. Backend (porta 3001)
npm run dev:backend

# 2. Frontend (porta 5173, proxy /api -> 3001)
npm run dev:frontend

# Testes de backend (API, scoring, validador e analytics)
npm --prefix backend test
```

- Jogo: `http://localhost:5173/`
- Painel Analytics: `http://localhost:5173/?analytics=1`

---

## Checklist de Lançamento em Produção (Docker)

1. **Configurar variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```
   Edita o `.env` e define:
   - `ANALYTICS_TOKEN` — segredo forte para proteger `/?analytics=1&token=TEU_TOKEN`.
   - `CORS_ORIGIN` — o teu domínio (ex.: `https://plumb.pt`).
   - `VITE_GA_MEASUREMENT_ID` — o teu ID GA4 (`G-XXXXXXXXXX`), caso queiras ligar ao Google Analytics.

2. **Subir em produção com Docker Compose:**
   ```bash
   docker compose up -d --build
   ```
   - Frontend (Nginx + gzip + cache de assets + proxy `/api`): porta `8080` (coloca atrás de Caddy / Traefik / Cloudflare / Nginx com HTTPS).
   - Backend (Fastify + SQLite WAL em volume persistente `plumb_data`): porta `3001` + healthcheck automático.

3. **Gerar novos puzzles em lote (opcional / cron semanal):**
   ```bash
   docker compose exec backend node scripts/generate-puzzles.js --days 7
   ```
   *(usa `--dry-run` primeiro para rever o JSON validado antes de gravar).*

4. **Verificar pós-deploy:**
   - `https://teu-dominio/api/health` devolve `{"ok":true,...}`.
   - Abrir em telemóvel, jogar as 5 rondas e testar o botão **Partilhar Resultado** no WhatsApp.
   - Abrir `https://teu-dominio/?analytics=1&token=TEU_TOKEN` e confirmar DAU, Mobile/Desktop e Funil.
