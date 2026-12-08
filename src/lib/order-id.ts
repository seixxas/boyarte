export const ORDER_ID = /^BOY-[A-Z0-9]{4}-[a-z0-9]{10}$/;

/** "BOY-74N9-k3j2..." -> "BOY-74N9" (o que aparece pro cliente e pra loja) */
export const orderCode = (id: string) => id.split("-").slice(0, 2).join("-");
