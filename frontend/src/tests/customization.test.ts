import { describe, it, expect } from "vitest";
import {
  cartLineId,
  customizationLabel,
  lineUnitPrice,
  sortCustomizations,
} from "../utils/customization";
import type { ProductOption } from "../types/product";

const option = (
  overrides: Partial<ProductOption> & Pick<ProductOption, "id" | "type" | "name">,
): ProductOption => ({
  priceDelta: 0,
  isAvailable: true,
  sortOrder: 0,
  ...overrides,
});

describe("customizationLabel", () => {
  it("formatea cada tipo de opción", () => {
    expect(customizationLabel(option({ id: "1", type: "size", name: "Grande" }))).toBe(
      "Tamaño: Grande",
    );
    expect(
      customizationLabel(option({ id: "2", type: "flavor", name: "Clásico" })),
    ).toBe("Sabor: Clásico");
    expect(customizationLabel(option({ id: "3", type: "extra", name: "Cheddar" }))).toBe(
      "+ Cheddar",
    );
    expect(customizationLabel(option({ id: "4", type: "remove", name: "Cebolla" }))).toBe(
      "Sin Cebolla",
    );
  });
});

describe("sortCustomizations", () => {
  it("ordena tamaño, sabor, extra y remove", () => {
    const sorted = sortCustomizations([
      option({ id: "r", type: "remove", name: "Cebolla" }),
      option({ id: "e", type: "extra", name: "Cheddar" }),
      option({ id: "f", type: "flavor", name: "Clásico" }),
      option({ id: "s", type: "size", name: "Grande" }),
    ]);
    expect(sorted.map((o) => o.type)).toEqual(["size", "flavor", "extra", "remove"]);
  });
});

describe("cartLineId", () => {
  it("es estable ante el orden de las opciones", () => {
    const a = cartLineId("p1", [{ id: "o1" }, { id: "o2" }]);
    const b = cartLineId("p1", [{ id: "o2" }, { id: "o1" }]);
    expect(a).toBe(b);
  });

  it("es distinto para configuraciones distintas del mismo producto", () => {
    const conCheddar = cartLineId("p1", [{ id: "o1" }, { id: "o2" }]);
    const sinCheddar = cartLineId("p1", [{ id: "o1" }]);
    expect(conCheddar).not.toBe(sinCheddar);
  });

  it("agrupa productos distintos en líneas distintas", () => {
    expect(cartLineId("p1", [])).not.toBe(cartLineId("p2", []));
  });
});

describe("lineUnitPrice", () => {
  it("suma el precio base con los recargos", () => {
    expect(
      lineUnitPrice(
        { price: 2000 },
        [{ priceDelta: 600 }, { priceDelta: 200 }, { priceDelta: 0 }],
      ),
    ).toBe(2800);
  });

  it("devuelve el precio base sin opciones", () => {
    expect(lineUnitPrice({ price: 1000 }, [])).toBe(1000);
    expect(lineUnitPrice({ price: 1000 }, undefined)).toBe(1000);
  });
});
