import { useEffect, useRef, useState } from "react";
import type { Profile } from "../../domain/datastore";
import type { Locale, StringKey } from "../../i18n/keys";

export type ProfileAverages = Record<string, number | null>;

export function ProfileDialog({
  profiles,
  activeProfileId,
  averages,
  locale,
  mode,
  text,
  onCancel,
  onOk,
  onResetConfirm,
}: {
  profiles: Profile[];
  activeProfileId: string;
  averages: ProfileAverages;
  locale: Locale;
  mode: "picker" | "manager";
  text: (key: StringKey) => string;
  onCancel: () => void;
  onOk: (
    selectedProfileId: string,
    createName: string | null,
    renames: Map<string, string>,
    resetProfileId: string | null,
  ) => Promise<void>;
  onResetConfirm: (profileId: string) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState(activeProfileId);
  const [createName, setCreateName] = useState<string | null>(null);
  const [renames, setRenames] = useState<Map<string, string>>(new Map());
  const [resetProfileId, setResetProfileId] = useState<string | null>(null);
  const [resetConfirmed, setResetConfirmed] = useState(false);
  const [confirmedResetId, setConfirmedResetId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  function suggestedName() {
    for (let number = profiles.length + 1; ; number += 1) {
      const candidate =
        locale === "ne"
          ? `${text("profile.learnerName")} ${String(number)}`
          : `${text("profile.learnerName")} ${String(number)}`;
      if (
        !profiles.some(
          (profile) => profile.name.trim().toLowerCase() === candidate.trim().toLowerCase(),
        )
      ) {
        return candidate;
      }
    }
  }

  function beginCreate() {
    if (profiles.length >= 5) return;
    setCreateName(suggestedName());
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "picker" ? text("profile.select") : text("profile.title")}
        className="w-full max-w-lg rounded-lg border-2 border-t-white border-l-white border-r-[#808080] border-b-[#808080] bg-[#d4d0c8] p-4 text-black shadow-lg"
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
        }}
      >
        <h2 className="text-lg font-bold">
          {mode === "picker" ? text("profile.select") : text("profile.title")}
        </h2>
        <div
          className="mt-3 max-h-72 space-y-2 overflow-y-auto"
          role="radiogroup"
          aria-label={text("profile.select")}
        >
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className="flex items-center gap-2 border border-[#808080] bg-white p-2"
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="active-profile"
                  checked={selectedId === profile.id}
                  onChange={() => {
                    setSelectedId(profile.id);
                  }}
                />
                {mode === "manager" && renames.has(profile.id) ? (
                  <input
                    value={renames.get(profile.id) ?? ""}
                    onChange={(event) => {
                      const next = new Map(renames);
                      next.set(profile.id, event.target.value);
                      setRenames(next);
                    }}
                    className="min-w-0 flex-1 border border-[#808080] px-2 py-1"
                    aria-label={text("profile.name")}
                  />
                ) : (
                  <span className="min-w-0 flex-1">{profile.name}</span>
                )}
              </label>
              <span className="whitespace-nowrap text-sm">
                {text("profile.average")}:{" "}
                {averages[profile.id] == null
                  ? text("profile.noAverage")
                  : `${String(Math.round(averages[profile.id] ?? 0))} w/m`}
              </span>
              {mode === "manager" && (
                <button
                  type="button"
                  className="border border-[#808080] px-2 py-1 text-sm"
                  onClick={() => {
                    const next = new Map(renames);
                    if (next.has(profile.id)) {
                      next.delete(profile.id);
                    } else {
                      next.set(profile.id, profile.name);
                    }
                    setRenames(next);
                  }}
                >
                  {text("profile.rename")}
                </button>
              )}
            </div>
          ))}
        </div>

        {mode === "manager" && (
          <div className="mt-3 space-y-2">
            {createName !== null && (
              <label className="flex items-center gap-2 text-sm">
                {text("profile.name")}
                <input
                  value={createName}
                  onChange={(event) => {
                    setCreateName(event.target.value);
                  }}
                  className="min-w-0 flex-1 border border-[#808080] bg-white px-2 py-1"
                  autoFocus
                />
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={profiles.length >= 5 || createName !== null}
                onClick={beginCreate}
                className="min-h-11 border border-[#808080] bg-[#d4d0c8] px-3 py-1 text-sm disabled:opacity-50"
              >
                {text("profile.create")}
              </button>
              {profiles.length >= 5 && (
                <span className="self-center text-sm">{text("profile.limit")}</span>
              )}
              <button
                type="button"
                onClick={() => {
                  setResetProfileId(selectedId);
                }}
                className="min-h-11 border border-[#808080] bg-[#d4d0c8] px-3 py-1 text-sm"
              >
                {text("profile.reset")}
              </button>
            </div>
          </div>
        )}

        {resetProfileId !== null && (
          <div
            role="alertdialog"
            aria-label={text("profile.resetConfirm")}
            className="mt-3 border border-[#808080] bg-white p-3"
          >
            <p className="text-sm">{text("profile.resetConfirm")}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="min-h-11 border border-[#808080] px-3"
                onClick={() => {
                  setResetProfileId(null);
                  setResetConfirmed(false);
                }}
              >
                {text("profile.cancel")}
              </button>
              <button
                type="button"
                className="min-h-11 border border-[#808080] px-3"
                onClick={() => {
                  setResetConfirmed(true);
                  setConfirmedResetId(selectedId);
                  setResetProfileId(null);
                  void onResetConfirm(selectedId);
                }}
              >
                {text("profile.resetConfirmAction")}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 border border-[#808080] bg-[#d4d0c8] px-4"
          >
            {text("profile.cancel")}
          </button>
          <button
            type="button"
            onClick={() =>
              void onOk(selectedId, createName, renames, resetConfirmed ? confirmedResetId : null)
            }
            className="min-h-11 border border-[#808080] bg-[#d4d0c8] px-4"
          >
            {text("profile.ok")}
          </button>
        </div>
      </div>
    </div>
  );
}
