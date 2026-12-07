import type { RefObject } from "react";
import { fr } from "../i18n/fr";
import "./about.css";
import { AboutSteps } from "./AboutSteps";

type Props = {
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
};

/** What DiverCity is and how to take part, under a picture of the map. */
export function AboutPage({ heading }: Props) {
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
      </div>
    </main>
  );
}
