/**
 * Ramayana presentation of the falling words game. Display only: it reads
 * GameState and never changes scoring, lives, speed or typing.
 */
import { useState, type CSSProperties } from "react";
import arrow from "../../assets/ramayana/arrow.svg";
import rama from "../../assets/ramayana/rama.svg";
import ravana from "../../assets/ramayana/ravana.svg";
import { FALL_HEIGHT, type GameState, type GameWord } from "../../domain/game";

interface Clash {
  id: string;
  text: string;
  from: { x: number; y: number };
  meet: { x: number; y: number };
}

/** Percent from the left and from the bottom: an arc from Ravana to Rama. */
function position(w: GameWord) {
  const p = Math.min(w.y / FALL_HEIGHT, 1);
  return { p, x: 86 - 72 * p, y: 20 + 62 * Math.sin(Math.PI * p) - w.lane * 14 };
}

/** Tangent of the arc, assuming a stage about three times wider than tall. */
function heading(p: number): number {
  return (Math.atan2(-62 * Math.PI * Math.cos(Math.PI * p), -72 * 3) * 180) / Math.PI;
}

function clashFor(w: GameWord): Clash {
  const { x, y } = position(w);
  return { id: w.id, text: w.text, from: { x, y }, meet: { x: 50, y: 80 - w.lane * 14 } };
}

const SPARKS = Array.from({ length: 14 }, (_, i) => i);
const COLORS = ["#f59e0b", "#ef4444", "#3b82f6", "#22c55e"];

export function RamayanaStage({ run }: { run: GameState }) {
  const [seen, setSeen] = useState(run);
  const [clashes, setClashes] = useState<Clash[]>([]);
  const [shots, setShots] = useState(0);
  const [hits, setHits] = useState(0);

  // Compare with the last render to find cleared and landed words.
  if (seen !== run) {
    setSeen(run);
    if (run.cleared > seen.cleared) {
      const left = new Set(run.words.map((w) => w.id));
      const gone = seen.words.filter((w) => !left.has(w.id)).map(clashFor);
      setClashes((c) => [...c, ...gone]);
      setShots((n) => n + 1);
    }
    if (run.missed > seen.missed) setHits((n) => n + 1);
  }

  const newest = run.words[run.words.length - 1]?.id ?? "none";

  return (
    <div className="ram-stage rounded-xl border border-(--color-muted)" aria-hidden="true">
      <span
        key={`hit-${String(hits)}`}
        className={hits > 0 ? "ram-archer ram-left ram-hit" : "ram-archer ram-left"}
      >
        <img
          key={`shot-${String(shots)}`}
          src={rama}
          alt=""
          className={shots > 0 ? "ram-recoil" : ""}
        />
      </span>
      <span className="ram-archer ram-right">
        <img key={newest} src={ravana} alt="" className="ram-recoil" />
      </span>

      {run.words.map((w) => {
        const { p, x, y } = position(w);
        return (
          <span
            key={w.id}
            className="ram-shot"
            style={{ left: `${String(x)}%`, bottom: `${String(y)}%` }}
          >
            <span className="ram-word">{w.text}</span>
            <span className="ram-aim" style={{ transform: `rotate(${String(heading(p))}deg)` }}>
              <img src={arrow} alt="" className="ram-wobble" />
            </span>
          </span>
        );
      })}

      {clashes.map((c) => {
        const vars = {
          "--from-x": `${String(c.from.x)}%`,
          "--from-y": `${String(c.from.y)}%`,
          "--meet-x": `${String(c.meet.x)}%`,
          "--meet-y": `${String(c.meet.y)}%`,
        } as CSSProperties;
        return (
          <span key={c.id} className="ram-clash" style={vars}>
            <span className="ram-shot ram-fly ram-fly-ravana">
              <span className="ram-word">{c.text}</span>
              <img src={arrow} alt="" className="ram-flip" />
            </span>
            <span className="ram-shot ram-fly ram-fly-rama">
              <img src={arrow} alt="" />
            </span>
            <span className="ram-burst">
              {SPARKS.map((i) => (
                <i
                  key={i}
                  style={
                    {
                      "--angle": `${String((360 / SPARKS.length) * i)}deg`,
                      "--reach": `${String(i % 2 === 0 ? 90 : 55)}px`,
                      background: COLORS[i % COLORS.length],
                    } as CSSProperties
                  }
                />
              ))}
              <b
                onAnimationEnd={() => {
                  setClashes((all) => all.filter((o) => o.id !== c.id));
                }}
              />
            </span>
          </span>
        );
      })}
    </div>
  );
}
