import type { RefObject } from "react";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import "./about-sections.css";
import "./about.css";
import { AboutSteps } from "./AboutSteps";
import { ProseText, type PageLink } from "./ProseText";
import { releaseOf } from "./release";

type Props = {
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
  pageLink: PageLink;
};

/** Set only when the site is built from a published release. */
const RELEASE = releaseOf(import.meta.env["VITE_RELEASE_TAG"]);

/** What DiverCity is, how to take part, where the data comes from and who runs it, under a picture of the map. */
export function AboutPage({ heading, pageLink }: Props) {
  const { about } = text;
  return (
    <main className="about-page">
      <div className="about-hero">
        <span className="about-hero-credit">{text.attribution}</span>
        <div className="about-hero-card">
          <h2 ref={heading} tabIndex={-1}>
            {about.title}
          </h2>
          <p>{about.lead}</p>
        </div>
      </div>
      <div className="about-body">
        <AboutSteps />
        {about.sections.map((section) => (
          <section key={section.title} className="about-section">
            <h3>{section.title}</h3>
            <div
              className={section.warning ? "about-section-text about-care" : "about-section-text"}
            >
              {section.warning && <Icon name="warning" />}
              <div>
                {section.body.map((prose, index) => (
                  <ProseText key={index} prose={prose} pageLink={pageLink} />
                ))}
              </div>
            </div>
          </section>
        ))}
        {RELEASE && (
          <p className="about-version">
            {about.version} <a href={RELEASE.url}>{RELEASE.number}</a>
          </p>
        )}
      </div>
    </main>
  );
}
