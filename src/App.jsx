import React, { useState } from "react";
import { ROOM_DATABASE } from "./constants/rooms";

function App() {
  const [manor, setManor] = useState({ "0,0": ROOM_DATABASE[0] });
  const [hand, setHand] = useState([
    ROOM_DATABASE[1],
    ROOM_DATABASE[2],
    ROOM_DATABASE[1],
  ]);
  const [selectedCardIndex, setSelectedCardIndex] = useState(null);

  // On ne garde ces deux-là qu'une seule fois ici :
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // --- 1. FONCTION DE ROTATION (Celle qui manquait) ---
  const rotateCard = (index, e) => {
    e.stopPropagation(); // Empêche de sélectionner la carte
    const newHand = [...hand];
    const card = { ...newHand[index] };
    const oldExits = card.exits;

    // Rotation logique des portes
    card.exits = {
      top: oldExits.left,
      right: oldExits.top,
      bottom: oldExits.right,
      left: oldExits.bottom,
    };

    // Rotation visuelle pour le CSS
    card.rotation = (card.rotation || 0) + 90;

    newHand[index] = card;
    setHand(newHand);
  };

  // --- AJOUTE CE BLOC ICI ---
  const handleMouseDown = (e) => {
    // Empêche le comportement par défaut du navigateur (comme le drag-and-drop d'image ou la sélection)
    if (e.button === 0) {
      // Uniquement clic gauche
      setIsDragging(true);
    }
  };
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e) => {
    if (!isDragging) return;

    // On utilise e.movement pour plus de fluidité
    setOffset((prev) => ({
      x: prev.x + e.movementX,
      y: prev.y + e.movementY,
    }));
  };
  // --------------------------
  // --- 2. FONCTION DE VALIDATION DE PLACEMENT ---

  const isPlacementValid = (x, y, card) => {
    if (!card) return false;
    const checks = [
      { nx: x, ny: y + 1, myExit: "top", theirExit: "bottom" },
      { nx: x, ny: y - 1, myExit: "bottom", theirExit: "top" },
      { nx: x + 1, ny: y, myExit: "right", theirExit: "left" },
      { nx: x - 1, ny: y, myExit: "left", theirExit: "right" },
    ];

    for (const check of checks) {
      const neighbor = manor[`${check.nx},${check.ny}`];
      if (neighbor) {
        if (card.exits[check.myExit] !== neighbor.exits[check.theirExit]) {
          return false;
        }
      }
    }
    return true;
  };

  const placeRoom = (x, y) => {
    if (selectedCardIndex === null) return;
    const cardToPlace = hand[selectedCardIndex];

    if (!isPlacementValid(x, y, cardToPlace)) {
      alert("Les portes ne correspondent pas ! Tournez la carte.");
      return;
    }

    const newCoords = `${x},${y}`;
    setManor({ ...manor, [newCoords]: cardToPlace });

    // --- LOGIQUE DE PIOCHE MISE À JOUR ---
    const newHand = [...hand];

    // On génère une nouvelle carte aléatoire parmi les types disponibles
    // (On évite de repiocher le 'hall' qui est la salle de départ)
    const availableRooms = ROOM_DATABASE.filter((r) => r.id !== "hall");
    const randomRoom =
      availableRooms[Math.floor(Math.random() * availableRooms.length)];

    // On remplace la carte posée par la nouvelle pioche
    newHand[selectedCardIndex] = { ...randomRoom };

    setHand(newHand);
    setSelectedCardIndex(null);
  };

  const getEmptySlots = () => {
    const slots = new Set();
    Object.keys(manor).forEach((coords) => {
      const [x, y] = coords.split(",").map(Number);
      [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ].forEach(([dx, dy]) => {
        const neighbor = `${x + dx},${y + dy}`;
        if (!manor[neighbor]) slots.add(neighbor);
      });
    });
    return Array.from(slots);
  };

  const resetCamera = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-slate-950 text-slate-100 p-10 font-mono">
      <h1 className="text-5xl font-black mb-12 text-amber-500 uppercase tracking-widest drop-shadow-md">
        PathFinder
      </h1>

      {/* GRILLE DE JEU */}
      <div
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onMouseMove={handleMouseMove}
        className="relative w-[600px] h-[600px] bg-slate-900 rounded-2xl border-4 border-slate-800 shadow-2xl overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
      >
        {/* BOUTON RECENTRER */}
        <button
          onClick={resetCamera}
          className="absolute top-4 right-4 z-50 bg-slate-800/80 hover:bg-slate-700 text-amber-500 border border-amber-500/30 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-tighter transition-all hover:scale-105 active:scale-95 shadow-lg"
        >
          Recentrer 🎯
        </button>

        {/* Le reste de ton code (Object.entries...) */}
        {Object.entries(manor).map(([coords, room]) => {
          const [x, y] = coords.split(",").map(Number);
          return (
            <div
              key={coords}
              className={`absolute w-24 h-24 ${room.color} border-2 border-white/20 rounded-lg flex flex-col items-center justify-center`}
              style={{
                // AJOUT DE L'OFFSET ICI :
                transform: `translate(${x * 100 + offset.x}px, ${-y * 100 + offset.y}px) rotate(${room.rotation || 0}deg)`,
              }}
            >
              <span className="text-3xl">{room.icon}</span>
              <span className="text-[10px] mt-1 font-bold text-center px-1">
                {room.name}
              </span>
            </div>
          );
        })}

        {selectedCardIndex !== null &&
          getEmptySlots().map((coords) => {
            const [x, y] = coords.split(",").map(Number);
            const isValid = isPlacementValid(x, y, hand[selectedCardIndex]);
            return (
              <button
                key={`slot-${coords}`}
                onClick={() => placeRoom(x, y)}
                className={`absolute w-20 h-20 border-2 border-dashed rounded-lg transition-all z-10 ${
                  isValid
                    ? "border-green-500 bg-green-500/20 hover:bg-green-500/40"
                    : "border-red-500 bg-red-500/10 cursor-not-allowed opacity-50"
                }`}
                style={{
                  transform: `translate(${x * 100 + offset.x}px, ${-y * 100 + offset.y}px)`,
                }}
              />
            );
          })}
      </div>

      {/* MAIN DU JOUEUR */}
      <div className="mt-12 flex gap-6">
        {hand.map((card, index) => (
          <div key={index} className="relative group">
            <button
              onClick={() => setSelectedCardIndex(index)}
              className={`w-28 h-40 ${card.color} border-4 ${
                selectedCardIndex === index
                  ? "border-amber-400 -translate-y-4 shadow-xl shadow-amber-500/20"
                  : "border-slate-700 hover:-translate-y-2"
              } rounded-xl flex flex-col items-center p-3 transition-all relative overflow-hidden`}
              style={{ transform: `rotate(${card.rotation || 0}deg)` }}
            >
              <span className="text-4xl my-auto">{card.icon}</span>
              <span className="text-[11px] font-black uppercase text-center leading-tight mb-2">
                {card.name}
              </span>

              {/* Indicateurs de portes */}
              <div className="absolute inset-0 pointer-events-none">
                {card.exits.top && (
                  <div className="absolute top-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-white/50 rounded-full" />
                )}
                {card.exits.bottom && (
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-1 bg-white/50 rounded-full" />
                )}
                {card.exits.left && (
                  <div className="absolute left-1 top-1/2 -translate-y-1/2 w-1 h-4 bg-white/50 rounded-full" />
                )}
                {card.exits.right && (
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 w-1 h-4 bg-white/50 rounded-full" />
                )}
              </div>
            </button>

            <button
              onClick={(e) => rotateCard(index, e)}
              className="absolute -top-3 -right-3 bg-amber-500 text-slate-900 rounded-full w-10 h-10 flex items-center justify-center shadow-lg hover:scale-110 active:rotate-90 transition-all z-30 border-4 border-slate-950 text-xl"
            >
              🔄
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
