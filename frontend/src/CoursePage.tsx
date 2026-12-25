import { coursePhases, currentPractice, glossaryMatches } from "./learning";
import { LoadBar, paintOf, two } from "./Load";
import { UnitRow } from "./UnitRow";
import type { Workbench } from "./useWorkbench";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import type { UnitSummary } from "./api";
import { InPageLink } from "./InPageLink";
export function CoursePage({ model }: { model: Workbench }) {
  const {
    catalog,
    lesson,
    search,
    units,
    filtered,
    state,
    openLesson,
    continueUnit,
    library,
    openReference,
    course,
  } = model;
  const terms = glossaryMatches(library?.glossary ?? [], search);
  const openModule = lesson?.module ?? continueUnit?.module ?? 0;
  const phases = coursePhases(catalog?.modules ?? []);
  const unitRow = (unit: UnitSummary) => (
    <UnitRow
      key={unit.id}
      unit={unit}
      progress={state.progress[unit.id]}
      onOpen={openLesson}
      next={unit.id === continueUnit?.id}
    />
  );
  const practiced = (unit: UnitSummary) =>
    currentPractice(unit.revision, state.progress[unit.id]);
  return (
    <>
      <div className="page-heading">
        <h1>Your course</h1>
        <p className="intro">
          Start with the first lesson, or choose a topic you want to practice.
          Each module ends with a mission where you try the skills without
          step-by-step instructions.
        </p>
      </div>
      {!search && (
        <nav className="phase-jump" aria-label="Course phases">
          {phases.map((item) => (
            <InPageLink
              key={item.phase}
              target={`phase-${item.phase}`}
              className={`paint-${item.phase}`}
            >
              {item.title}
              <span className="phase-stack" aria-hidden="true">
                {catalog?.modules
                  .filter((module) => module.phase === item.phase)
                  .map((module) => {
                    const own = course.filter(
                      (unit) => unit.module === module.id,
                    );
                    return (
                      <i
                        key={module.id}
                        className={
                          own.length > 0 && own.every(practiced)
                            ? "done"
                            : module.id === continueUnit?.module
                              ? "next"
                              : ""
                        }
                      />
                    );
                  })}
              </span>
            </InPageLink>
          ))}
        </nav>
      )}
      {search ? (
        <section className="panel">
          <div className="section-heading">
            <h2>Search results</h2>
            <span className="muted small" role="status">
              {filtered.length === 1
                ? "1 lesson"
                : `${filtered.length} lessons`}
              {terms.length > 0 &&
                ` and ${terms.length === 1 ? "1 glossary term" : `${terms.length} glossary terms`}`}{" "}
              for “{search}”
            </span>
          </div>
          {terms.length > 0 && (
            <div
              className="search-terms"
              aria-label="Glossary matches"
              role="group"
            >
              <div className="search-terms-heading">
                <span className="eyebrow">
                  <BookOpen size={13} aria-hidden="true" /> In the glossary
                </span>
                <button
                  className="text-button"
                  onClick={() =>
                    openReference(`term/?${encodeURIComponent(search.trim())}`)
                  }
                >
                  {terms.length === 1
                    ? "Open in the glossary"
                    : `All ${terms.length} matching terms`}
                  <ArrowRight size={14} />
                </button>
              </div>
              <ul>
                {terms.slice(0, 4).map((term) => (
                  <li key={term.id}>
                    <button
                      className="search-term"
                      onClick={() => openReference(`term/${term.id}`)}
                    >
                      <strong>{term.term}</strong>
                      <span>{term.definition}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {filtered.length ? (
            filtered.map((unit) => (
              <UnitRow
                key={unit.id}
                unit={unit}
                progress={state.progress[unit.id]}
                onOpen={openLesson}
                showModule
                paint={paintOf(catalog?.modules, unit.module)}
              />
            ))
          ) : (
            <p className="muted">
              No lessons match “{search}”. Try a concept such as container,
              storage, or networking.
            </p>
          )}
        </section>
      ) : (
        phases.map(({ phase, title }) => {
          const phaseUnits = course.filter((unit) =>
            catalog?.modules.some(
              (module) => module.id === unit.module && module.phase === phase,
            ),
          );
          const phaseDone = phaseUnits.filter(practiced).length;
          return (
            <section
              className={`course-phase paint-${phase}`}
              id={`phase-${phase}`}
              key={phase}
            >
              <div className="phase-label">
                <span className="stencil" aria-hidden="true">
                  {phase}
                </span>
                <h2>{title}</h2>
                <LoadBar
                  units={phaseUnits}
                  progress={state.progress}
                  next={continueUnit?.id}
                />
                <span className="phase-progress">
                  {phaseDone} of {phaseUnits.length} activities practiced
                </span>
              </div>
              <div className="module-stack">
                {catalog?.modules
                  .filter((module) => module.phase === phase)
                  .map((module) => {
                    const moduleUnits = course.filter(
                      (unit) => unit.module === module.id,
                    );
                    const done = moduleUnits.filter(practiced).length;
                    return (
                      <details
                        className={`module ${module.id === continueUnit?.module ? "here" : ""}`}
                        key={module.id}
                        open={module.id === openModule}
                      >
                        <summary className="steel">
                          <span className="stencil">{two(module.id)}</span>
                          <span>
                            <strong>{module.title}</strong>
                            <span className="small">
                              {module.topics.join(", ")}
                            </span>
                          </span>
                          {moduleUnits.length > 0 ? (
                            <span
                              className="module-progress"
                              aria-label={`${done} of ${moduleUnits.length} activities practiced`}
                            >
                              {done}/{moduleUnits.length}
                              <LoadBar
                                units={moduleUnits}
                                progress={state.progress}
                                next={continueUnit?.id}
                              />
                            </span>
                          ) : (
                            <span />
                          )}
                          <ChevronDown size={20} />
                        </summary>
                        <div className="module-lessons">
                          {moduleUnits.map(unitRow)}
                          {!units.some((unit) => unit.module === module.id) && (
                            <p className="development-note">
                              This module is being authored in the current
                              development build.
                            </p>
                          )}
                        </div>
                      </details>
                    );
                  })}
              </div>
            </section>
          );
        })
      )}
    </>
  );
}
