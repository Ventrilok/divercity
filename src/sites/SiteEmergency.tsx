import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { isInSwitzerland } from "../lib/switzerland";
import { Icon } from "../ui/Icon";

const SWISS_NUMBERS = ["144", "1414"] as const;
const OTHER_NUMBERS = ["112"] as const;

/** « En cas d'accident »: the numbers to call from the site. They depend on nothing read from the database. */
export function SiteEmergency({ point }: { point: Wgs84 }) {
  const { title, services } = text.sites.emergency;
  const numbers = isInSwitzerland(point) ? SWISS_NUMBERS : OTHER_NUMBERS;
  return (
    <section className="sheet-section">
      <h4>{title}</h4>
      <div className="site-calls">
        {numbers.map((number) => (
          <a key={number} className="site-call" href={`tel:${number}`}>
            <Icon name="phone" />
            <span>
              <span className="site-call-number">{number}</span> {services[number]}
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
