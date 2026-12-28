// Icones SVG lineares e compactos (<= 24px) com aria-hidden="true".
// Nenhum emoji e nenhuma ilustracao grande (conformidade com Hallmark Gates 30a e 80).

const SVG_ATTR = `viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"`;

export function objectIcon(type, size = 20) {
  const s = `width="${size}" height="${size}"`;
  switch (type) {
    case "chair":
      return `<svg ${s} ${SVG_ATTR}><path d="M7 12V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6"/><rect x="6" y="12" width="12" height="5"/><line x1="7" y1="17" x2="7" y2="21"/><line x1="17" y1="17" x2="17" y2="21"/></svg>`;
    case "bed":
      return `<svg ${s} ${SVG_ATTR}><rect x="3" y="6" width="18" height="12"/><line x1="8" y1="6" x2="8" y2="18"/><line x1="11" y1="10" x2="18" y2="10"/></svg>`;
    case "sofa":
      return `<svg ${s} ${SVG_ATTR}><path d="M3 11V8h18v3"/><rect x="1.5" y="11" width="21" height="6"/><line x1="8.5" y1="11" x2="8.5" y2="17"/><line x1="15.5" y1="11" x2="15.5" y2="17"/><line x1="4" y1="17" x2="4" y2="20"/><line x1="20" y1="17" x2="20" y2="20"/></svg>`;
    case "rug":
      return `<svg ${s} ${SVG_ATTR}><rect x="4" y="6" width="16" height="12" stroke-dasharray="3 2"/><line x1="1" y1="8" x2="4" y2="8"/><line x1="1" y1="12" x2="4" y2="12"/><line x1="1" y1="16" x2="4" y2="16"/><line x1="20" y1="8" x2="23" y2="8"/><line x1="20" y1="12" x2="23" y2="12"/><line x1="20" y1="16" x2="23" y2="16"/></svg>`;
    case "plant":
      return `<svg ${s} ${SVG_ATTR}><path d="M8 14h8l-1 6H9z"/><path d="M12 14V7"/><path d="M12 10c-3 0-5-2-5-5 3 0 5 2 5 5z"/><path d="M12 11c3 0 5-2 5-5-3 0-5 2-5 5z"/></svg>`;
    case "tv":
      return `<svg ${s} ${SVG_ATTR}><rect x="3" y="5" width="18" height="12"/><line x1="8" y1="20" x2="16" y2="20"/><line x1="12" y1="17" x2="12" y2="20"/></svg>`;
    case "table":
      return `<svg ${s} ${SVG_ATTR}><rect x="3" y="7" width="18" height="4"/><line x1="6" y1="11" x2="6" y2="19"/><line x1="18" y1="11" x2="18" y2="19"/></svg>`;
    case "shelf":
      return `<svg ${s} ${SVG_ATTR}><rect x="4" y="3" width="16" height="18"/><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="9" x2="10" y2="15"/></svg>`;
    case "stereo":
      return `<svg ${s} ${SVG_ATTR}><rect x="3" y="6" width="18" height="12"/><circle cx="9" cy="12" r="2.5"/><line x1="15" y1="9" x2="18" y2="9"/><line x1="15" y1="12" x2="18" y2="12"/><line x1="15" y1="15" x2="18" y2="15"/></svg>`;
    default:
      return "";
  }
}

export function uiIcon(name, size = 18) {
  const s = `width="${size}" height="${size}"`;
  switch (name) {
    case "place":
      return `<svg ${s} ${SVG_ATTR}><circle cx="12" cy="8" r="4"/><path d="M5 20v-1a7 7 0 0 1 14 0v1"/></svg>`;
    case "cross":
      return `<svg ${s} ${SVG_ATTR}><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;
    case "note":
      return `<svg ${s} ${SVG_ATTR}><path d="M4 20h4l10-10-4-4L4 16v4z"/><line x1="12" y1="8" x2="16" y2="12"/></svg>`;
    case "undo":
      return `<svg ${s} ${SVG_ATTR}><path d="M8 7L4 11l4 4"/><path d="M4 11h11a5 5 0 0 1 0 10h-2"/></svg>`;
    case "hint":
      return `<svg ${s} ${SVG_ATTR}><path d="M9 18h6"/><path d="M10 21h4"/><path d="M8 14a5 5 0 1 1 8 0c-1 1-1.5 2-1.5 4h-5c0-2-.5-3-1.5-4z"/></svg>`;
    case "reset":
      return `<svg ${s} ${SVG_ATTR}><path d="M4 4v6h6"/><path d="M5.5 15a7 7 0 1 0 1.8-8L4 10"/></svg>`;
    case "cases":
      return `<svg ${s} ${SVG_ATTR}><rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/></svg>`;
    case "book":
      return `<svg ${s} ${SVG_ATTR}><path d="M4 5h7a2 2 0 0 1 2 2v12H4z"/><path d="M20 5h-7v14h7z"/></svg>`;
    case "check":
      return `<svg ${s} ${SVG_ATTR}><polyline points="5 12 10 17 19 7"/></svg>`;
    case "close":
      return `<svg ${s} ${SVG_ATTR}><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;
    default:
      return "";
  }
}

export function conceptDiagram(kind) {
  const s = `width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"`;
  switch (kind) {
    case "sudoku":
      return `<svg ${s}><rect x="2" y="2" width="24" height="24"/><line x1="10" y1="2" x2="10" y2="26"/><line x1="18" y1="2" x2="18" y2="26"/><line x1="2" y1="10" x2="26" y2="10"/><line x1="2" y1="18" x2="26" y2="18"/><circle cx="14" cy="14" r="2.5" fill="currentColor"/></svg>`;
    case "beside":
      return `<svg ${s}><rect x="10" y="10" width="8" height="8" fill="currentColor"/><rect x="10" y="2" width="8" height="8"/><rect x="10" y="18" width="8" height="8"/><rect x="2" y="10" width="8" height="8"/><rect x="18" y="10" width="8" height="8"/></svg>`;
    case "corner":
      return `<svg ${s}><rect x="4" y="4" width="20" height="20" stroke-width="1"/><path d="M4 20V4h16" stroke-width="3.5"/><rect x="5" y="5" width="7" height="7" fill="currentColor"/></svg>`;
    case "window":
      return `<svg ${s}><rect x="4" y="4" width="20" height="20" stroke-width="2"/><line x1="9" y1="4" x2="19" y2="4" stroke="var(--color-window)" stroke-width="4"/><rect x="10" y="7" width="8" height="8" fill="currentColor"/></svg>`;
    case "alone":
      return `<svg ${s}><rect x="4" y="4" width="20" height="20" stroke-width="3"/><circle cx="14" cy="14" r="3.5" fill="currentColor"/></svg>`;
    case "compass":
      return `<svg ${s}><line x1="14" y1="3" x2="14" y2="25"/><line x1="3" y1="14" x2="25" y2="14"/><polyline points="10,7 14,3 18,7"/></svg>`;
    case "diagonal":
      return `<svg ${s}><rect x="10" y="10" width="8" height="8" fill="currentColor"/><rect x="2" y="2" width="8" height="8"/><rect x="18" y="2" width="8" height="8"/><rect x="2" y="18" width="8" height="8"/><rect x="18" y="18" width="8" height="8"/></svg>`;
    default:
      return "";
  }
}
