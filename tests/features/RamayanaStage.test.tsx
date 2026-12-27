import { render, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RamayanaStage } from "../../src/features/game/RamayanaStage";
import { startGame, typeGame } from "../../src/domain/game";

describe("RamayanaStage", () => {
  it("collides two arrows when a word is cleared, then tidies up", () => {
    let run = startGame(["ab"], () => 0.5, "qwerty");
    const view = render(<RamayanaStage run={run} />);
    expect(view.container.querySelector(".ram-clash")).toBeNull();
    for (const key of "ab") run = typeGame(run, key, "qwerty");
    view.rerender(<RamayanaStage run={run} />);
    expect(view.container.querySelectorAll(".ram-fly")).toHaveLength(2);
    const ring = view.container.querySelector(".ram-burst b");
    expect(ring).not.toBeNull();
    if (ring) fireEvent(ring, new Event("webkitAnimationEnd", { bubbles: true }));
    expect(view.container.querySelector(".ram-clash")).toBeNull();
  });
});
