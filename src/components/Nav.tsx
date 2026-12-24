import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { moreRoutes, nav } from '../data/site';
import type { NavItem } from '../data/site';

const inRow = nav.filter((n) => !moreRoutes.includes(n.path));
const underMore = nav.filter((n) => moreRoutes.includes(n.path));

function Tab({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onClick}
      className={({ isActive }) => (isActive ? 'tab active' : 'tab')}
    >
      {item.label}
    </NavLink>
  );
}

export function Nav() {
  const list = useRef<HTMLUListElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const moreActive = underMore.some((n) => pathname.startsWith(n.path));

  /* On a phone the tab row scrolls instead of wrapping, so the pill for the
     page you are on can sit off-screen. Pull it into view on every route
     change; on desktop the row never overflows and this is a no-op. */
  useEffect(() => {
    list.current
      ?.querySelector('.tab.active')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [pathname]);

  /* The menu is a native popover: the phone's scrolling row would clip an
     ordinary dropdown, and the browser handles Escape and outside clicks. It
     is placed once, on opening, so anything that moves the button closes it. */
  useEffect(() => {
    if (!open) return;
    const close = () => menu.current?.hidePopover();
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('resize', close);
    const row = list.current;
    row?.addEventListener('scroll', close, { passive: true });
    return () => {
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
      row?.removeEventListener('scroll', close);
    };
  }, [open]);

  const place = () => {
    const b = button.current?.getBoundingClientRect();
    const m = menu.current;
    if (!b || !m) return;
    m.style.top = `${b.bottom + 6}px`;
    m.style.right = `${Math.max(8, document.documentElement.clientWidth - b.right)}px`;
  };

  return (
    /* The <nav> itself is the sticky element — a sticky child would only be
       able to travel within this wrapper's own (short) box. */
    <nav className="tab-bar">
      <ul className="tabs" ref={list}>
        {inRow.map((item) => (
          <li key={item.path}>
            <Tab item={item} />
          </li>
        ))}
        <li>
          <button
            type="button"
            ref={button}
            className={moreActive ? 'tab active' : 'tab'}
            popoverTarget="nav-more"
            aria-expanded={open}
          >
            More <span aria-hidden="true">▾</span>
          </button>
          <ul
            id="nav-more"
            ref={menu}
            className="tab-menu"
            popover="auto"
            onBeforeToggle={(e) => e.newState === 'open' && place()}
            onToggle={(e) => setOpen(e.newState === 'open')}
          >
            {underMore.map((item) => (
              <li key={item.path}>
                <Tab item={item} onClick={() => menu.current?.hidePopover()} />
              </li>
            ))}
          </ul>
        </li>
      </ul>
    </nav>
  );
}
