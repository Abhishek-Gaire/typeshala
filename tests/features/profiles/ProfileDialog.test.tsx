import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfileDialog } from "../../../src/features/profiles/ProfileDialog";
import type { Profile } from "../../../src/domain/datastore";
import en from "../../../src/i18n/en.json";
import type { StringKey } from "../../../src/i18n/keys";

const text = (key: StringKey) => en[key];

function profiles(): Profile[] {
  return [
    {
      id: "p1",
      name: "Learner 1",
      createdAt: "2026-01-01T00:00:00Z",
      progressStartedAt: "2026-01-01T00:00:00Z",
    },
  ];
}

function renderDialog(overrides: Partial<Parameters<typeof ProfileDialog>[0]> = {}) {
  const props: Parameters<typeof ProfileDialog>[0] = {
    profiles: profiles(),
    activeProfileId: "p1",
    averages: { p1: null },
    locale: "en",
    mode: "manager",
    text,
    onCancel: vi.fn(),
    onOk: vi.fn().mockResolvedValue(undefined),
    onResetConfirm: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(<ProfileDialog {...props} />);
  return props;
}

describe("ProfileDialog", () => {
  it("creates a suggested learner only when OK is pressed", async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole("button", { name: "Add learner" }));
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name).toHaveValue("Learner 2");
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(props.onOk).not.toHaveBeenCalled();
  });

  it("returns the selected profile and create name through OK", async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole("button", { name: "Add learner" }));
    const name = screen.getByRole("textbox", { name: "Name" });
    await user.clear(name);
    await user.type(name, "Second Learner");
    await user.click(screen.getByRole("button", { name: "OK" }));

    expect(props.onOk).toHaveBeenCalledWith("p1", "Second Learner", expect.any(Map), null);
  });

  it("shows profile averages and disables adding at the five profile limit", () => {
    const five = Array.from({ length: 5 }, (_, index) => {
      const n = String(index + 1);
      return {
        id: `p${n}`,
        name: `Learner ${n}`,
        createdAt: `2026-01-0${n}T00:00:00Z`,
        progressStartedAt: `2026-01-0${n}T00:00:00Z`,
      };
    });
    renderDialog({
      profiles: five,
      activeProfileId: "p1",
      averages: { p1: 42.5 },
    });

    expect(screen.getByText(/43 w\/m/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add learner" })).toBeDisabled();
    expect(screen.getByText("The five learner limit is reached.")).toBeInTheDocument();
  });

  it("requires a separate reset confirmation and returns to the manager", async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole("button", { name: "Reset progress" }));
    expect(
      screen.getByRole("alertdialog", { name: "Reset this learner's progress?" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(props.onResetConfirm).toHaveBeenCalledWith("p1");
  });

  it("supports renaming a profile through the manager OK action", async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole("button", { name: "Rename" }));
    const name = screen.getByRole("textbox", { name: "Name" });
    await user.clear(name);
    await user.type(name, "Asha");
    await user.click(screen.getByRole("button", { name: "OK" }));

    expect(props.onOk).toHaveBeenCalled();
    const renames = vi.mocked(props.onOk).mock.calls[0][2];
    expect(renames.get("p1")).toBe("Asha");
  });
});
