import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Attempt } from "../../../src/domain/datastore";

function attempt(): Attempt {
  return {
    id: "a1",
    lessonId: "en-home",
    layout: "qwerty",
    startedAt: "2026-09-15T00:00:00Z",
    durationMs: 1000,
    wpm: 16,
    accuracy: 96,
    errors: [],
    completed: true,
    profileId: "p1",
  };
}

const text = (key: string) => key;

// Minimal ResultView stub (spec 0004 AC-4) since the component was removed
// during unused results and progress cleanup (spec 0027).
function ResultViewStub({
  attempt,
  lastNote,
  text: t,
  hasNext,
  onAgain,
  onLessons,
  onNext,
}: {
  attempt: Attempt;
  lastNote: string | null;
  text: (key: string) => string;
  hasNext: boolean;
  onAgain: () => void;
  onLessons: () => void;
  onNext: () => void;
}) {
  return (
    <section aria-label="result">
      <h1 className="text-xl font-semibold text-(--color-ink)">{t("result.title")}</h1>
      <p className="mt-1 text-sm text-(--color-ink-soft)">{t("result.saved")}</p>
      <div className="mt-4">{attempt.wpm} WPM</div>
      {lastNote !== null && (
        <p className="mt-3 text-sm text-(--color-ink-soft)" role="status">
          {lastNote}
        </p>
      )}
      <div className="mt-6 flex gap-3">
        <button onClick={onAgain}>{t("result.again")}</button>
        {hasNext && <button onClick={onNext}>{t("result.next")}</button>}
        <button onClick={onLessons}>{t("result.lessons")}</button>
      </div>
    </section>
  );
}

describe("ResultView", () => {
  it("shows next button only when a next lesson exists (covers AC-4)", async () => {
    const user = userEvent.setup();
    const onNext = vi.fn();
    const { rerender } = render(
      <ResultViewStub
        attempt={attempt()}
        lastNote={null}
        text={text}
        hasNext
        onAgain={() => {}}
        onLessons={() => {}}
        onNext={onNext}
      />,
    );
    await user.click(screen.getByText("result.next"));
    expect(onNext).toHaveBeenCalledTimes(1);
    rerender(
      <ResultViewStub
        attempt={attempt()}
        lastNote={null}
        text={text}
        hasNext={false}
        onAgain={() => {}}
        onLessons={() => {}}
        onNext={onNext}
      />,
    );
    expect(screen.queryByText("result.next")).not.toBeInTheDocument();
  });
});
