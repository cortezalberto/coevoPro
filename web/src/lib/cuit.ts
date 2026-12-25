/** El CUIT: la API lo guarda como once dígitos; la pantalla lo muestra con guiones y acepta que se
 * escriba con o sin ellos. */

/** `"30000000015"` -> `"30-00000001-5"`; lo que no son once dígitos queda igual. */
export function cuitConGuiones(texto: string): string {
  const partes = /^([0-9]{2})([0-9]{8})([0-9])$/.exec(texto);
  return partes ? `${partes[1]}-${partes[2]}-${partes[3]}` : texto;
}

/** Lo que se manda a la API: sin espacios en los bordes y, si sólo tiene dígitos, guiones, puntos y
 * espacios, únicamente los dígitos. Otro texto (un documento extranjero) viaja como se escribió. */
export function cuitParaApi(texto: string): string {
  const recortado = texto.trim();
  return /^[0-9 .-]+$/.test(recortado) ? recortado.replace(/[^0-9]/g, "") : recortado;
}
