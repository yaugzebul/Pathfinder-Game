import React, { useState } from "react";
import { ROOM_DATABASE } from "./constants/rooms";

function App() {
  // --- FONCTIONS DE GÉNÉRATION ALÉATOIRE ---
  const generateGameElement = (minDist, maxDist, avoid = []) => {
    let x, y, dist;
    do {
      x = Math.floor(Math.random() * (maxDist * 2 + 1)) - maxDist;
      y = Math.floor(Math.random() * (maxDist * 2 + 1)) - maxDist;
      dist = Math.abs(x) + Math.abs(y);
    } while (
      dist < minDist ||
      dist > maxDist ||
      avoid.includes(`${x},${y}`) ||
      (x === 0 && y === 0)
    );
    return { x, y };
  };

  const availableRooms = ROOM_DATABASE.filter((r) => r.id !== "hall");

  // --- ÉTATS DU JEU ---
  const [manor, setManor] = useState({ "0,0": ROOM_DATABASE[0] });

  const [hand, setHand] = useState(() => [
    {
      ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
      rotation: 0,
    },
    {
      ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
      rotation: 0,
    },
    {
      ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
      rotation: 0,
    },
  ]);

  const [selectedCardIndex, setSelectedCardIndex] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [energy, setEnergy] = useState(18);
  const [hasKey, setHasKey] = useState(false);
  const [gameStatus, setGameStatus] = useState("PLAYING");

  // AJOUT DES SETTERS pour permettre la réinitialisation sans recharger la page
  const [targetPos, setTargetPos] = useState(() => generateGameElement(4, 6));
  const [keyPos, setKeyPos] = useState(() =>
    generateGameElement(3, 5, [`${targetPos.x},${targetPos.y}`]),
  );
  const [obstacles, setObstacles] = useState(() => {
    const obs = new Set();
    while (obs.size < 6) {
      const p = generateGameElement(1, 4, [
        `${targetPos.x},${targetPos.y}`,
        `${keyPos.x},${keyPos.y}`,
        "0,0",
      ]);
      obs.add(`${p.x},${p.y}`);
    }
    return obs;
  });

  // --- LOGIQUES DE CALCUL ---
  const isVisible = (tx, ty) => {
    return Object.keys(manor).some((coords) => {
      const [mx, my] = coords.split(",").map(Number);
      return Math.abs(tx - mx) + Math.abs(ty - my) <= 2;
    });
  };

  const getMinDistToKey = () => {
    let min = 99;
    Object.keys(manor).forEach((coords) => {
      const [x, y] = coords.split(",").map(Number);
      const d = Math.abs(x - keyPos.x) + Math.abs(y - keyPos.y);
      if (d < min) min = d;
    });
    return min;
  };
  const distToKey = getMinDistToKey();

  const getKeyDirectionHint = () => {
    if (hasKey || distToKey > 3) return null;
    let closestRoom = { x: 0, y: 0, dist: 99 };
    Object.keys(manor).forEach((coords) => {
      const [x, y] = coords.split(",").map(Number);
      const d = Math.abs(x - keyPos.x) + Math.abs(y - keyPos.y);
      if (d < closestRoom.dist) closestRoom = { x, y, dist: d };
    });
    const dx = keyPos.x - closestRoom.x;
    const dy = keyPos.y - closestRoom.y;
    let hints = [];
    if (dy > 0) hints.push("le Nord");
    if (dy < 0) hints.push("le Sud");
    if (dx > 0) hints.push("l'Est");
    if (dx < 0) hints.push("l'Ouest");
    return hints.join("-");
  };
  const directionHint = getKeyDirectionHint();

  // --- FONCTION DE RÉINITIALISATION AVEC CONFIRMATION ---
  const resetGame = () => {
    const confirmReset = window.confirm(
      "⚠️ Attention : Toute votre progression sera perdue. Voulez-vous vraiment recommencer une nouvelle partie ?",
    );

    if (confirmReset) {
      // Régénération des éléments aléatoires
      const newTarget = generateGameElement(4, 6);
      const newKey = generateGameElement(3, 5, [
        `${newTarget.x},${newTarget.y}`,
      ]);
      const newObs = new Set();
      while (newObs.size < 6) {
        const p = generateGameElement(1, 4, [
          `${newTarget.x},${newTarget.y}`,
          `${newKey.x},${newKey.y}`,
          "0,0",
        ]);
        newObs.add(`${p.x},${p.y}`);
      }

      // Reset des états
      setManor({ "0,0": ROOM_DATABASE[0] });
      setHand([
        {
          ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
          rotation: 0,
        },
        {
          ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
          rotation: 0,
        },
        {
          ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
          rotation: 0,
        },
      ]);
      setEnergy(18);
      setHasKey(false);
      setGameStatus("PLAYING");
      setTargetPos(newTarget);
      setKeyPos(newKey);
      setObstacles(newObs);
      setOffset({ x: 0, y: 0 });
      setSelectedCardIndex(null);
    }
  };

  // --- ACTIONS STANDARDS ---
  const rotateCard = (index, e) => {
    e.stopPropagation();
    const newHand = [...hand];
    const card = { ...newHand[index] };
    const oldExits = card.exits;
    card.exits = {
      top: oldExits.left,
      right: oldExits.top,
      bottom: oldExits.right,
      left: oldExits.bottom,
    };
    card.rotation = (card.rotation || 0) + 90;
    newHand[index] = card;
    setHand(newHand);
  };

  const isPlacementValid = (x, y, card) => {
    if (!card || obstacles.has(`${x},${y}`)) return false;
    const checks = [
      { nx: x, ny: y + 1, myExit: "top", theirExit: "bottom" },
      { nx: x, ny: y - 1, myExit: "bottom", theirExit: "top" },
      { nx: x + 1, ny: y, myExit: "right", theirExit: "left" },
      { nx: x - 1, ny: y, myExit: "left", theirExit: "right" },
    ];
    let hasDoor = false;
    for (const check of checks) {
      const neighbor = manor[`${check.nx},${check.ny}`];
      if (neighbor) {
        if (card.exits[check.myExit] !== neighbor.exits[check.theirExit])
          return false;
        if (card.exits[check.myExit] === true) hasDoor = true;
      }
    }
    return hasDoor;
  };

  const placeRoom = (x, y) => {
    if (selectedCardIndex === null || gameStatus !== "PLAYING") return;
    const cardToPlace = hand[selectedCardIndex];
    if (!isPlacementValid(x, y, cardToPlace)) return;

    let bonus = 0;
    if (cardToPlace.id === "kitchen" || cardToPlace.id === "garden") bonus = 3;
    const nextEnergy = energy - 1 + bonus;

    setManor({ ...manor, [`${x},${y}`]: cardToPlace });
    setEnergy(nextEnergy);

    if (x === keyPos.x && y === keyPos.y) setHasKey(true);

    if (x === targetPos.x && y === targetPos.y) {
      if (hasKey) setGameStatus("WON");
      else alert("La porte est scellée ! Trouvez la Clé d'Or.");
    } else if (nextEnergy <= 0) {
      setGameStatus("LOST");
    }

    const refreshedHand = [
      {
        ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
        rotation: 0,
      },
      {
        ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
        rotation: 0,
      },
      {
        ...availableRooms[Math.floor(Math.random() * availableRooms.length)],
        rotation: 0,
      },
    ];
    setHand(refreshedHand);
    setSelectedCardIndex(null);
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-slate-950 text-slate-100 p-10 font-mono select-none">
      {/* HUD */}
      <div className="flex flex-col items-center mb-8">
        <h1 className="text-4xl font-black text-amber-500 uppercase tracking-tighter mb-4 italic">
          PATHFINDER
        </h1>
        <div className="flex gap-8 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-2xl items-center">
          <div className="text-center px-4">
            <p className="text-[10px] text-slate-500 uppercase font-bold">
              Énergie
            </p>
            <p
              className={`text-2xl font-black ${energy < 5 ? "text-red-500 animate-pulse" : "text-amber-400"}`}
            >
              {energy} ⚡
            </p>
          </div>
          <div className="border-l border-slate-800 px-8 text-center relative">
            <p className="text-[10px] text-slate-500 uppercase font-bold mb-1">
              Inventaire
            </p>
            <div className="relative flex items-center justify-center">
              {!hasKey && distToKey <= 4 && (
                <div
                  className="absolute inset-0 bg-yellow-500/30 rounded-full blur-xl animate-ping"
                  style={{
                    animationDuration: `${Math.max(0.3, distToKey * 0.4)}s`,
                  }}
                />
              )}
              <span
                className={`text-2xl transition-all duration-500 z-10 ${hasKey ? "grayscale-0 opacity-100 scale-125 drop-shadow-[0_0_10px_#fbbf24]" : "grayscale opacity-20"}`}
                style={{
                  transform:
                    !hasKey && directionHint
                      ? `rotate(${distToKey * 15}deg)`
                      : "none",
                }}
              >
                🔑
              </span>
            </div>
          </div>
          <div className="border-l border-slate-800 pl-8 flex items-center min-w-[200px]">
            {gameStatus === "PLAYING" ? (
              <div className="flex flex-col">
                <p className="text-[10px] text-slate-400 italic leading-tight uppercase font-bold">
                  {!hasKey
                    ? "Sonar actif... suivez la lueur."
                    : "La porte est prête."}
                </p>
                {!hasKey && directionHint && (
                  <p className="text-[9px] text-amber-500 font-black mt-1 animate-pulse tracking-tighter uppercase">
                    ✨ Émanation vers : {directionHint}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <span
                  className={`font-bold uppercase ${gameStatus === "WON" ? "text-green-500" : "text-red-500"}`}
                >
                  {gameStatus === "WON"
                    ? "Évasion Réussie ! 🎉"
                    : "Épuisé... 💀"}
                </span>
                <button
                  onClick={resetGame}
                  className="text-[10px] bg-amber-600 px-3 py-1 rounded-full text-slate-900 font-bold hover:bg-amber-500"
                >
                  REJOUER
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* GRILLE */}
      <div
        className="relative w-[700px] h-[500px] bg-slate-900 rounded-3xl border-4 border-slate-800 shadow-inner overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing"
        onMouseDown={(e) => e.button === 0 && setIsDragging(true)}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
        onMouseMove={(e) =>
          isDragging &&
          setOffset((prev) => ({
            x: prev.x + e.movementX,
            y: prev.y + e.movementY,
          }))
        }
      >
        {/* BOUTONS DE CONTRÔLE SUR GRILLE */}
        <div className="absolute top-4 right-4 z-50 flex flex-col gap-2">
          <button
            onClick={() => setOffset({ x: 0, y: 0 })}
            className="bg-slate-800/80 p-2 rounded-lg border border-amber-500/30 text-[10px] text-amber-500 hover:bg-slate-700 transition-colors uppercase font-bold"
          >
            RECENTRER 🎯
          </button>
          <button
            onClick={resetGame}
            className="bg-red-900/40 p-2 rounded-lg border border-red-500/30 text-[10px] text-red-400 hover:bg-red-800/60 transition-colors uppercase font-bold"
          >
            Reset 💀
          </button>
        </div>

        {Array.from(obstacles).map((coords) => {
          const [ox, oy] = coords.split(",").map(Number);
          if (!isVisible(ox, oy)) return null;
          return (
            <div
              key={`obs-${coords}`}
              className="absolute w-24 h-24 flex items-center justify-center opacity-40 grayscale"
              style={{
                transform: `translate(${ox * 100 + offset.x}px, ${-oy * 100 + offset.y}px)`,
              }}
            >
              <span className="text-4xl">🪨</span>
            </div>
          );
        })}

        {!hasKey && isVisible(keyPos.x, keyPos.y) && (
          <div
            className="absolute w-24 h-24 border-2 border-yellow-500/30 border-dashed rounded-full flex items-center justify-center animate-bounce"
            style={{
              transform: `translate(${keyPos.x * 100 + offset.x}px, ${-keyPos.y * 100 + offset.y}px)`,
            }}
          >
            <span className="text-xl opacity-50">🔑</span>
          </div>
        )}
        {isVisible(targetPos.x, targetPos.y) && (
          <div
            className="absolute w-24 h-24 border-4 border-amber-500/20 border-double rounded-xl flex items-center justify-center animate-pulse"
            style={{
              transform: `translate(${targetPos.x * 100 + offset.x}px, ${-targetPos.y * 100 + offset.y}px)`,
            }}
          >
            <span className="text-xl opacity-50">{hasKey ? "🔓" : "🔒"}</span>
          </div>
        )}

        {Object.entries(manor).map(([coords, room]) => {
          const [x, y] = coords.split(",").map(Number);
          return (
            <div
              key={coords}
              className="absolute w-24 h-24 rounded-lg shadow-2xl border-2 border-amber-900/40 bg-slate-800"
              style={{
                transform: `translate(${x * 100 + offset.x}px, ${-y * 100 + offset.y}px)`,
              }}
            >
              <div
                className="absolute inset-0 flex flex-col items-center justify-center"
                style={{ transform: `rotate(${room.rotation || 0}deg)` }}
              >
                <span className="text-3xl drop-shadow-lg">{room.icon}</span>
                <span className="text-[7px] font-black mt-2 opacity-50 uppercase">
                  {room.name}
                </span>
              </div>
              {room.exits.top && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-amber-500 shadow-[0_0_12px_#f59e0b] z-30 rounded-b-full" />
              )}
              {room.exits.bottom && (
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-amber-500 shadow-[0_0_12px_#f59e0b] z-30 rounded-t-full" />
              )}
              {room.exits.left && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1 bg-amber-500 shadow-[0_0_12px_#f59e0b] z-30 rounded-r-full" />
              )}
              {room.exits.right && (
                <div className="absolute right-0 top-1/2 -translate-y-1/2 h-8 w-1 bg-amber-500 shadow-[0_0_12px_#f59e0b] z-30 rounded-l-full" />
              )}
            </div>
          );
        })}

        {selectedCardIndex !== null &&
          gameStatus === "PLAYING" &&
          Array.from(
            new Set(
              Object.keys(manor).flatMap((c) => {
                const [x, y] = c.split(",").map(Number);
                return [
                  [x, y + 1],
                  [x, y - 1],
                  [x + 1, y],
                  [x - 1, y],
                ].map((p) => `${p[0]},${p[1]}`);
              }),
            ),
          )
            .filter((c) => !manor[c] && !obstacles.has(c))
            .map((coords) => {
              const [x, y] = coords.split(",").map(Number);
              if (!isVisible(x, y)) return null;
              const isValid = isPlacementValid(x, y, hand[selectedCardIndex]);
              const distSlotToKey =
                Math.abs(x - keyPos.x) + Math.abs(y - keyPos.y);
              return (
                <button
                  key={coords}
                  onClick={() => placeRoom(x, y)}
                  className={`absolute w-22 h-22 border-2 border-dashed rounded-xl transition-all z-10 
                  ${isValid ? "border-green-500 bg-green-500/10 hover:bg-green-500/30" : "border-red-500/20 bg-red-500/5 cursor-not-allowed opacity-20"}
                  ${!hasKey && distSlotToKey < distToKey ? "shadow-[inset_0_0_15px_rgba(234,179,8,0.4)] border-amber-500/40" : ""}`}
                  style={{
                    transform: `translate(${x * 100 + offset.x}px, ${-y * 100 + offset.y}px)`,
                  }}
                />
              );
            })}
      </div>

      {/* MAIN */}
      <div className="mt-10 flex gap-6">
        {hand.map((card, index) => (
          <div key={index} className="relative">
            <button
              onClick={() => setSelectedCardIndex(index)}
              className={`w-28 h-36 ${card.color} border-x-2 border-t-2 border-b-8 rounded-2xl flex flex-col items-center p-3 transition-all ${selectedCardIndex === index ? "border-amber-400 -translate-y-6 shadow-2xl scale-110" : "border-slate-900/50 opacity-80 shadow-lg"}`}
            >
              <div
                className="flex flex-col items-center justify-center h-full"
                style={{ transform: `rotate(${card.rotation || 0}deg)` }}
              >
                <span className="text-4xl">{card.icon}</span>
                <p className="text-[9px] font-black uppercase mt-2 tracking-tighter">
                  {card.name}
                </p>
                {(card.id === "kitchen" || card.id === "garden") && (
                  <span className="text-[8px] text-green-400 mt-1 font-bold">
                    +3 ⚡
                  </span>
                )}
              </div>
              <div className="absolute inset-0 pointer-events-none">
                {card.exits.top && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-1 bg-white/40 rounded-b-full" />
                )}
                {card.exits.bottom && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-1 bg-white/40 rounded-t-full" />
                )}
                {card.exits.left && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white/40 rounded-r-full" />
                )}
                {card.exits.right && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white/40 rounded-l-full" />
                )}
              </div>
            </button>
            <button
              onClick={(e) => rotateCard(index, e)}
              className="absolute -top-2 -right-2 bg-amber-500 text-slate-900 rounded-full w-8 h-8 flex items-center justify-center font-bold shadow-xl transition-all z-50 hover:scale-110 active:rotate-45"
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
