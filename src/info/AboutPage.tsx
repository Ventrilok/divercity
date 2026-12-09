import type { RefObject } from "react";
import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";
import "./about-sections.css";
import "./about.css";
import { AboutSteps } from "./AboutSteps";
import { ProseText, type ContactLink } from "./ProseText";

type Props = {
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
  contactLink: ContactLink;
};

/** What DiverCity is, how to take part, where the data comes from and who runs it, under a picture of the map. */
export function AboutPage({ heading, contactLink }: Props) {
  const { about } = fr;
  return (
    <main className="about-page">
      <div className="about-hero">
        <span className="about-hero-credit">{fr.attribution}</span>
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
                  <ProseText key={index} prose={prose} contactLink={contactLink} />
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
