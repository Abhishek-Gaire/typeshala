/** Paged ClassicPrompt tests (spec 0014 AC-1, AC-5). */
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ClassicPrompt } from "../../src/components/ClassicPrompt";
import { ENGLISH_CLASSIC_DRILL_LINES } from "../../src/domain/englishClassicDrillLines";

describe("paged ClassicPrompt", () => {
  it("shows one page with no counter row and marks wrong units", () => {
    render(
      <ClassicPrompt
        units={["a", "a", "a", " ", "j", "j", "j"]}
        typed={["a", "a", "x"]}
        pageIndex={0}
        pageTotal={3}
      />,
    );
    const ref = screen.getByLabelText("reference").textContent;
    expect(ref.startsWith("aaa")).toBe(true);
    expect(ref.endsWith("jjj")).toBe(true);
    expect(ref.length).toBe(3 + 2 + 3);
    expect(screen.getByLabelText("typed").textContent).toContain("aax");
    expect(screen.queryByText(/Line/)).toBeNull();
  });

  it("previews the upcoming unit so a pending mark attaches to its own base", () => {
    render(
      <ClassicPrompt
        units={["ब", "स", "कि"]}
        typed={["ब", "स"]}
        pending="ि"
        pageIndex={0}
        pageTotal={1}
      />,
    );
    const typed = screen.getByLabelText("typed");
    expect(typed.textContent).toBe("बसकि_");
    expect(typed.querySelector('[data-pending="true"]')?.textContent).toBe("कि");
  });

  it("shapes a matra with its base consonant in one span", () => {
    render(
      <ClassicPrompt units={["व", "ा", "न"]} typed={["व", "ा"]} pageIndex={0} pageTotal={1} />,
    );
    const typed = screen.getByLabelText("typed");
    expect(typed.textContent).toBe("वा_");
    expect(typed.children.length).toBe(1);
    expect(screen.getByLabelText("reference").textContent).toBe("वान");
  });

  it("keeps each slice on a single centered line with clipped overflow", () => {
    render(<ClassicPrompt units={["a", "s", "d"]} typed={[]} pageIndex={0} pageTotal={1} />);
    const prompt = screen.getByLabelText("prompt");
    expect(prompt.className).toContain("whitespace-nowrap");
    expect(prompt.className).toContain("overflow-x-clip");
    expect(prompt.className).not.toContain("overflow-x-auto");
    expect(prompt.className).toContain("mx-auto");
    expect(prompt.className).toContain("w-fit");
    expect(prompt.className).toContain("max-w-full");
    for (const label of ["reference", "typed"] as const) {
      const line = screen.getByLabelText(label);
      expect(line.className).toContain("whitespace-nowrap");
      expect(line.className).toContain("w-max");
    }
  });

  it("preserves source spacing and wraps a line within its container", () => {
    render(
      <ClassicPrompt
        units={["a", " ", " ", "b"]}
        typed={["a", " "]}
        pageIndex={0}
        pageTotal={43}
        wrap
      />,
    );
    expect(screen.getByLabelText("reference").textContent).toBe("a  b");
    expect(screen.getByLabelText("typed").textContent).toBe("a _");
    expect(screen.getByLabelText("reference").className).toContain("whitespace-pre-wrap");
    expect(screen.getByLabelText("reference").className).toContain("wrap-break-word");
    expect(screen.getByLabelText("prompt").className).toContain("w-full");
    // Short lines shrink-wrap and stay centered like the Nepali prompt;
    // only a line wider than the container wraps.
    expect(screen.getByLabelText("prompt").className).toContain("items-center");
    expect(screen.getByLabelText("prompt").className).not.toContain("items-start");
    expect(screen.getByLabelText("reference").className).toContain("w-fit");
    expect(screen.getByLabelText("prompt").className).not.toContain("whitespace-nowrap");
  });

  it("wraps a long English drill line and keeps its exact text", () => {
    const longest = Object.values(ENGLISH_CLASSIC_DRILL_LINES)
      .flat()
      .sort((a, b) => b.length - a.length)[0];
    expect(longest).toBeDefined();
    render(
      <ClassicPrompt units={longest.split("")} typed={[]} pageIndex={0} pageTotal={43} wrap />,
    );
    const reference = screen.getByLabelText("reference");
    expect(reference.textContent).toBe(longest);
    expect(reference.className).toContain("whitespace-pre-wrap");
    expect(reference.className).toContain("wrap-break-word");
    expect(reference.className).not.toContain("whitespace-nowrap");
  });
});
