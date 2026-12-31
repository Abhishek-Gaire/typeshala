/** Single settings screen on the existing Settings shape (spec 0009, 0023). */
import type { LayoutId, Theme, UiLanguage } from "../../domain/datastore";
import type { PromptSize } from "../../styles/tokens";
import type { StringKey } from "../../i18n/keys";
import type { VersionState } from "../../hooks/useUiSettings";
import { VersionLine } from "../../components/VersionLine";

export interface SettingsViewProps {
  theme: Theme;
  locale: UiLanguage;
  layout: LayoutId;
  sound: boolean;
  promptSize: PromptSize;
  /** Running app version, or null unless the read succeeded (spec 0023). */
  version: string | null;
  versionState: VersionState;
  text: (key: StringKey) => string;
  onTheme: (theme: Theme) => void;
  onLocale: (locale: UiLanguage) => void;
  onLayout: (layout: LayoutId) => void;
  onSound: (sound: boolean) => void;
  onPromptSize: (size: PromptSize) => void;
  onGetUpdates: () => void;
}

function Group(props: { label: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 md:grid md:grid-cols-[11rem_1fr] md:items-center md:gap-6">
      <h2 className="mb-2 text-base font-semibold md:mb-0">{props.label}</h2>
      <div role="group" aria-label={props.label}>
        {props.children}
      </div>
    </section>
  );
}

interface Option<T> {
  value: T;
  label: StringKey;
  /** Decorative sample shown above the label. */
  sample?: string;
}

/** One-of-many control. Selection is shown by fill and exposed via aria-pressed. */
function Choices<T extends string | boolean>(props: {
  options: readonly Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
  text: (key: StringKey) => string;
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-(--color-keyface) p-1">
      {props.options.map((o) => {
        const on = o.value === props.selected;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            onClick={() => {
              props.onSelect(o.value);
            }}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-sm leading-tight font-semibold ${
              on ? "bg-(--color-brand) text-(--color-surface)" : "hover:bg-(--color-chrome)"
            }`}
          >
            {o.sample && (
              <span aria-hidden="true" className="text-3xl leading-10">
                {o.sample}
              </span>
            )}
            {props.text(o.label)}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsView(props: SettingsViewProps) {
  const { text } = props;
  return (
    <div>
      <Group label={text("settings.layout")}>
        <Choices<LayoutId>
          text={text}
          selected={props.layout}
          onSelect={props.onLayout}
          options={[
            { value: "qwerty", label: "layout.english", sample: "Aa" },
            { value: "romanized", label: "layout.romanized", sample: "अ" },
            { value: "traditional", label: "layout.traditional", sample: "क" },
          ]}
        />
      </Group>
      <Group label={text("settings.language")}>
        <Choices<UiLanguage>
          text={text}
          selected={props.locale}
          onSelect={props.onLocale}
          options={[
            { value: "en", label: "lang.english" },
            { value: "ne", label: "lang.nepali" },
          ]}
        />
      </Group>
      <Group label={text("settings.theme")}>
        <Choices<Theme>
          text={text}
          selected={props.theme}
          onSelect={props.onTheme}
          options={[
            { value: "light", label: "theme.light" },
            { value: "dark", label: "theme.dark" },
            { value: "system", label: "theme.system" },
          ]}
        />
      </Group>
      <Group label={text("settings.sound")}>
        <Choices<boolean>
          text={text}
          selected={props.sound}
          onSelect={props.onSound}
          options={[
            { value: true, label: "sound.on" },
            { value: false, label: "sound.off" },
          ]}
        />
      </Group>
      <Group label={text("settings.promptSize")}>
        <Choices<PromptSize>
          text={text}
          selected={props.promptSize}
          onSelect={props.onPromptSize}
          options={[
            { value: "standard", label: "size.standard" },
            { value: "large", label: "size.large" },
          ]}
        />
      </Group>
      <Group label={text("settings.about")}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--color-chrome) pt-3">
          <div>
            <VersionLine version={props.version} versionState={props.versionState} text={text} />
            <p className="mt-1 text-sm">{text("about.platforms")}</p>
          </div>
          <button
            type="button"
            onClick={props.onGetUpdates}
            className="min-h-12 rounded-xl border border-(--color-chrome) px-4 text-sm font-semibold hover:bg-(--color-keyface)"
          >
            {text("settings.getUpdates")}
          </button>
        </div>
      </Group>
    </div>
  );
}
