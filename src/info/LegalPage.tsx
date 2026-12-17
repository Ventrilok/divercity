import type { RefObject } from "react";
import { deFrenchPrevails } from "../i18n/de-legal";
import { enFrenchPrevails } from "../i18n/en-legal";
import type { Section } from "../i18n/fr-about";
import type { Language } from "../i18n/languages";
import { setLanguage, useLanguage } from "../i18n/text";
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

// A translated page of rules says the French one prevails, as the owner decided, and leads to it.
const FRENCH_PREVAILS: Partial<Record<Language, { text: string; link: string }>> = {
  de: deFrenchPrevails,
  en: enFrenchPrevails,
};

/** A page of rules the diver reads, such as the privacy policy: its title, then one section per subject. */
export function LegalPage({ heading, title, intro, sections, pageLink }: Props) {
  const prevails = FRENCH_PREVAILS[useLanguage()];
  return (
    <main className="legal-page">
      <h2 ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {prevails && (
        <p className="legal-prevails">
          {prevails.text}{" "}
          <button type="button" lang="fr" onClick={() => setLanguage("fr")}>
            {prevails.link}
          </button>
        </p>
      )}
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
