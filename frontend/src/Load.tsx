import type { Module, Progress, UnitSummary } from "./api";
import { currentPractice } from "./learning";

export const two = (value: number) => String(value).padStart(2, "0");

/** The paint class for a module's phase; the color follows the learner everywhere. */
export function paintOf(modules: Module[] | undefined, module?: number) {
  const phase = modules?.find((item) => item.id === module)?.phase;
  return phase === undefined ? "" : `paint-${phase}`;
}

/** One cell per activity, filled once practiced. The text beside it carries the count. */
export function LoadBar({
  units,
  progress,
  next,
}: {
  units: UnitSummary[];
  progress: Record<string, Progress>;
  next?: string;
}) {
  return (
    <span className="loadbar" aria-hidden="true">
      {units.map((unit) => (
        <i
          key={unit.id}
          className={
            currentPractice(unit.revision, progress[unit.id])
              ? "done"
              : unit.id === next
                ? "next"
                : ""
          }
        />
      ))}
    </span>
  );
}

/** The whole course on one line, its cells grouped and painted by phase. */
export function CourseLoad({
  modules,
  course,
  progress,
  next,
}: {
  modules: Module[];
  course: UnitSummary[];
  progress: Record<string, Progress>;
  next?: string;
}) {
  const phases = [...new Set(modules.map((module) => module.phase))].sort();
  return (
    <div className="course-load" aria-hidden="true">
      {phases.map((phase) => {
        const units = course.filter(
          (unit) =>
            modules.find((item) => item.id === unit.module)?.phase === phase,
        );
        return (
          <span
            key={phase}
            className={`paint-${phase}`}
            style={{ flex: `${units.length} 1 0` }}
          >
            <LoadBar units={units} progress={progress} next={next} />
          </span>
        );
      })}
    </div>
  );
}
