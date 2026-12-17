import type { ReactNode, RefObject } from "react";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icon-paths";
import { CONTACT_ADDRESS } from "./contact-address";
import "./contact.css";
import { SOURCE_CODE_URL } from "./source-code";

type Props = {
  /** The screen focuses the title on arrival. */
  heading: RefObject<HTMLHeadingElement | null>;
  /** The way to the map, made by the screen, as it knows the addresses. */
  mapLink: (text: string) => ReactNode;
};

type WayProps = { icon: IconName; title: string; text: string; children: ReactNode };

function Way({ icon, title, text, children }: WayProps) {
  return (
    <li className="contact-way">
      <span className="contact-way-icon">
        <Icon name={icon} />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
        {children}
      </div>
    </li>
  );
}

/** The ways to reach the site's owner, each for its case: the map, the public code or an e-mail. */
export function ContactPage({ heading, mapLink }: Props) {
  const { contact } = text;
  return (
    <main className="contact-page">
      <h2 ref={heading} tabIndex={-1}>
        {text.screens.titles.contact}
      </h2>
      <p className="contact-intro">{contact.intro}</p>
      <ul className="contact-ways">
        <Way icon="warning" {...contact.pin}>
          {mapLink(contact.pin.link)}
        </Way>
        <Way icon="github" {...contact.code}>
          <a href={`${SOURCE_CODE_URL}/issues`}>{SOURCE_CODE_URL.replace("https://", "")}</a>
        </Way>
        <Way icon="mail" {...contact.email}>
          <a href={`mailto:${CONTACT_ADDRESS}`}>{CONTACT_ADDRESS}</a>
        </Way>
      </ul>
    </main>
  );
}
