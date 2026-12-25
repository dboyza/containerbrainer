import { ArrowRight, CheckCircle2 } from "lucide-react";
import { paintOf } from "./Load";
import type { Workbench } from "./useWorkbench";
import { currentPractice, reviewDue } from "./learning";
import type { Progress, UnitSummary } from "./api";

export function placementEvidence(
  unit: UnitSummary | undefined,
  progress: Progress | undefined,
) {
  return (
    !!unit &&
    currentPractice(unit.revision, progress) &&
    !!progress?.demonstrated &&
    !reviewDue(unit.revision, progress)
  );
}

export function PlacementPage({ model }: { model: Workbench }) {
  const { catalog, state, openLesson, navigate } = model;
  const benchmarks = (catalog?.placement || []).map((item) => {
    const unit = catalog?.units.find((unit) => unit.id === item.unit_id);
    return {
      ...item,
      unit,
      demonstrated: placementEvidence(unit, state.progress[item.unit_id]),
    };
  });
  const next = benchmarks.find((item) => !item.demonstrated);
  return (
    <>
      <div className="page-heading">
        <h1>Find a good place to start.</h1>
        <p className="intro">
          Already know some Docker or Kubernetes? Try a mission from a familiar
          part of the course. Use the result to decide what to practice next;
          every lesson stays available.
        </p>
      </div>
      <section
        className={`placement-recommendation steel ${paintOf(catalog?.modules, next?.unit?.module) || "paint-0"}`}
      >
        <span className="small">
          {next
            ? "Suggested starting phase"
            : "All four missions are up to date"}
        </span>
        <h2>{next?.title || "Keep practicing."}</h2>
        <p>
          {next
            ? "You haven’t passed this part’s mission on your own yet, or it is due for review. Try the mission if the topic feels familiar, or start with its first lesson."
            : "You’ve passed every placement mission on your own. Incidents, practice exams, and review keep your skills fresh."}
        </p>
        <div className="button-row">
          {next ? (
            <>
              <button
                className="primary"
                onClick={() => void openLesson(next.unit_id)}
              >
                Try the mission <ArrowRight size={16} />
              </button>
              <button onClick={() => void openLesson(next.start_unit)}>
                Start the phase
              </button>
            </>
          ) : (
            <button className="primary" onClick={() => navigate("incidents")}>
              Open incident practice <ArrowRight size={16} />
            </button>
          )}
        </div>
      </section>
      <section aria-label="Placement benchmarks" className="placement-grid">
        {benchmarks.map((item, index) => (
          <article
            className={paintOf(catalog?.modules, item.unit?.module)}
            key={item.id}
          >
            <span className="stencil" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <h2>{item.title}</h2>
              {item.demonstrated && (
                <span className="placement-current">
                  <CheckCircle2 size={16} /> Passed on your own
                </span>
              )}
              <p>{item.summary}</p>
              <p className="muted small">{item.reason}</p>
              <p className="muted small">
                {item.unit?.minutes} minutes suggested,{" "}
                {item.unit?.runtime === "linux"
                  ? "Native Linux VMs"
                  : item.unit?.runtime === "docker"
                    ? "Docker / Compose"
                    : "Kubernetes cluster"}
              </p>
            </div>
            <div className="button-row">
              <button onClick={() => void openLesson(item.unit_id)}>
                Open mission <ArrowRight size={16} />
              </button>
              <button
                className="text-button"
                onClick={() => void openLesson(item.start_unit)}
              >
                Start with the lessons
              </button>
            </div>
          </article>
        ))}
      </section>
      <details className="explainer">
        <summary>How placement works</summary>
        <p>
          Pick a mission from a part of the course you already know, prepare its
          lab, and try it. Hints and the reference solution are there if you
          need them. But a pass with help does not count as placing out of that
          part.
        </p>
        <p>
          A part counts as placed only when you pass its mission on your own and
          it is not due for review. If you later fail a check, or the lesson is
          updated, that part comes back into view. If you opened help earlier,
          use Independent retake for a fresh try. This is a suggestion, not a
          guarantee that you know every topic in that part.
        </p>
      </details>
    </>
  );
}
