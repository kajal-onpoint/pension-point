import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ColumnDef } from "@tanstack/react-table";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataTable } from "./data-table.js";
import { Field, Input } from "./field.js";
import { Money } from "./money.js";
import { StatusChip } from "./status-chip.js";

afterEach(cleanup);

describe("Field", () => {
  it("wires label, hint and error to the control", () => {
    render(
      <Field label="Date of retirement" hint="DD/MM/YYYY" error="Enter a valid date" required>
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText(/Date of retirement/);
    expect(input).toHaveProperty("ariaInvalid", "true");
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    const text = describedBy
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent)
      .join(" | ");
    expect(text).toBe("DD/MM/YYYY | Enter a valid date");
  });
});

describe("Money", () => {
  it("formats Indian grouping and words", () => {
    render(<Money amount="1088760" paise={false} words />);
    expect(screen.getByText("₹10,88,760")).toBeTruthy();
    expect(
      screen.getByText("Rupees Ten Lakh Eighty-Eight Thousand Seven Hundred Sixty Only"),
    ).toBeTruthy();
  });
});

describe("StatusChip", () => {
  it("always carries a text label, not just colour", () => {
    render(<StatusChip tone="returned">Returned</StatusChip>);
    expect(screen.getByText("Returned").closest("[data-tone]")?.getAttribute("data-tone")).toBe(
      "returned",
    );
  });
});

describe("DataTable", () => {
  type Row = { id: string; name: string };
  const columns: ColumnDef<Row, unknown>[] = [{ accessorKey: "name", header: "Employee" }];
  const data: Row[] = [
    { id: "a", name: "Sample One" },
    { id: "b", name: "Sample Two" },
    { id: "c", name: "Sample Three" },
  ];
  const labels = {
    caption: "Cases",
    empty: "No cases",
    columns: "Columns",
    sortAscending: "Sort ascending",
    sortDescending: "Sort descending",
  };

  it("moves focus with arrow keys and activates with Enter", () => {
    const onRowActivate = vi.fn();
    render(
      <DataTable
        columns={columns}
        data={data}
        getRowId={(r) => r.id}
        labels={labels}
        onRowActivate={onRowActivate}
        columnChooser={false}
      />,
    );
    const rows = screen.getAllByRole("row").slice(1);
    rows[0]!.focus();
    fireEvent.keyDown(rows[0]!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(rows[1]);
    fireEvent.keyDown(rows[1]!, { key: "End" });
    expect(document.activeElement).toBe(rows[2]);
    fireEvent.keyDown(rows[2]!, { key: "Enter" });
    expect(onRowActivate).toHaveBeenCalledWith(data[2]);
  });

  it("shows the empty state", () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        getRowId={(r) => r.id}
        labels={labels}
        columnChooser={false}
      />,
    );
    expect(screen.getByText("No cases")).toBeTruthy();
  });
});
