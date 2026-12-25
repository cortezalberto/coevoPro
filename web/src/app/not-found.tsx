/** Página inexistente: en castellano y con una salida, en vez de la página en inglés de Next. */

export default function PaginaInexistente() {
  return (
    <main className="estados estados--no-existe">
      <h1>No encontramos esta página</h1>
      <a href="/">Volver al inicio</a>
    </main>
  );
}
