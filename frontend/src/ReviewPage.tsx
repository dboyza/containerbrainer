import { ArrowRight, CalendarClock } from "lucide-react";
import { reviewDue, reviewNeeded } from "./learning";
import { paintOf } from "./Load";
import type { Workbench } from "./useWorkbench";
import { UnitRow } from "./UnitRow";

export function ReviewPage({ model }: { model: Workbench }) {
  const { units, state, catalog, openLesson, navigate } = model;
  const due = units.filter((unit) =>
    reviewDue(unit.revision, state.progress[unit.id]),
  );
  const upcoming = units
    .filter(
      (unit) =>
        state.progress[unit.id]?.review_at &&
        !reviewDue(unit.revision, state.progress[unit.id]),
    )
    .sort((a, b) =>
      (state.progress[a.id].review_at || "").localeCompare(
        state.progress[b.id].review_at || "",
      ),
    );
  // Reviews due on the same day share one heading.
  const days = new Map<string, typeof upcoming>();
  for (const unit of upcoming) {
    const day = new Date(state.progress[unit.id].review_at!).toDateString();
    days.set(day, [...(days.get(day) ?? []), unit]);
  }
  return (
    <>
      <div className="page-heading">
        <h1>Come back and try it again.</h1>
        <p className="intro">
          Before reopening a lesson, see what you remember. Explain why your
          last solution worked, then try the task again in a fresh lab.
        </p>
      </div>
      <section
        className="panel review-list"
        aria-label="Activities due for review"
      >
        <div className="section-heading">
          <h2>Ready to revisit</h2>
          <span className="muted small">
            {due.length} {due.length === 1 ? "activity" : "activities"}
          </span>
        </div>
        {due.length ? (
          due.map((unit) => (
            <div key={unit.id}>
              {reviewNeeded(unit.revision, state.progress[unit.id]) && (
                <p className="muted small">
                  The lesson revision changed; earlier evidence remains in your
                  record.
                </p>
              )}
              <UnitRow
                unit={unit}
                progress={state.progress[unit.id]}
                onOpen={openLesson}
                showModule
                paint={paintOf(catalog?.modules, unit.module)}
              />
            </div>
          ))
        ) : (
          <div className="empty-state">
            <CalendarClock size={32} />
            <h3>Nothing is due right now.</h3>
            <p>
              Your next practical assessment will create or update its review
              date.
            </p>
            <button onClick={() => navigate("course")}>
              Continue your course <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>
      <details className="explainer">
        <summary>How reviews are scheduled</summary>
        <p>
          Practice with help comes back after one day, and a mission passed
          without help comes back after seven days. A failed check, or a lesson
          that has been updated, comes back straight away. A check that could
          not run, or that ran while the lab was still changing, does not count
          as a mistake.
        </p>
        <p>
          Opening a review does not change your record: use Check work, or
          Independent retake on a mission or incident for a fresh attempt
          without earlier hints. The schedule helps you practice; it cannot
          prove you will remember something.
        </p>
      </details>
      {!!upcoming.length && (
        <section className="review-upcoming" aria-label="Upcoming reviews">
          <h2>Coming back later</h2>
          {[...days].map(([day, dayUnits]) => {
            const date = new Date(day);
            const part = (options: Intl.DateTimeFormatOptions) =>
              date.toLocaleDateString(undefined, options);
            return (
              <div className="review-day" key={day}>
                <h3>
                  <span>{part({ month: "short", day: "numeric" })}</span>{" "}
                  {part({ weekday: "long" })}
                </h3>
                <div>
                  {dayUnits.map((unit) => (
                    <UnitRow
                      key={unit.id}
                      unit={unit}
                      progress={state.progress[unit.id]}
                      onOpen={openLesson}
                      showModule
                      paint={paintOf(catalog?.modules, unit.module)}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
