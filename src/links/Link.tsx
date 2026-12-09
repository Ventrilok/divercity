import type { MouseEvent, ReactNode } from "react";
import { navigate } from "./useScreen";

type LinkProps = {
  href: string;
  className?: string;
  /** The link to the screen shown now. */
  current?: boolean;
  children: ReactNode;
};

/** A link to a screen of the site: a plain click changes screen in place; a modified click still opens a tab. */
export function Link({ href, className, current, children }: LinkProps) {
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    navigate(href);
  }

  return (
    <a
      href={href}
      className={className}
      aria-current={current ? "page" : undefined}
      onClick={follow}
    >
      {children}
    </a>
  );
}
