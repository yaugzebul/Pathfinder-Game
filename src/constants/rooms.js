export const ROOM_DATABASE = [
  {
    id: "hall",
    name: "Hall de Garde",
    exits: { top: true, right: true, bottom: true, left: true },
    color: "bg-amber-900",
    icon: "🏰",
  },
  {
    id: "library",
    name: "Bibliothèque",
    exits: { top: false, right: true, bottom: true, left: false },
    color: "bg-blue-900",
    icon: "📚",
  },
  {
    id: "corridor",
    name: "Couloir Étroit",
    exits: { top: true, right: false, bottom: true, left: false },
    color: "bg-slate-800",
    icon: "🕯️",
  },
];
