# Canecas Boyarte

Vitrine de canecas com editor de personalização (arte de impressão 20 × 7 cm, 300 DPI)
e envio do pedido pelo WhatsApp. Next.js 16 + React Three Fiber.

## Rodar local

```bash
npm install
npm run dev
```

Os pedidos enviados ficam em `.data/pedidos/` (fora do git).

## Produção (Dokploy, VPS Hostinger)

Publicado pelo Dokploy a partir deste repositório (branch `main`, deploy a cada push).

- **Build Type:** Dockerfile (`./Dockerfile`)
- **Porta do container:** 3000
- **Volume obrigatório:** montar um volume em `/app/data`. É onde ficam a arte e a
  prévia de cada pedido; sem o volume elas somem a cada deploy.
- **Domínio com HTTPS:** o WhatsApp só mostra a foto da caneca na prévia do link
  com HTTPS.
- Não precisa de variável de ambiente.

O número do WhatsApp da loja fica em `src/lib/site.ts`.
