import { text } from "../i18n/text";
import { HOW_IT_WORKS_ANCHOR } from "../lib/routes";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icon-paths";

const STEPS = [
  ["explore", "compass"],
  ["add", "plus"],
  ["fix", "history"],
] as const satisfies readonly (readonly [keyof typeof text.about.how.steps, IconName])[];

/** « Comment ça marche » in three numbered steps: explore, add, fix. The menu's « Comment contribuer » leads here. */
export function AboutSteps() {
  const { how } = text.about;
  return (
    <section className="about-steps">
      <h3 id={HOW_IT_WORKS_ANCHOR} tabIndex={-1}>
        {how.title}
      </h3>
      <ol>
        {STEPS.map(([step, icon], index) => (
          <li key={step}>
            <div className="about-step-mark">
              <span className="about-step-icon">
                <Icon name={icon} />
              </span>
              <span className="about-step-number number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>
            <h4>{how.steps[step].title}</h4>
            <p>{how.steps[step].text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
