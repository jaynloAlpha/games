(function (root) {
  "use strict";
  var ink = "#1d2b36";
  function svg(inner, extra) {
    return '<svg class="ink-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      '<g fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      inner + "</g></svg>";
  }
  root.HonkIcons = {
    hat: svg(
      '<path d="M8.5 31.5c.6-4.2 6.5-6.4 15.5-6.4s14.9 2.2 15.5 6.4c-.3 3.1-6.4 5-15.5 5s-15.2-1.9-15.5-5z" fill="#b58548"/>' +
      '<path d="M15.8 30.4c-.3-7.8.6-14 3.3-17.6 2.3-3 10-3 12.3 0 2.7 3.6 3.6 9.8 3.3 17.6-2.8 2-16.1 2-18.9 0z" fill="#8d6a3f"/>' +
      '<path d="M16.6 26.6c4.2-1.5 11.7-1.5 16.3 0" stroke="#c63d2d" stroke-width="3"/>' +
      '<path d="M32.2 14.2c3-3.6 5.8-4.8 8.4-3.6" stroke="#d64b2e" stroke-width="2.2"/>' +
      '<circle cx="33" cy="26.4" r="1.5" fill="#e9c86a" stroke="none"/>'
    ),
    letter: svg(
      '<g transform="rotate(-7 24 24)">' +
      '<rect x="7" y="13" width="34" height="23" rx="3.5" fill="#f5e7c7"/>' +
      '<path d="M9.5 15.5 24 27l14.5-11.5"/>' +
      '<path d="M9.5 33.5 19 24M38.5 33.5 29 24" stroke-width="1.8"/>' +
      '<circle cx="24" cy="27" r="4.6" fill="#b83f30"/>' +
      '<circle cx="24" cy="27" r="1.7" fill="#e6b07c" stroke="none"/>' +
      "</g>"
    ),
    bread: svg(
      '<path d="M9.5 33.8C5.7 29.6 8.8 19 20 12.4c9.3-5.6 20.4-3 19.7 4.2-.9 9-11.6 20.8-22.8 21.4-3 .2-5.5-.9-7.4-4.2z" fill="#d79a4b"/>' +
      '<path d="M15.6 25.7c3.8-1.4 8-4.4 11-7.7M21 33.1c3.7-1.8 7-4.2 9.6-6.7"/>' +
      '<path d="M14 20.3c2.8-2.6 6-4.5 9.2-5.7" stroke="#f0c177" stroke-width="2.2"/>'
    ),
    sheep: svg(
      '<path d="M11 20c-2-3 1-6 4-5 1-4 6-5 9-2 3-3 8-2 9 1 4-1 7 2 5 6 2 3 0 7-4 7-2 4-7 5-10 3-4 2-9 1-11-2-3 0-5-4-2-8z" fill="#f7f2e4"/>' +
      '<ellipse cx="35.2" cy="21.5" rx="5.6" ry="4.8" fill="#3a3433"/>' +
      '<circle cx="33.5" cy="20.4" r="1.3" fill="#fff" stroke="none"/>' +
      '<circle cx="36.5" cy="20.4" r="1.3" fill="#fff" stroke="none"/>' +
      '<path d="M13 27.5l-1.5 7M19 29.8l-.6 6.4M28 29.4l.8 6.4M23 23c3.4 2.8 7.2 2.8 10.5 0"/>'
    ),
    bird: svg(
      '<path d="M10 26c5-4 13-5 19-3 3-4 7-5 10-2-2 1-3 3-3 4 3 0 5 1 7 3-3 0-5 1-6 3-3 6-11 8-18 5-4-2-7-6-9-10z" fill="#4f7ca3"/>' +
      '<path d="M18 20c4-3 8-3 12 0-3 1-5 3-6 5-2-1-4-3-6-5z" fill="#86a7c4"/>' +
      '<circle cx="34.2" cy="23" r="1.2" fill="#fff" stroke="none"/>' +
      '<path d="M37 25l5 2-5 2z" fill="#e59a3a"/>' +
      '<path d="M11 27c-3 1-5 2-7 2M14 30c-2 2-4 3-6 4"/>'
    ),
    fountain: svg(
      '<path d="M7 27c0-5 7-8 17-8s17 3 17 8c0 4-7 7-17 7S7 31 7 27z" fill="#cfc3a8"/>' +
      '<ellipse cx="24" cy="26" rx="12.5" ry="4.9" fill="#58a6b6"/>' +
      '<path d="M17 26c0-5 1.2-9 3-12h8c1.8 3 3 7 3 12-3 2-11 2-14 0z" fill="#e3d7bd"/>' +
      '<path d="M20 14c0-3 1.6-5 4-5s4 2 4 5"/>' +
      '<path d="M24 9V6M25.5 6h-3"/>' +
      '<path d="M13 20c2-2 4-3 6-3M35 20c-2-2-4-3-6-3" stroke="#5a9fb1"/>'
    ),
    flower: svg(
      '<path d="M24 43V23"/>' +
      '<path d="M14 43c-1-9 1-16 4-21M35 43c1-9-1-15-5-20"/>' +
      '<g fill="#f4f0e2"><ellipse cx="24" cy="15" rx="4" ry="7"/><ellipse cx="17" cy="19" rx="6.5" ry="3" transform="rotate(35 17 19)"/><ellipse cx="31" cy="19" rx="6.5" ry="3" transform="rotate(-35 31 19)"/></g>' +
      '<circle cx="24" cy="20" r="4" fill="#e8b949"/>' +
      '<g fill="#f6e6b0"><ellipse cx="18" cy="35" rx="4.2" ry="6"/><ellipse cx="12" cy="38" rx="5.5" ry="2.5" transform="rotate(30 12 38)"/><ellipse cx="24" cy="38" rx="5.5" ry="2.5" transform="rotate(-25 24 38)"/></g>' +
      '<circle cx="18" cy="39" r="3.2" fill="#e8b949"/>' +
      '<g fill="#9bb8dc"><ellipse cx="29" cy="34" rx="4" ry="5.5"/><ellipse cx="35" cy="37" rx="5" ry="2.4" transform="rotate(-25 35 37)"/><ellipse cx="24" cy="36.5" rx="5" ry="2.4" transform="rotate(30 23 36.5)"/></g>' +
      '<circle cx="29" cy="38" r="3" fill="#f2dfaa"/>'
    ),
    soundOn: svg(
      '<path d="M8 20h8l9-7v22l-9-7H8z" fill="#d8c49b"/>' +
      '<path d="M31 17c3 4 3 10 0 14M36 13c5 6 5 16 0 22"/>'
    ),
    soundOff: svg(
      '<path d="M8 20h8l9-7v22l-9-7H8z" fill="#d8c49b"/>' +
      '<path d="M32 18l9 12M41 18l-9 12"/>'
    ),
    reset: svg(
      '<path d="M37 24a13 13 0 1 1-3.8-9.2"/>' +
      '<path d="M37 10v8h-8"/>'
    ),
  };
})(window);
