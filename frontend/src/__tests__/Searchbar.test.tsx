import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import SearchBar from "../components/layout/Searchbar";

function ClearQueryButton() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/products")}>
      Reset Route Query
    </button>
  );
}

describe("SearchBar debounced autocomplete and keyboard navigation", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("debounces input, displays matching suggestions, and supports ArrowDown/ArrowUp selection", async () => {
    vi.useFakeTimers();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [
          {
            _id: "p101",
            name: "Organic Everyday Oats",
            category: "Groceries",
            price: 189,
          },
          {
            _id: "p102",
            name: "Roasted Steel-Cut Oats",
            category: "Groceries",
            price: 229,
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <SearchBar />
      </MemoryRouter>,
    );

    const input = screen.getByRole("searchbox", { name: /Search products/i });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "oats" } });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(screen.getByText("Organic Everyday Oats")).toBeTruthy();

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe("search-option-0");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe("search-option-1");

    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.getAttribute("aria-activedescendant")).toBe("search-option-0");
  });

  it("clears the header search input when the URL search query is cleared", () => {
    render(
      <MemoryRouter initialEntries={["/products?search=Lamp"]}>
        <SearchBar />
        <ClearQueryButton />
      </MemoryRouter>,
    );

    const input = screen.getByRole("searchbox", {
      name: /Search products/i,
    }) as HTMLInputElement;
    expect(input.value).toBe("Lamp");

    fireEvent.click(screen.getByRole("button", { name: /Reset Route Query/i }));
    expect(input.value).toBe("");
  });
});
