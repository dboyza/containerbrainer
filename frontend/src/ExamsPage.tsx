import { Workspace } from "./Workspace";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Flag, Play } from "lucide-react";
import { api } from "./api";
import type { Assessment, Exam, ExamAttempt } from "./contracts.gen";
import type { Workbench } from "./useWorkbench";
import { Markdown } from "./teaching";

export function ExamsPage({ model }: { model: Workbench }) {
  const {
    catalog,
    state,
    examId,
    openExam,
    openLesson,
    perform,
    refresh,
    busy,
    setBusy,
    setError,
    setDialog,
    opened,
  } = model;
  const [now, setNow] = useState(() => Date.now());
  const [reviewTask, setReviewTask] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [reference, setReference] = useState<Record<string, string> | null>(
    null,
  );
  const [evidence, setEvidence] = useState<Assessment | null>(null);
  const exam = catalog?.exams.find((item) => item.id === examId);
  const attempts = state.exams
    .filter((item) => item.exam_id === examId)
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at));
  const running = attempts.find((item) =>
    ["active", "grading"].includes(item.state),
  );
  const attempt =
    running || attempts.find((item) => item.id === reportId) || attempts[0];
  const active = attempt?.state === "active" || attempt?.state === "grading";
  const lab = state.labs.find((item) => item.unit_id === exam?.unit_id);
  const operation = state.operations.find(
    (item) =>
      item.lab_id === lab?.id &&
      ["running", "queued", "canceling"].includes(item.state),
  );
  const selected =
    exam?.tasks.find(
      (item) => item.id === (active ? attempt.selected_task : reviewTask),
    ) || exam?.tasks[0];
  const remaining = attempt
    ? Math.min(
        (exam?.minutes || 120) * 60,
        Math.max(0, Math.ceil((Date.parse(attempt.deadline) - now) / 1000)),
      )
    : 0;
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!attempt?.assessment_id) return;
    let alive = true;
    api<Assessment>(`/exam-attempts/${attempt.id}/evidence`)
      .then((value) => {
        if (alive) setEvidence(value);
      })
      .catch((error) => alive && setError(error.message));
    return () => {
      alive = false;
    };
  }, [attempt?.id, attempt?.assessment_id, setError]);
  const action = async (path: string, body: object = {}) => {
    const sequence = opened.current;
    setBusy("Exam operation");
    setError("");
    try {
      await api<ExamAttempt>(path, body);
      await refresh();
    } catch (error) {
      if (sequence === opened.current) setError((error as Error).message);
    } finally {
      if (sequence === opened.current) setBusy("");
    }
  };
  const choose = (id: string) => {
    if (attempt?.state === "active")
      void action(`/exam-attempts/${attempt.id}/tasks`, {
        selected_task: id,
        flagged: attempt.flagged,
      });
    else setReviewTask(id);
  };
  const confirm = (abandon: boolean) => {
    if (!attempt) return;
    setDialog({
      title: abandon
        ? "Abandon this timed attempt?"
        : "Submit your final work?",
      body: abandon
        ? "This attempt will be retained without a score. A new timed attempt requires a fresh fixture; your workspace is backed up during Independent retake."
        : "ContainerBrainer will capture the final runtime evidence and produce your weighted task report. Leave the files and lab unchanged while grading runs.",
      action: () => {
        setDialog(null);
        void action(
          `/exam-attempts/${attempt.id}/${abandon ? "abandon" : "finish"}`,
          { action: abandon ? "abandon" : "finish", confirmed: true },
        );
      },
    });
  };
  const toExams = (
    <button className="text-button" onClick={() => openExam(null)}>
      <ArrowLeft size={16} /> All practice exams
    </button>
  );
  if (!exam)
    return (
      <>
        <div className="page-heading">
          <h1>Work against a clear deadline.</h1>
          <p className="intro">
            Two CKAD-style, two CKA-style, and two CKS-style exams, each with
            eight hands-on tasks on a real cluster. Your results show which
            lessons to revisit.
          </p>
        </div>
        <ol className="exam-rules" aria-label="How a practice exam works">
          <li>
            <strong>Prepare the environment</strong> This can take a few
            minutes, and the timer has not started yet.
          </li>
          <li>
            <strong>Start the 120-minute timer</strong> Work in your lab
            terminal. Reloading the browser does not pause it.
          </li>
          <li>
            <strong>Submit, or let time run out</strong> ContainerBrainer checks
            the final state of each task and scores it. Keep ContainerBrainer
            running until then.
          </li>
        </ol>
        <p className="small muted">
          These are original practice tasks without proctoring. A score here is
          not an official result or a prediction of one.
        </p>
        {TRACKS.map(({ track, paint, summary }) => (
          <section
            className={`exam-track ${paint}`}
            key={track}
            aria-label={`${track} practice exams`}
          >
            <header>
              <span className="stencil">{track}</span>
              <p>{summary}</p>
            </header>
            <div>
              {catalog?.exams
                .filter((item) => item.track === track)
                .map((item) => {
                  const latest = state.exams
                    .filter((attempt) => attempt.exam_id === item.id)
                    .sort(
                      (a, b) =>
                        Date.parse(b.started_at) - Date.parse(a.started_at),
                    )[0];
                  return (
                    <article className="exam-ticket" key={item.id}>
                      <div>
                        <h2>{item.title}</h2>
                        <p className="muted">
                          {item.tasks.length} tasks, {item.minutes} minutes
                        </p>
                        <PointsBar
                          tasks={item.tasks}
                          scores={
                            latest?.state === "finished"
                              ? latest.task_scores
                              : undefined
                          }
                        />
                      </div>
                      <div>
                        {latest && (
                          <span className="latest small muted">
                            {latest.score !== null ? (
                              <>
                                Latest score <strong>{latest.score}/100</strong>
                              </>
                            ) : (
                              `Latest attempt: ${latest.state}`
                            )}
                          </span>
                        )}
                        <button onClick={() => openExam(item.id)}>
                          {latest?.state === "active"
                            ? "Continue timed attempt"
                            : "Open practice"}
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </article>
                  );
                })}
            </div>
          </section>
        ))}
      </>
    );
  const paint = TRACKS.find((item) => item.track === exam.track)?.paint ?? "";
  const heading = (
    <header className="exam-heading">
      {toExams}
      <h1>{exam.title}</h1>
      <p>
        {exam.track} practice: {exam.tasks.length} tasks, {exam.minutes}{" "}
        minutes, one isolated environment
      </p>
    </header>
  );
  const introduction = (
    <section aria-label="Exam introduction">
      <h2>Before any task</h2>
      <Markdown>{exam.introduction}</Markdown>
    </section>
  );
  const policy = (
    <details className="explainer">
      <summary>Allowed references and timing policy</summary>
      <Markdown>{exam.reference_policy}</Markdown>
      <p className="muted small">
        The persisted deadline keeps running when this browser is closed. Keep
        the foreground launcher running. Technical failures invalidate the
        attempt without assigning a zero; Independent retake restores a fresh
        fixture with a backup of your work.
      </p>
    </details>
  );
  const tasks = (
    <div className="exam-layout">
      <nav className="exam-tasks" aria-label="Exam tasks">
        {exam.tasks.map((task, index) => (
          <button
            key={task.id}
            className={selected?.id === task.id ? "selected" : ""}
            aria-current={selected?.id === task.id ? "step" : undefined}
            disabled={
              attempt?.state === "grading" ||
              !!busy ||
              (attempt?.state === "active" && remaining === 0)
            }
            onClick={() => choose(task.id)}
          >
            <span
              className={`exam-task-number ${taskTone(
                attempt?.task_scores[task.id],
                task.weight,
              )}`}
            >
              {index + 1}
            </span>
            <span>
              <strong>{task.title}</strong>
              <small>
                {attempt?.task_scores[task.id] !== undefined
                  ? `${attempt.task_scores[task.id]} of ${task.weight} points`
                  : `${task.weight} points`}
              </small>
            </span>
            {attempt?.flagged.includes(task.id) && (
              <Flag size={16} aria-label="Flagged" />
            )}
          </button>
        ))}
      </nav>
      {selected && (
        <section className="panel exam-task">
          <div className="section-heading">
            <span className="eyebrow">
              Task {exam.tasks.indexOf(selected) + 1}, {selected.weight} points
            </span>
            {attempt?.state === "active" && (
              <button
                className="text-button"
                aria-pressed={attempt.flagged.includes(selected.id)}
                disabled={!!busy || remaining === 0}
                onClick={() =>
                  void action(`/exam-attempts/${attempt.id}/tasks`, {
                    selected_task: selected.id,
                    flagged: attempt.flagged.includes(selected.id)
                      ? attempt.flagged.filter((id) => id !== selected.id)
                      : [...attempt.flagged, selected.id],
                  })
                }
              >
                <Flag size={16} />
                {attempt.flagged.includes(selected.id)
                  ? "Flagged for review"
                  : "Flag for review"}
              </button>
            )}
          </div>
          <h2>{selected.title}</h2>
          <Markdown>{selected.brief}</Markdown>
          {!active && attempt?.state === "finished" && (
            <div className="exam-remediation">
              <h3>Observed evidence</h3>
              {evidence?.id === attempt.assessment_id ? (
                evidence.evidence
                  .filter((item) => selected.criteria.includes(item.criterion))
                  .map((item) => (
                    <article
                      key={item.criterion}
                      className={`evidence-card ${item.status}`}
                    >
                      <div className="evidence-title">
                        <span className={`status-label ${item.status}`}>
                          {item.status === "pass"
                            ? "Passed"
                            : item.status === "fail"
                              ? "Needs attention"
                              : "Could not check"}
                        </span>
                        <h4>{item.title}</h4>
                      </div>
                      {item.status !== "pass" && (
                        <p className="diagnostic">{item.diagnostic}</p>
                      )}
                      <details className="exam-evidence">
                        <summary>Check details</summary>
                        <dl>
                          <dt>Expected</dt>
                          <dd>{item.expected}</dd>
                          <dt>Observed</dt>
                          <dd>
                            <pre>
                              {item.observed || "No output was returned."}
                            </pre>
                          </dd>
                        </dl>
                        {item.details && <pre>{item.details}</pre>}
                      </details>
                    </article>
                  ))
              ) : (
                <p className="muted">Loading the saved assessment.</p>
              )}
              <h3>Targeted practice</h3>
              <div className="button-row">
                {selected.remediation.map((id) => (
                  <button key={id} onClick={() => void openLesson(id)}>
                    {catalog?.units.find((unit) => unit.id === id)?.title || id}
                    <ArrowRight size={15} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
  const runningPage = active && (
    <div className="exam-page">
      <section
        className="panel exam-toolbar running"
        aria-label="Exam controls"
      >
        <div className={`exam-clock ${remaining < 600 ? "low" : ""}`}>
          <strong>
            {attempt.state === "grading" ? "Grading" : clock(remaining)}
          </strong>
          <span className="small">
            {attempt.state === "grading"
              ? "Keep the lab unchanged"
              : "remaining"}
          </span>
        </div>
        <div className="button-row">
          <button
            className="text-button danger"
            disabled={!!busy || attempt.state !== "active"}
            onClick={() => confirm(true)}
          >
            Abandon
          </button>
          <button
            className="primary"
            disabled={!!busy || attempt.state !== "active" || remaining === 0}
            onClick={() => confirm(false)}
          >
            Submit attempt
          </button>
        </div>
      </section>
      {heading}
      {introduction}
      <PointsBar tasks={exam.tasks} current={selected?.id} />
      {tasks}
      {policy}
    </div>
  );
  const prepared = lab?.state === "ready";
  const ready = prepared && !state.exam_readiness[exam.id];
  const page = runningPage || (
    <div className={`exam-page ${paint}`}>
      {heading}
      {attempt && (
        <section className="exam-result" aria-label="Exam report">
          <div className="exam-score">
            <h2>
              {attempt.score !== null
                ? `${attempt.score} / 100`
                : "No score assigned"}
            </h2>
            <div>
              <p>
                {attempt.state === "finished"
                  ? "Your score, by task."
                  : "This attempt was saved without a score."}{" "}
                {attempt.reason}
              </p>
              <p className="muted small">
                Started {new Date(attempt.started_at).toLocaleString()}
                {attempt.finished_at &&
                  `, finished ${new Date(attempt.finished_at).toLocaleString()}`}
              </p>
            </div>
            {attempts.length > 1 && (
              <label className="exam-history">
                Saved attempt
                <select
                  aria-label="Saved exam attempt"
                  value={attempt?.id}
                  onChange={(event) => setReportId(event.target.value)}
                >
                  {attempts.map((item) => (
                    <option key={item.id} value={item.id}>
                      {new Date(item.started_at).toLocaleString()} -{" "}
                      {item.state}
                      {item.score !== null ? ` - ${item.score}/100` : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <PointsBar
            tall
            tasks={exam.tasks}
            scores={
              attempt.state === "finished" ? attempt.task_scores : undefined
            }
            current={selected?.id}
          />
          <p className="muted">
            Choose a task below to see what was checked and which lessons to
            revisit.
          </p>
        </section>
      )}
      {attempt && tasks}
      <div className="exam-brief">
        <div>
          {attempt?.state === "finished" && (
            <section className="panel" aria-label="Exam review">
              <Markdown>{exam.debrief}</Markdown>
            </section>
          )}
          {attempt && (
            <button
              disabled={!!busy}
              style={{ justifySelf: "start" }}
              onClick={() =>
                setDialog({
                  title: "Reveal the exam reference?",
                  body: "The reference is for deliberate review after an attempt. It will not overwrite your workspace. A fresh independent retake is required before another timed attempt.",
                  action: () => {
                    setDialog(null);
                    const sequence = opened.current;
                    void api<Record<string, string>>(
                      `/units/${exam.unit_id}/reference`,
                      { action: "reference", confirmed: true },
                    )
                      .then((value) => {
                        if (sequence === opened.current) setReference(value);
                        return refresh();
                      })
                      .catch((error) => {
                        if (sequence === opened.current)
                          setError(error.message);
                      });
                  },
                })
              }
            >
              Review reference solution
            </button>
          )}
          {reference && (
            <section className="panel">
              <h2>Reference solution</h2>
              <p className="muted">
                Compare the observed boundaries with your own repair. These
                files have not replaced your workspace.
              </p>
              {Object.entries(reference).map(([name, contents]) => (
                <details key={name}>
                  <summary>{name}</summary>
                  <pre>{contents}</pre>
                </details>
              ))}
            </section>
          )}
          {!attempt && (
            <section className="panel" aria-label="About this exam">
              <Markdown>{exam.concept}</Markdown>
            </section>
          )}
          {introduction}
          {policy}
        </div>
        <section className="panel exam-toolbar" aria-label="Exam controls">
          <div className="exam-face">
            <strong>{clock(exam.minutes * 60)}</strong>
            <span>{ready ? "Ready to start" : "The clock is not running"}</span>
          </div>
          <ol className="exam-steps">
            <li>
              <strong>
                {ready
                  ? "Environment ready"
                  : attempt
                    ? "Try this exam again"
                    : "Prepare before starting the clock"}
              </strong>
              <p className="muted small" role="status">
                {operation
                  ? lab?.resources.stage || "Preparing the environment…"
                  : prepared
                    ? state.exam_readiness[exam.id] ||
                      "Start the timer when you are ready to begin."
                    : attempt
                      ? "Independent retake resets the environment for a fresh timed attempt."
                      : "Preparing does not count toward your 120 minutes."}
              </p>
              <button
                className={ready ? "" : "primary"}
                disabled={!!busy || !!operation}
                onClick={() =>
                  void perform(
                    attempt ? "retake" : "prepare",
                    false,
                    exam.unit_id,
                  )
                }
              >
                {attempt ? "Independent retake" : "Prepare environment"}
              </button>
            </li>
            <li>
              <button
                className="primary"
                disabled={!!busy || !!operation || !ready}
                onClick={() => void action(`/exams/${exam.id}/start`)}
              >
                <Play size={16} /> Start 120-minute attempt
              </button>
            </li>
          </ol>
        </section>
      </div>
      {!attempt && (
        <section className="exam-preview" aria-labelledby="preview-title">
          <h2 id="preview-title">Preview the tasks</h2>
          <p className="muted">
            For an unseen attempt, prepare the environment and start the timer
            before reading the tasks.
          </p>
          <PointsBar tasks={exam.tasks} current={selected?.id} />
          {tasks}
        </section>
      )}
    </div>
  );
  // A timed attempt works like a lab: the tasks sit beside the exam's own shells.
  return active && lab ? (
    <Workspace
      model={model}
      unitId={exam.unit_id}
      runtime={
        catalog?.units.find((unit) => unit.id === exam.unit_id)?.runtime ??
        "kubernetes"
      }
      retake={false}
      paint={paint}
    >
      {page}
    </Workspace>
  ) : (
    page
  );
}

function taskTone(score: number | undefined, weight: number) {
  if (score === undefined) return "";
  if (score >= weight) return "pass";
  if (score > 0) return "partial";
  return "fail";
}

const TRACKS = [
  {
    track: "CKAD",
    paint: "paint-2",
    summary: "Build, release, and repair an application on Kubernetes.",
  },
  {
    track: "CKA",
    paint: "paint-4",
    summary: "Run and recover a native Linux cluster.",
  },
  {
    track: "CKS",
    paint: "paint-5",
    summary: "Secure a cluster and the workloads on it.",
  },
];

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** One hundred points to scale: a block per task, as wide as its weight, filled by its score. */
function PointsBar({
  tasks,
  scores,
  current,
  tall = false,
}: {
  tasks: Exam["tasks"];
  scores?: Record<string, number>;
  current?: string;
  tall?: boolean;
}) {
  return (
    <div
      className={`points ${scores ? "graded" : ""} ${tall ? "tall" : ""}`}
      aria-hidden="true"
    >
      {tasks.map((task) => (
        <i
          key={task.id}
          className={task.id === current ? "current" : ""}
          style={
            {
              "--weight": task.weight,
              "--earned": `${((scores?.[task.id] ?? 0) / task.weight) * 100}%`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
