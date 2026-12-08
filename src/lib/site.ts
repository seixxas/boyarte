// Dados do cliente — troque aqui quando tiver os dados reais.
export const SITE = {
  name: "Canecas Boyarte",
  short: "BOYARTE",
  // TODO: número de teste (Matheus) — trocar pelo WhatsApp real da loja (somente dígitos, com DDI 55)
  whatsapp: "5511933364401",
  instagram: "https://instagram.com/",
  city: "Brasil",
};

export function whatsappLink(message: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const COLORS = {
  pink: "#FC3B7F",
  cream: "#FEF1CF",
  cobalt: "#0032A8",
  ink: "#0B0B2B",
  white: "#FFFFFF",
};
