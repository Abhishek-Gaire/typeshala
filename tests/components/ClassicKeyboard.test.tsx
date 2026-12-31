/** Tap input on the app board (spec 0016): keys report taps, display stays span only. */
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ClassicKeyboard } from "../../src/components/ClassicKeyboard";

describe("ClassicKeyboard tap input", () => {
  it("reports char, space, and Backspace taps with physical key detail", () => {
    const onTapKey = vi.fn();
    render(<ClassicKeyboard layout="qwerty" next="a" onTapKey={onTapKey} />);
    fireEvent.click(screen.getByRole("button", { name: "KeyA" }));
    fireEvent.click(screen.getByRole("button", { name: "Space" }));
    fireEvent.click(screen.getByRole("button", { name: "Backspace" }));
    expect(onTapKey).toHaveBeenCalledTimes(3);
    expect(onTapKey.mock.calls[0][0]).toMatchObject({ code: "KeyA", base: "a" });
    expect(onTapKey.mock.calls[1][0]).toMatchObject({ code: "Space" });
    expect(onTapKey.mock.calls[2][0]).toMatchObject({ code: "Backspace" });
  });

  it("keeps tap buttons out of the tab order", () => {
    const onTapKey = vi.fn();
    render(<ClassicKeyboard layout="qwerty" next="a" onTapKey={onTapKey} />);
    expect(screen.getByRole("button", { name: "KeyA" }).getAttribute("tabindex")).toBe("-1");
  });

  it("renders display only spans with no tap handler", () => {
    render(<ClassicKeyboard layout="qwerty" next="a" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("lights an explicit key for multi-key units", () => {
    render(
      <ClassicKeyboard layout="traditional" next="सि" litCode="Semicolon" onTapKey={() => {}} />,
    );
    expect(screen.getByRole("button", { name: "Semicolon" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "KeyL" }).getAttribute("aria-current")).toBeNull();
  });

  it("lights both Shift keys with a Shift-requiring target (issue #22)", () => {
    const { container } = render(
      <ClassicKeyboard
        layout="traditional"
        next="म्"
        litCode="KeyD"
        shiftCodes={["ShiftLeft", "ShiftRight"]}
        onTapKey={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "KeyD" }).getAttribute("aria-current")).toBe("true");
    // Traditional Shift caps are inert spans (touch Shift is QWERTY-only),
    // so assert the two visible Shift labels' key containers are lit.
    const shiftLabels = screen.getAllByText("Shift");
    expect(shiftLabels).toHaveLength(2);
    for (const label of shiftLabels) {
      expect(label.parentElement?.getAttribute("aria-current")).toBe("true");
    }
    expect(container.querySelectorAll('[aria-current="true"]')).toHaveLength(3);
  });

  it("keeps one lit key when Shift is not needed", () => {
    const { container } = render(<ClassicKeyboard layout="qwerty" next="a" onTapKey={() => {}} />);
    expect(container.querySelectorAll('[aria-current="true"]')).toHaveLength(1);
  });
});

describe("ClassicKeyboard keycap labels (issue #21)", () => {
  it("prints lowercase letter caps and keeps shifted symbols as sub-labels", () => {
    render(<ClassicKeyboard layout="qwerty" next="a" onTapKey={() => {}} />);

    const keyA = screen.getByRole("button", { name: "KeyA" });
    expect(within(keyA).getByText("a")).toBeDefined();
    expect(within(keyA).queryByText("A")).toBeNull();

    const keyQ = screen.getByRole("button", { name: "KeyQ" });
    expect(within(keyQ).getByText("q")).toBeDefined();
    expect(within(keyQ).queryByText("Q")).toBeNull();

    const digit1 = screen.getByRole("button", { name: "Digit1" });
    expect(within(digit1).getByText("1")).toBeDefined();
    expect(within(digit1).getByText("!")).toBeDefined();

    const semicolon = screen.getByRole("button", { name: "Semicolon" });
    expect(within(semicolon).getByText(";")).toBeDefined();
    expect(within(semicolon).getByText(":")).toBeDefined();
  });

  it("uses lowercase letter caps on the Romanized layout too", () => {
    render(<ClassicKeyboard layout="romanized" next="a" onTapKey={() => {}} />);
    const keyA = screen.getByRole("button", { name: "KeyA" });
    expect(within(keyA).getByText("a")).toBeDefined();
    expect(within(keyA).queryByText("A")).toBeNull();
  });

  it("keeps Devanagari glyphs on the Traditional layout", () => {
    render(<ClassicKeyboard layout="traditional" next="म" onTapKey={() => {}} />);
    const keyD = screen.getByRole("button", { name: "KeyD" });
    expect(within(keyD).getByText("म")).toBeDefined();
    expect(within(keyD).getByText("म्")).toBeDefined();
  });

  it("capitalizes only the target key when an uppercase letter is due", () => {
    render(
      <ClassicKeyboard
        layout="qwerty"
        next="E"
        shiftCodes={["ShiftLeft", "ShiftRight"]}
        onTapKey={() => {}}
      />,
    );

    const keyE = screen.getByRole("button", { name: "KeyE" });
    expect(within(keyE).getByText("E")).toBeDefined();
    expect(within(keyE).queryByText("e")).toBeNull();

    // Neighbouring caps stay lowercase.
    expect(within(screen.getByRole("button", { name: "KeyW" })).getByText("w")).toBeDefined();
    expect(within(screen.getByRole("button", { name: "KeyR" })).getByText("r")).toBeDefined();

    // Both Shift keys are lit alongside the capital target (issue #22).
    expect(screen.getByRole("button", { name: "ShiftLeft" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "ShiftRight" }).getAttribute("aria-current")).toBe(
      "true",
    );
  });

  it("lights the bracket key and both Shifts when a shifted symbol is due", () => {
    const { container } = render(
      <ClassicKeyboard
        layout="qwerty"
        next=")"
        shiftCodes={["ShiftLeft", "ShiftRight"]}
        onTapKey={() => {}}
      />,
    );
    // No litCode is passed, so the board derives Digit0 from the ")" unit.
    const digit0 = screen.getByRole("button", { name: "Digit0" });
    expect(digit0.getAttribute("aria-current")).toBe("true");
    // The lit cap shows the bracket itself prominently, not the unshifted "0".
    expect(within(digit0).getByText(")")).toBeDefined();
    expect(within(digit0).queryByText("0")).toBeNull();
    expect(screen.getByRole("button", { name: "ShiftLeft" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: "ShiftRight" }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(container.querySelectorAll('[aria-current="true"]')).toHaveLength(3);
  });

  it("shows the lowercase target once a lowercase letter is due", () => {
    render(<ClassicKeyboard layout="qwerty" next="e" onTapKey={() => {}} />);
    const keyE = screen.getByRole("button", { name: "KeyE" });
    expect(within(keyE).getByText("e")).toBeDefined();
    expect(within(keyE).queryByText("E")).toBeNull();
  });
});
