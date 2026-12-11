import type { RefObject } from "react";
import type { Section } from "../i18n/fr-about";
import { Icon } from "../ui/Icon";
import "./about-sections.css";
import "./legal.css";
import { ProseText, type PageLink } from "./ProseText";

type Props = {
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
  title: string;
  intro: string;
  sections: readonly Section[];
  pageLink: PageLink;
};

/** A page of rules the diver reads, such as the privacy policy: its title, then one section per subject. */
export function LegalPage({ heading, title, intro, sections, pageLink }: Props) {
  return (
    <main className="legal-page">
      <h2 ref={heading} tabIndex={-1}>
        {title}
      </h2>
      <p className="legal-intro">{intro}</p>
      {sections.map((section) => (
        <section key={section.title} className="about-section">
          <h3>{section.title}</h3>
          <div className={section.warning ? "about-section-text about-care" : "about-section-text"}>
            {section.warning && <Icon name="warning" />}
            <div>
              {section.body.map((prose, index) => (
                <ProseText key={index} prose={prose} pageLink={pageLink} />
              ))}
            </div>
          </div>
        </section>
      ))}
    </main>
  );
}
