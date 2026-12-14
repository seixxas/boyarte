// Roda uma vez quando o servidor sobe: agenda a limpeza diária dos pedidos antigos.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { purgeOldOrders } = await import("./lib/order");
  const run = () => purgeOldOrders().catch((e) => console.error("[pedidos] limpeza falhou", e));
  setTimeout(run, 60_000); // logo depois de subir
  setInterval(run, 24 * 60 * 60 * 1000).unref(); // e depois todo dia
}
