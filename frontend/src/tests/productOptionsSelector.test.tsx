import { describe, it, expect, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProductOptionsSelector from "../components/producto/ProductOptionsSelector";
import type { ProductOption } from "../types/product";

const options: ProductOption[] = [
  {
    id: "size-chico",
    type: "size",
    name: "Chico",
    priceDelta: 0,
    isAvailable: true,
    sortOrder: 0,
  },
  {
    id: "size-grande",
    type: "size",
    name: "Grande",
    priceDelta: 600,
    isAvailable: true,
    sortOrder: 1,
  },
  {
    id: "flavor-clasico",
    type: "flavor",
    name: "Clásico",
    priceDelta: 0,
    isAvailable: true,
    sortOrder: 2,
  },
  {
    id: "extra-cheddar",
    type: "extra",
    name: "Cheddar",
    priceDelta: 200,
    isAvailable: true,
    sortOrder: 3,
  },
  {
    id: "remove-cebolla",
    type: "remove",
    name: "Cebolla",
    priceDelta: 0,
    isAvailable: true,
    sortOrder: 4,
  },
  {
    id: "extra-bacon",
    type: "extra",
    name: "Bacon",
    priceDelta: 300,
    isAvailable: false,
    sortOrder: 5,
  },
];

const renderSelector = (selectedIds: string[], onChange = vi.fn()) => {
  render(
    <ProductOptionsSelector
      options={options}
      selectedIds={selectedIds}
      onChange={onChange}
    />,
  );
  return onChange;
};

describe("ProductOptionsSelector", () => {
  it("agrupa las opciones y no muestra las no disponibles", () => {
    renderSelector([]);

    expect(screen.getByText("Tamaño")).toBeInTheDocument();
    expect(screen.getByText("Sabor")).toBeInTheDocument();
    expect(screen.getByText("Ingredientes adicionales")).toBeInTheDocument();
    expect(screen.getByText("Sin ingredientes")).toBeInTheDocument();
    expect(screen.getByText("Grande")).toBeInTheDocument();
    expect(screen.queryByText("Bacon")).not.toBeInTheDocument();
  });

  it("muestra los recargos de cada opción", () => {
    renderSelector([]);

    expect(screen.getByText("+ AR$ 600")).toBeInTheDocument();
    expect(screen.getByText("+ AR$ 200")).toBeInTheDocument();
  });

  it("al elegir un tamaño reemplaza el anterior (selección única)", async () => {
    const user = userEvent.setup();
    const onChange = renderSelector(["size-chico"]);

    await user.click(screen.getByText("Grande"));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(["size-grande"]);
  });

  it("los ingredientes adicionales se alternan como múltiples", async () => {
    const user = userEvent.setup();

    const onChange = renderSelector([]);
    await user.click(screen.getByText("Cheddar"));
    expect(onChange).toHaveBeenCalledWith(["extra-cheddar"]);

    cleanup();
    const onChangeQuitar = renderSelector(["extra-cheddar"]);
    await user.click(screen.getByText("Cheddar"));
    expect(onChangeQuitar).toHaveBeenCalledWith([]);
  });

  it("muestra las opciones de quitar con el prefijo Sin", () => {
    renderSelector([]);

    expect(screen.getByText("Sin Cebolla")).toBeInTheDocument();
  });

  it("no renderiza nada si el producto no tiene opciones", () => {
    render(
      <ProductOptionsSelector options={[]} selectedIds={[]} onChange={vi.fn()} />,
    );

    expect(screen.queryByText("Tamaño")).not.toBeInTheDocument();
  });
});
