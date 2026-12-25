import { Download, FolderArchive, ArrowRight } from "lucide-react";
import { ContinueProject } from "./ContinueProject";
import { paintOf, two } from "./Load";
import type { Workbench } from "./useWorkbench";

export function CheckpointsPage({ model }: { model: Workbench }) {
  const { state, catalog, openLesson, navigate } = model;
  return (
    <>
      <div className="page-heading">
        <h1>Your saved Dispatch projects.</h1>
        <p className="intro">
          When you pass a mission, ContainerBrainer saves a copy of your files
          and check results. This saved copy is called a checkpoint. You can
          download it or carry selected files into a later mission.
        </p>
      </div>
      {state.checkpoints.length > 0 && (
        <section className="portfolio-export">
          <div>
            <h2>Your Dispatch portfolio</h2>
            <p className="muted">
              Download your latest saved work from each completed mission,
              including your files, notes, check results, and a record of any
              hints you used.
            </p>
          </div>
          <a className="button-link" href="/api/portfolio/export" download>
            <Download size={16} /> Export project portfolio
          </a>
        </section>
      )}
      <section aria-labelledby="checkpoints-title">
        <div className="section-heading">
          <h2 id="checkpoints-title">Dispatch checkpoints</h2>
        </div>
        {state.checkpoints.length ? (
          state.checkpoints.map((item) => {
            const module = catalog?.units.find(
              (unit) => unit.id === item.unit_id,
            )?.module;
            return (
              <article
                className={`checkpoint-item ${paintOf(catalog?.modules, module) || "paint-0"}`}
                key={item.id}
              >
                <span className="checkpoint-stub stencil" aria-hidden="true">
                  {module === undefined ? "" : two(module)}
                </span>
                <div className="checkpoint-row">
                  <div>
                    <span
                      className={`status-label ${item.independent ? "pass" : ""}`}
                    >
                      {item.independent
                        ? "Passed without in-app help"
                        : "Practice with help"}
                    </span>
                    <h3>{item.title}</h3>
                    <p className="muted small">
                      {new Date(item.created_at).toLocaleString()} · Revision{" "}
                      {item.revision} · {item.file_count} source files
                    </p>
                    {item.excluded_count > 0 && (
                      <p className="muted small">
                        {item.excluded_count === 1
                          ? "1 file excluded."
                          : `${item.excluded_count} files excluded.`}{" "}
                        The archive manifest explains removed credential
                        documents and excluded files.
                      </p>
                    )}
                  </div>
                  <div className="button-row">
                    <a
                      className="button-link"
                      href={`/api/checkpoints/${item.id}/download`}
                      download
                    >
                      <Download size={16} /> Download checkpoint
                    </a>
                    <button
                      className="text-button"
                      onClick={() => void openLesson(item.unit_id)}
                    >
                      Review mission <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
                <details className="checkpoint-continue">
                  <summary>Continue in a later mission</summary>
                  <ContinueProject
                    model={model}
                    checkpoint={item.id}
                    module={module ?? 24}
                  />
                </details>
              </article>
            );
          })
        ) : (
          <div className="empty-state">
            <FolderArchive size={36} />
            <h3>Your first mission creates the first checkpoint.</h3>
            <p>
              Complete a mission's real behavior checks to preserve its
              infrastructure source, observations, and assessment evidence.
            </p>
            <button onClick={() => navigate("course")}>
              Explore missions <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>
      <p className="muted small">
        These archives are source portfolios. Keep database backups separately
        and verify their recovery procedures in the lab.
      </p>
    </>
  );
}
