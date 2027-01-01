/** Win95 style About box for the classic shell. Fixed chrome colors, so theme tokens do not apply. */
import type { StringKey } from "../i18n/keys";
import type { VersionState } from "../hooks/useUiSettings";
import { VersionLine } from "./VersionLine";

const RAISED = "border-2 border-t-white border-l-white border-b-[#404040] border-r-[#404040]";
const SUNKEN = "border-2 border-t-[#808080] border-l-[#808080] border-b-white border-r-white";
const PRESS =
  "active:border-t-[#404040] active:border-l-[#404040] active:border-b-white active:border-r-white";

export function AboutDialog({
  version,
  versionState,
  text,
  onClose,
}: {
  version: string | null;
  versionState: VersionState;
  text: (key: StringKey) => string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={text("about.title")}
        aria-describedby="about-body"
        tabIndex={-1}
        className={`${RAISED} flex max-h-full w-full max-w-md flex-col bg-[#d4d0c8] p-0.5 text-black shadow-[4px_4px_0_rgba(0,0,0,0.35)]`}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <div className="flex items-center gap-2 bg-linear-to-r from-[#000080] to-[#1084d0] py-1 pr-1 pl-2">
          <h2 className="flex-1 truncate text-sm font-bold text-white">{text("about.title")}</h2>
          {/* Mouse shortcut only: keyboard users have Escape and the Close button. */}
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={onClose}
            className={`${RAISED} ${PRESS} flex h-5 w-5 items-center justify-center bg-[#d4d0c8] text-xs leading-none font-bold text-black`}
          >
            {"\u2715"}
          </button>
        </div>

        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto p-4">
          <div className="flex items-center gap-4">
            <img
              src="/typeshala_app_icon.svg"
              alt=""
              width={64}
              height={64}
              className="h-16 w-16"
            />
            <div className="flex flex-col items-start">
              <p className="text-2xl leading-tight font-bold">{text("splash.name")}</p>
              <p className="text-sm">{text("about.createdBy")}</p>
              <VersionLine
                version={version}
                versionState={versionState}
                text={text}
                className="self-start! text-black"
              />
            </div>
          </div>

          <p id="about-body" className={`${SUNKEN} bg-white p-3 text-sm leading-relaxed`}>
            {text("about.body")}
          </p>

          <section className="border-t border-[#808080] pt-3 text-xs leading-relaxed">
            <h3 className="font-bold">{text("about.originalTitle")}</h3>
            <p>{text("about.originalCredit")}</p>
            <p className="mt-1">{text("about.originalNote")}</p>
          </section>

          <p className="text-xs leading-relaxed">{text("about.license")}</p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-40 flex-1 text-xs">{text("about.platforms")}</p>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className={`${RAISED} ${PRESS} ml-auto min-w-24 bg-[#d4d0c8] px-4 py-1 text-sm`}
            >
              {text("menu.close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
