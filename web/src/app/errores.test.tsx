/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorInesperado from "./error";
import PaginaInexistente from "./not-found";

afterEach(cleanup);

describe("páginas de error propias", () => {
  it("un error inesperado se puede reintentar y no muestra su detalle", async () => {
    const reset = vi.fn();
    render(<ErrorInesperado error={new Error("detalle interno")} reset={reset} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Algo salió mal.");
    expect(document.body.textContent).not.toContain("detalle interno");
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("una página inexistente ofrece volver al inicio", () => {
    render(<PaginaInexistente />);
    expect(screen.getByRole("link", { name: "Volver al inicio" }).getAttribute("href")).toBe("/");
  });
});
