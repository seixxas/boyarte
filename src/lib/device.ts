/** Celular/tablet ou computador simples: usa a versão leve da caneca 3D. Só no navegador. */
export const isLite = () => matchMedia("(pointer: coarse), (max-width: 900px)").matches || (navigator.hardwareConcurrency ?? 8) <= 4;
