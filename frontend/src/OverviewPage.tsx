import { ArrowRight, Clock3 } from "lucide-react";
import { coursePhases, currentPractice, reviewDue } from "./learning";
import { CourseLoad, paintOf, two } from "./Load";
import type { Workbench } from "./useWorkbench";
import { Yard } from "./Yard";

export function OverviewPage({ model }: { model: Workbench }) {
  const { state, busy, catalog, navigate, openLesson, continueUnit } = model;
  const returning = !!state.last_unit;
  const { course, demonstrated: independent } = model;
  const practiced = course.filter((unit) =>
    currentPractice(unit.revision, state.progress[unit.id]),
  );
  const due = model.units.filter((unit) =>
    reviewDue(unit.revision, state.progress[unit.id]),
  ).length;
  const modules = catalog?.modules ?? [];
  const here = modules.find((module) => module.id === continueUnit?.module);
  const loads = modules.map((module) => ({
    ...module,
    total: course.filter((unit) => unit.module === module.id).length,
    done: practiced.filter((unit) => unit.module === module.id).length,
  }));
  const phases = coursePhases(modules).map((phase) => {
    const own = loads.filter((module) => module.phase === phase.phase);
    return {
      ...phase,
      modules: own.length,
      total: own.reduce((sum, module) => sum + module.total, 0),
      done: own.reduce((sum, module) => sum + module.done, 0),
    };
  });
  const open = () => continueUnit && void openLesson(continueUnit.id);
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>
            {returning
              ? "Pick up where you left off."
              : "Learn to run a real application."}
          </h1>
          {returning && continueUnit ? (
            <div className={`hero-next ${paintOf(modules, here?.id)}`}>
              {here && (
                <span className="eyebrow">
                  Module {two(here.id)}: {here.title}
                </span>
              )}
              <h2>{continueUnit.title}</h2>
              <p>{continueUnit.summary}</p>
            </div>
          ) : (
            <p className="intro">
              Start with what a container is, then build up to running and
              recovering a Kubernetes cluster. Every lesson pairs a short
              explanation with a real terminal on this computer.
            </p>
          )}
          <div className="button-row hero-actions">
            <button
              className="primary large"
              disabled={!!busy || !continueUnit}
              onClick={open}
            >
              {returning ? "Continue lesson" : "Start learning"}
              <ArrowRight size={19} />
            </button>
            {returning ? (
              <span className="metadata">
                <span>
                  <Clock3 size={16} />
                  {continueUnit?.minutes} minutes
                </span>
              </span>
            ) : (
              <button
                className="text-button"
                onClick={() => navigate("placement")}
              >
                I already know some Docker
              </button>
            )}
          </div>
        </div>
        <Yard
          modules={loads}
          next={here?.id}
          fresh={!returning}
          onOpen={(module) =>
            module.id === here?.id ? open() : model.openCourse(module.phase)
          }
        />
      </section>

      {returning ? (
        <section className="course-record" aria-label="Your progress">
          <div className="record-figures">
            <button
              className="text-button"
              onClick={() => navigate("progress")}
            >
              <strong>{practiced.length}</strong> of {course.length} practiced
            </button>
            <button
              className="text-button"
              onClick={() => navigate("progress")}
            >
              <strong>{independent}</strong> passed without in-app help
            </button>
            <button className="text-button" onClick={() => navigate("review")}>
              <strong>{due}</strong> due for review
            </button>
          </div>
          <CourseLoad
            modules={modules}
            course={course}
            progress={state.progress}
            next={continueUnit?.id}
          />
        </section>
      ) : (
        <section
          className="foundations paint-0"
          aria-labelledby="foundations-title"
        >
          <div>
            <h2 id="foundations-title">What a container really is.</h2>
            <p className="muted">
              No Docker experience needed. Each foundations lab explains one
              idea with pictures you can step through. Then you try it in a real
              terminal beside the lesson.
            </p>
          </div>
          <ol aria-label="Foundations labs">
            {course
              .filter((unit) => unit.module === 0)
              .map((unit, index) => (
                <li key={unit.id}>
                  <button
                    className="foundation"
                    disabled={!!busy}
                    onClick={() => void openLesson(unit.id)}
                  >
                    <span className="stencil">{index + 1}</span>
                    <strong>{unit.title}</strong>
                    <span className="small muted">{unit.summary}</span>
                    <ArrowRight size={18} />
                  </button>
                </li>
              ))}
          </ol>
        </section>
      )}

      <section className="journey" aria-labelledby="journey-title">
        <div className="section-heading">
          <h2 id="journey-title">Where the course takes you</h2>
          <button className="text-button" onClick={() => navigate("course")}>
            Explore your course <ArrowRight size={16} />
          </button>
        </div>
        <ol>
          {phases.map((phase) => (
            <li key={phase.phase}>
              <button
                className={`journey-stop steel doors paint-${phase.phase}`}
                onClick={() => model.openCourse(phase.phase)}
              >
                <span className="stencil">{phase.phase}</span>
                <strong>{phase.title}</strong>
                <span className="small">
                  {phase.modules} {phase.modules === 1 ? "module" : "modules"},{" "}
                  {phase.done} of {phase.total} practiced
                </span>
                {returning && here?.phase === phase.phase && (
                  <span className="journey-here">You are here</span>
                )}
              </button>
            </li>
          ))}
        </ol>
      </section>

      {!returning && <LessonRhythm />}

      <p className="placement-invitation">
        Already know the basics?{" "}
        <button className="text-button" onClick={() => navigate("placement")}>
          Find your starting point <ArrowRight size={15} />
        </button>
      </p>
    </>
  );
}

const STEPS = [
  {
    title: "Understand",
    text: "Read a short, illustrated idea and predict what will happen.",
  },
  {
    title: "Try it",
    text: "Type real commands in the lab terminal beside the lesson.",
  },
  {
    title: "Check and explain",
    text: "Check what your lab does, then explain why it worked.",
  },
];

/** How a lesson works, beside a miniature of the screen it happens on. */
function LessonRhythm() {
  return (
    <section className="rhythm" aria-labelledby="rhythm-title">
      <h2 id="rhythm-title">One lesson at a time</h2>
      <div className="rhythm-grid">
        <div className="rhythm-model" aria-hidden="true">
          <div className="rhythm-read">
            <i />
            <i />
            <i className="short" />
            <svg viewBox="0 0 220 84">
              <rect x="1" y="16" width="78" height="48" fill="#1d62b0" />
              <rect x="1" y="64" width="78" height="5" fill="#0f3d73" />
              <rect x="141" y="16" width="78" height="48" fill="#0c726d" />
              <rect x="141" y="64" width="78" height="5" fill="#05423f" />
              <path
                d="M84 40h46m-9-7 9 7-9 7"
                fill="none"
                stroke="#17191a"
                strokeWidth="3"
              />
            </svg>
            <i />
            <i />
            <i className="short" />
          </div>
          <div className="rhythm-shell">
            <b>$</b> docker run hello-world{"\n"}Hello from Docker!{"\n"}
            <b>$</b> docker ps --all{"\n"}hello-world Exited (0){"\n"}
            <b>$</b> _
          </div>
          <div className="rhythm-check">
            <span>Ready</span>
            <span>Check work</span>
          </div>
        </div>
        <ol className="rhythm-steps">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="stencil" aria-hidden="true">
                {index + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
