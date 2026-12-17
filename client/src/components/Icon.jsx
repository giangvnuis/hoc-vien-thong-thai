import { Fragment } from 'react';

export default function Icon({ name, size = 20, className = `` }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {
        {
          arrow: (
            <Fragment>
              <path d="M5 12h14M14 7l5 5-5 5" />
            </Fragment>
          ),
          award: (
            <Fragment>
              <circle cx="12" cy="8" r="5" />
              <path d="m8.5 12-2 9 5.5-3 5.5 3-2-9" />
            </Fragment>
          ),
          book: (
            <Fragment>
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22zM20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5a2.5 2.5 0 0 1 2.5 2z" />
            </Fragment>
          ),
          calendar: (
            <Fragment>
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M8 3v4m8-4v4M3 10h18" />
            </Fragment>
          ),
          check: <path d="m5 12 4 4L19 6" />,
          clock: (
            <Fragment>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </Fragment>
          ),
          close: <path d="m6 6 12 12M18 6 6 18" />,
          chevron: <path d="m6 9 6 6 6-6" />,
          edit: (
            <Fragment>
              <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z" />
              <path d="m14.5 7.5 3 3" />
            </Fragment>
          ),
          trash: (
            <Fragment>
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
            </Fragment>
          ),
          eye: (
            <Fragment>
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
              <circle cx="12" cy="12" r="2.5" />
            </Fragment>
          ),
          flag: (
            <Fragment>
              <path d="M5 22V4M5 4h12l-2 4 2 4H5" />
            </Fragment>
          ),
          heart: (
            <Fragment>
              <path d="M20.8 5.7a5.5 5.5 0 0 0-7.8 0L12 6.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.5a5.5 5.5 0 0 0 0-7.8Z" />
              <path d="M7 12h3l1-3 2 6 1-3h3" />
            </Fragment>
          ),
          home: (
            <Fragment>
              <path d="m3 10 9-7 9 7M5 9v11h14V9M9 20v-6h6v6" />
            </Fragment>
          ),
          info: (
            <Fragment>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5M12 8h.01" />
            </Fragment>
          ),
          logout: (
            <Fragment>
              <path d="M10 17l5-5-5-5M15 12H3M15 3h5v18h-5" />
            </Fragment>
          ),
          menu: <path d="M4 7h16M4 12h16M4 17h16" />,
          news: (
            <Fragment>
              <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />
            </Fragment>
          ),
          play: <path d="m8 5 11 7-11 7z" />,
          search: (
            <Fragment>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </Fragment>
          ),
          shield: (
            <Fragment>
              <path d="M12 3 4 6v5c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6z" />
              <path d="M9 12h6M12 9v6" />
            </Fragment>
          ),
          target: (
            <Fragment>
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="5" />
              <circle cx="12" cy="12" r="1" />
            </Fragment>
          ),
          user: (
            <Fragment>
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21a8 8 0 0 1 16 0" />
            </Fragment>
          ),
          users: (
            <Fragment>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
            </Fragment>
          ),
        }[name]
      }
    </svg>
  );
}
