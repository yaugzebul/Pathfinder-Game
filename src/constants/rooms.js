export const ROOM_DATABASE = [
  {
    id: "hall",
    name: "Hall de Garde",
    icon: "🏰",
    color: "bg-orange-900",
    exits: { top: true, bottom: true, left: true, right: true },
  },
  {
    id: "library",
    name: "Bibliothèque",
    icon: "📚",
    color: "bg-blue-900",
    exits: { top: true, bottom: true, left: false, right: false },
  },
  {
    id: "corridor",
    name: "Couloir Étroit",
    icon: "🕯️",
    color: "bg-slate-800",
    exits: { top: true, bottom: true, left: false, right: false },
  },
  {
    id: "kitchen",
    name: "Cuisine",
    icon: "🍳",
    color: "bg-red-900",
    exits: { top: false, bottom: true, left: true, right: false }, // Angle
  },
  {
    id: "garden",
    name: "Jardin d'Hiver",
    icon: "🌿",
    color: "bg-emerald-900",
    exits: { top: true, bottom: false, left: true, right: true }, // T-shape
  },
  {
    id: "crypt",
    name: "Crypte",
    icon: "💀",
    color: "bg-purple-950",
    exits: { top: true, bottom: false, left: false, right: false }, // Cul-de-sac
  },
];
