import { currentPractice, reviewDue } from "./learning";
import { ArrowRight, Check, ChevronDown, Minus, RotateCcw } from "lucide-react";
import { CourseLoad, two } from "./Load";
import { UnitRow } from "./UnitRow";
import type { Workbench } from "./useWorkbench";
import type { Progress, UnitSummary } from "./api";
export function ProgressPage({ model }: { model: Workbench }) {
  const {
    state,
    units,
    catalog,
    completed,
    demonstrated,
    openLesson,
    navigate,
  } = model;
  const touched = units.filter(
    (unit) =>
      state.progress[unit.id]?.viewed || state.progress[unit.id]?.practiced,
  );
  const due = units.filter((unit) =>
    reviewDue(unit.revision, state.progress[unit.id]),
  ).length;
  const groups = (catalog?.modules || [])
    .map((module) => ({
      module,
      // Counts use lessons and missions, as the course page and sidebar do.
      all: model.course.filter((unit) => unit.module === module.id),
      shown: touched.filter((unit) => unit.module === module.id),
    }))
    .filter((group) => group.shown.length);
  const unitRow = (unit: UnitSummary) => (
    <UnitRow
      key={unit.id}
      unit={unit}
      progress={state.progress[unit.id]}
      onOpen={openLesson}
    />
  );
  return (
    <>
      <div className="page-heading">
        <h1>See what you’ve practiced.</h1>
        <p className="intro">
          A passing check means your lab met the task’s requirements. Missions
          passed without in-app hints are recorded separately. These results do
          not grade your reasoning or guarantee that you can repeat a task
          later.
        </p>
      </div>
      <div className="course-record">
        <div className="record-figures">
          <div>
            <strong>{completed}</strong> of {model.course.length} practiced
          </div>
          <div>
            <strong>{demonstrated}</strong> passed without in-app help
          </div>
          <button
            className="text-button"
            onClick={() => navigate("review")}
            disabled={!due}
          >
            <strong>{due}</strong> due for review
          </button>
        </div>
        <CourseLoad
          modules={catalog?.modules ?? []}
          course={model.course}
          progress={state.progress}
          next={model.continueUnit?.id}
        />
      </div>
      <section className="progress-groups" aria-label="Your activity">
        <h2>Your activity by module</h2>
        {groups.length ? (
          <>
            <ul className="record-legend">
              {LEGEND.map(([tone, label]) => (
                <li key={label} className="paint-0">
                  <RecordCell tone={tone} /> {label}
                </li>
              ))}
            </ul>
            {groups.map(({ module, all, shown }) => {
              const done = all.filter((unit) =>
                currentPractice(unit.revision, state.progress[unit.id]),
              ).length;
              return (
                <details
                  className={`record-row paint-${module.phase}`}
                  key={module.id}
                >
                  <summary>
                    <span className="paint-tile">{two(module.id)}</span>
                    <strong>{module.title}</strong>
                    <span className="record-cells" aria-hidden="true">
                      {all.map((unit) => (
                        <RecordCell
                          key={unit.id}
                          tone={cellTone(unit, state.progress[unit.id])}
                        />
                      ))}
                    </span>
                    <span
                      className="record-count"
                      aria-label={`${done} of ${all.length} activities practiced`}
                    >
                      {done}/{all.length}
                    </span>
                    <ChevronDown size={18} />
                  </summary>
                  <div className="module-lessons">{shown.map(unitRow)}</div>
                </details>
              );
            })}
          </>
        ) : (
          <div className="empty-state">
            <h3>Nothing here yet.</h3>
            <p>Open a lesson, prepare its lab, and check your work.</p>
            <button className="primary" onClick={() => navigate("course")}>
              Browse the course <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>
    </>
  );
}

type Tone = "alone" | "done" | "due" | "open" | "new";
const LEGEND: [Tone, string][] = [
  ["alone", "Passed without in-app help"],
  ["done", "Practiced"],
  ["due", "Due for review"],
  ["open", "Opened"],
  ["new", "Not opened"],
];

function cellTone(unit: UnitSummary, progress?: Progress): Tone {
  if (progress?.practiced && reviewDue(unit.revision, progress)) return "due";
  if (progress?.demonstrated) return "alone";
  if (progress?.practiced) return "done";
  return progress?.viewed ? "open" : "new";
}

function RecordCell({ tone }: { tone: Tone }) {
  return (
    <span className={`record-cell ${tone}`} aria-hidden="true">
      {tone === "due" ? (
        <RotateCcw size={15} />
      ) : tone === "alone" || tone === "done" ? (
        <Check size={16} />
      ) : tone === "open" ? (
        <Minus size={14} />
      ) : null}
    </span>
  );
}
