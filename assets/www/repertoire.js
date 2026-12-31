window.DATA = [
  {
    "id": "al",
    "name": "Alien Gambit",
    "side": "w",
    "lines": [
      {
        "id": "al_main_bf5",
        "n": "Main 7...Bf5 (Qg6# trap)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7 Kxf7 7.Nf3 Bf5 8.Ne5+ Ke8 9.g4 Bh7 10.Bd3 Bxd3 11.Qxd3",
        "i": "Sac on f7, plant Ne5, chase the bishop with g4+Bd3. ⚠️ Stockfish: Black is ~+3 with best defense (blitz weapon).",
        "k": "",
        "leg": "al0",
        "p": {
          "st": "King Hunt",
          "g": "You are a piece down for a raging attack against an uncastled king stuck on e8 and a shattered dark-square shield.",
          "b": "Push h4–h5 to rip open the g6 square and lock in Black's h8 rook; avoid trading queens.",
          "r": "Threaten Qg6# immediately. Follow with Bf4, O-O-O, and Rhe1 to swarm the e-file while Black's queenside sleeps.",
          "w": "Black wants ...Qd5 (trading queens or hitting h1) or ...e6 + ...Bd6 to trade off your monster e5 knight.",
          "a": [
            "b:d3-g6",
            "g:h2-h4",
            "r:g6",
            "r:e8"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_bf5_qd5",
        "n": "7...Bf5 11...Qd5 (Nf7+ fork)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7 Kxf7 7.Nf3 Bf5 8.Ne5+ Ke8 9.g4 Bh7 10.Bd3 Bxd3 11.Qxd3 Qd5 12.Qg6+ Kd8 13.Nf7+",
        "i": "Punishes ...Qd5 with Qg6+ and the Nf7+ royal/rook fork.",
        "k": "",
        "leg": "al1",
        "p": {
          "st": "King Hunt",
          "g": "You win back the h8 rook and leave Black's king stranded on d8 with zero piece coordination.",
          "b": "Use f3 or c4 later only after your king is safe; focus on piece activity over pawn pushes.",
          "r": "Grab Nxh8, then castle (O-O or O-O-O) and swing Re1 + Bf4 to hunt the exposed d8 king.",
          "w": "Watch your h1 rook on the a8–h1 diagonal after ...Qd5, and don't let Black's queen pick up loose pawns with check.",
          "a": [
            "b:f7-h8",
            "b:c1-f4",
            "r:d8",
            "r:h8"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_be6",
        "n": "7...Be6 (solid block)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7 Kxf7 7.Nf3 Be6 8.Bd3 Nbd7 9.O-O g5 10.Re1",
        "i": "Against ...Be6, develop Bd3, castle, and line Re1 up on the e-file before jumping Ne5+.",
        "k": "",
        "leg": "al2",
        "p": {
          "st": "King Hunt",
          "g": "Black plugged the dark squares with ...Be6 and overextended with ...g5, leaving huge holes on e6 and g6.",
          "b": "Prepare c4 or h4 to pry open lines against the f7 king and undermine the ...g5 pawn.",
          "r": "Jump Ne5+ or Bg6+ when tactics open; keep Re1 staring at e6 and bring Qe2 + Bd2 into the attack.",
          "w": "Black wants ...Kg7, ...Bf7, and ...e6 to untangle and convert the extra piece.",
          "a": [
            "b:f3-e5",
            "g:h2-h4",
            "r:e6",
            "r:f7"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_kg8",
        "n": "7...Kg8 (king tuck)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7 Kxf7 7.Nf3 Kg8 8.Bd3 Be6 9.Qe2 Bf7 10.Ne5",
        "i": "Black tucks the king to g8, trapping Rh8. Aim Bd3 at h7, Qe2 on the e-file, and drop Ne5.",
        "k": "",
        "leg": "al3",
        "p": {
          "st": "King Hunt",
          "g": "Black's h8 rook is jailed in the corner and f7 is chronically weak.",
          "b": "Push f4–f5 (after O-O) or c4 to open diagonals toward g8 before Black can untangle.",
          "r": "Keep Ne5 parked like a monster, castle kingside, and bring Bf4 + Rae1 to pile onto e6 and f7.",
          "w": "Black wants ...e6, ...Nbd7, and ...Bd6 to trade off your e5 knight and survive.",
          "a": [
            "b:d3-g6",
            "g:f2-f4",
            "r:f7",
            "r:h8"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_g5",
        "n": "7...g5 (kingside push)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7 Kxf7 7.Nf3 g5 8.Ne5+ Kg7 9.h4 g4 10.Qd3",
        "i": "Counter-attack the ...g5 hook with h4 and swing Qd3 to target g6.",
        "k": "",
        "leg": "al4",
        "p": {
          "st": "King Hunt",
          "g": "Black's kingside pawns are shredded, leaving a wide-open highway straight to g6 and h7.",
          "b": "Push h5 to fix g6 forever, or f3 to blast open the f-file against the exposed king.",
          "r": "Threaten Qg6# immediately; follow up with Bf4, O-O-O, and Rhe1.",
          "w": "Black will try ...Qe8 to cover g6 and ...h5 to lock the h-file—keep throwing pieces at g6.",
          "a": [
            "b:d3-g6",
            "b:c1-f4",
            "r:g6",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_e6",
        "n": "7...e6 (passive)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 h6 6.Nxf7 Kxf7 7.Nf3 e6 8.Ne5+ Kg8 9.Bd3 Bd6 10.Ng6 Rh7 11.O-O",
        "i": "Ne5+ forces ...Kg8 and Ng6 jails the h7 rook. Castle and bring the other rook to e1.",
        "k": "",
        "leg": "al5",
        "p": {
          "st": "King Hunt",
          "g": "Black's pieces are tangled on the kingside with Rh7 stuck and e6 weak.",
          "b": "Strike with c4 or f4–f5 to open the center and f-file while Black's queenside is undeveloped.",
          "r": "Swing Re1, Bf4 (trading Black's active d6 bishop), and Qf3/Qe2 to keep the bind.",
          "w": "Black wants ...Bd7–e8 to kick your g6 knight and free the h7 rook.",
          "a": [
            "b:f1-e1",
            "b:c1-f4",
            "r:h7",
            "r:e6"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_5bf5",
        "n": "5...Bf5 (no ...h6)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng5 Bf5 6.Bc4 e6 7.Qe2 Be7 8.N1f3 O-O 9.Ne5",
        "i": "No ...h6 means no f7 sac yet—build massive central pressure on e6 and f7.",
        "k": "",
        "leg": "al6",
        "p": {
          "st": "Gambit Attack",
          "g": "Material is equal, and your knights on g5/e5 plus Bc4 and Qe2 dominate the center.",
          "b": "Prepare g4 to chase the f5 bishop and launch a kingside pawn storm, or c3 + Bf4.",
          "r": "Keep eyes on Nxf7 or Nexf7 tactics; castle (O-O or O-O-O) and bring Re1 into the e-file.",
          "w": "Black wants ...c5 or ...Nbd7 to challenge your e5 knight and liquidate the center.",
          "a": [
            "g:g2-g4",
            "b:c1-f4",
            "r:f7",
            "r:e6"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_4bf5",
        "n": "4...Bf5 (Classical, no gambit)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3",
        "i": "When Black plays 4...Bf5 instead of 4...Nf6, there is no Alien Gambit—play the Classical main line with h4–h5 and Bd3.",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Clean central space and rapid queenside castling against Black's solid setup.",
          "b": "Prepare c4 or f4–f5 after O-O-O to open lines.",
          "r": "Develop Bd2, O-O-O, Ne4, and Qe2.",
          "w": "Black will break with ...c5—meet ...c5 with d5 or dxc5 depending on coordination.",
          "a": [
            "b:c1-d2",
            "b:e1-c1",
            "r:c5"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_4nd7",
        "n": "4...Nd7 5.Ng5 (Karpov)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 5.Ng5 Ngf6 6.Bd3 e6 7.N1f3 Bd6 8.Qe2 h6 9.Ne4 Nxe4 10.Qxe4",
        "i": "Against 4...Nd7, jump 5.Ng5 to provoke ...h6 and centralize your queen on e4.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Active queen on e4, open central files, and a kingside hook on h6.",
          "b": "Push c4 or c3 + Bd2 and castle queenside or kingside.",
          "r": "Develop Bd2, O-O-O, and target g6/h6 with Qh4 or Qg4.",
          "w": "Black wants ...Nf6 and ...c5—drop Qe2/Qh4 and keep pressure on the kingside.",
          "a": [
            "b:c1-d2",
            "b:e4-g4",
            "r:h6"
          ]
        },
        "t": "core"
      },
      {
        "id": "al_nd6_mate",
        "n": "Trap 5.Qe2 Ngf6?? 6.Nd6#",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 5.Qe2 Ngf6 6.Nd6#",
        "i": "Classic Caro-Kann smothered mate trap: 5.Qe2 baits 5...Ngf6??, walking right into 6.Nd6#!",
        "k": "p",
        "p": {
          "st": "King Hunt",
          "g": "Checkmate on move 6!",
          "b": "No pawn breaks—6.Nd6# ends the game immediately.",
          "r": "Exploit the pinned e7 pawn with Nd6#.",
          "w": "If Black avoids the trap with 5...e6 or 5...Qc7, develop Nf3 and g3.",
          "a": [
            "b:e4-d6",
            "r:e8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "al_martian_bf7_trap",
        "n": "Martian 8...Bf7 9...Nd7?? (Qg4! Pin)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.N1f3 h6 7.Ne6 fxe6 8.Ne5 Bf7 9.Bc4 Nd7 10.Nxf7 Kxf7 11.Qg4",
        "i": "Martian 8...Bf7 9...Nd7?? (Qg4! Pin)",
        "k": "p",
        "t": "trap"
      },
      {
        "id": "al_martian_bf7_nf6",
        "n": "Martian 8...Bf7 9...Nf6 (Qe2)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.N1f3 h6 7.Ne6 fxe6 8.Ne5 Bf7 9.Bc4 Nf6 10.Qe2",
        "i": "Martian 8...Bf7 9...Nf6 (Qe2)",
        "k": "g",
        "t": "extra"
      },
      {
        "id": "al_martian_bf5_main",
        "n": "Martian 8...Bf5 (9.g4 & Bf4)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.N1f3 h6 7.Ne6 fxe6 8.Ne5 Bf5 9.g4 Bh7 10.Bc4 Qd6 11.Bf4",
        "i": "Martian 8...Bf5 (9.g4 & Bf4)",
        "k": "g",
        "t": "extra"
      },
      {
        "id": "al_martian_bh7",
        "n": "Martian 8...Bh7 (Bd3 & Qg6+)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.N1f3 h6 7.Ne6 fxe6 8.Ne5 Bh7 9.Bd3 Bxd3 10.Qxd3",
        "i": "Martian 8...Bh7 (Bd3 & Qg6+)",
        "k": "g",
        "t": "extra"
      },
      {
        "id": "al_martian_bf7_nf6_nd7",
        "n": "Martian 8...Bf7 9...Nf6 10.Qe2 Nbd7?? (Qh3#)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.N1f3 h6 7.Ne6 fxe6 8.Ne5 Bf7 9.Bc4 Nf6 10.Qe2 Nbd7 11.Nxf7 Kxf7 12.Qxe6+ Kg6 13.Bd3+ Kh5 14.Qh3#",
        "i": "Martian 8...Bf7 9...Nf6 10.Qe2 Nbd7?? (Qh3#)",
        "k": "p",
        "t": "trap"
      },
      {
        "id": "al_martian_bf5_nf6",
        "n": "Martian 8...Bf5 10...Nf6 (12.Bf4 & O-O-O)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.N1f3 h6 7.Ne6 fxe6 8.Ne5 Bf5 9.g4 Bh7 10.Bc4 Nf6 11.Qe2 Nbd7 12.Bf4 g5 13.Bg3 Bg7 14.O-O-O",
        "i": "Martian 8...Bf5 10...Nf6 (12.Bf4 & O-O-O)",
        "k": "g",
        "t": "extra"
      },
      {
        "id": "al_martian_bh7_nf6",
        "n": "Martian 8...Bh7 10...Nf6?? (11.Qg6#)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng5 Bg6 6.N1f3 h6 7.Ne6 fxe6 8.Ne5 Bh7 9.Bd3 Bxd3 10.Qxd3 Nf6 11.Qg6#",
        "i": "Martian 8...Bh7 10...Nf6?? (11.Qg6#)",
        "k": "p",
        "t": "trap"
      }
    ]
  },
  {
    "id": "sc",
    "name": "Scotch",
    "side": "w",
    "lines": [
      {
        "id": "sc_potter_qf6_oo",
        "n": "Potter 4...Bc5 5.Nb3 (6...Qf6 8...O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Qf6 7.Qe2 Nge7 8.Be3 O-O 9.O-O-O d6 10.f3",
        "i": "Main Potter setup: kick Bc5 to b6, cover f2 with Qe2, contest b6 with Be3, castle long, and fortify e4 with f3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Opposite-side castling with a rock-solid center and a ready-made kingside pawn storm.",
          "b": "Launch g4–g5 and h4–h5 (after Kb1) to rip open Black's castled king.",
          "r": "Play Kb1, h4, g4, and Bxb6 axb6 if Black doesn't trade, keeping your queen active on e2/f2.",
          "w": "Black wants ...Be6, ...Ne5, or ...a5–a4 on your b3 knight—play Kb1 and keep a3/Nc1 handy if ...a4 lands.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:g7",
            "r:h7"
          ]
        },
        "c": {
          "18": "Potter setup: opposite-side castling with kingside storm."
        }
      },
      {
        "id": "sc_potter_qf6_bxe3",
        "n": "Potter 6...Qf6 8...Bxe3",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Qf6 7.Qe2 Nge7 8.Be3 Bxe3 9.Qxe3 d6 10.O-O-O O-O 11.f4",
        "i": "When Black trades on e3, your queen lands actively on e3 and 11.f4 starts a fast kingside steamroll.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Centralized queen, castled king, and an easy f4–e5 or g4–h4 attack against Black's kingside.",
          "b": "Push g4 + h4 (or f5 when Black's pieces drift) to pry open lines on the kingside.",
          "r": "Develop Be2/Bc4, put Rhe1 on the e-file, and slide Kb1 before going all-in on g4.",
          "w": "Black wants ...a5–a4 and ...Be6—meet ...a5 with a4 or Kb1 and keep your e4 pawn solid.",
          "a": [
            "g:g2-g4",
            "b:f1-e2",
            "r:g7",
            "r:f5"
          ]
        }
      },
      {
        "id": "sc_potter_nf6",
        "n": "Potter 6...Nf6 7.Qe2 O-O 8.Be3 d5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Nf6 7.Qe2 O-O 8.Be3 d5 9.O-O-O d4 10.Nb5 Nxe4 11.N3xd4 Nxd4 12.Nxd4",
        "i": "When Black strikes with 8...d5 and forks with 9...d4, sidestep with 10.Nb5! After 10...Nxe4 11.N3xd4 Nxd4 12.Nxd4 White holds the d4 outpost and a queenside majority.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Control the open d-file and centralize the knight on d4 after liquidating d5.",
          "b": "Advance f3 and g4 for kingside space once developed.",
          "r": "Develop Bd3, Rhe1, and keep the Nd4 strong.",
          "w": "Watch ...Qe7 or ...Re8 creating pressure along the e-file before White completes development.",
          "a": [
            "b:c3-b5",
            "b:b3-d4",
            "r:d4"
          ]
        },
        "c": {
          "22": "Hold the d4 outpost and queenside majority."
        }
      },
      {
        "id": "sc_potter_a5",
        "n": "Potter 6...a5 (7.a4 + 8.Qe2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 a5 7.a4 Nf6 8.Qe2 d6 9.Be3 Bxe3 10.Qxe3",
        "i": "Meet 6...a5 with 7.a4, stopping ...a4 and permanently securing b5/c4. Continue 8.Qe2, 9.Be3 Bxe3 10.Qxe3 with easy central play.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "7.a4 freezes Black's queenside and leaves b5 permanently weakened while White keeps the standard Potter setup.",
          "b": "Support the center with f2-f4 or jump Nd5 once pieces are developed and kings are castled.",
          "r": "Castle O-O or O-O-O depending on taste, place rooks on e1/d1, and route the knight toward d5.",
          "w": "Because a4 weakened b4 slightly and opened the queenside, don't rush O-O-O blindly into ...b5/counterplay — check O-O vs O-O-O carefully.",
          "a": [
            "g:a2-a4",
            "b:c3-d5",
            "r:b5"
          ]
        }
      },
      {
        "id": "sc_potter_nge7",
        "n": "Potter 6...Nge7 7.Qe2 O-O 8.Be3 d5 (c4! pin)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Nge7 7.Qe2 O-O 8.Be3 d5 9.O-O-O Be6 10.exd5 Bxd5 11.Nxd5 Nxd5 12.c4",
        "i": "Meeting 6...Nge7 with 7.Qe2 and 8.Be3 invites 8...d5 9.O-O-O Be6, where 10.exd5 Bxd5 11.Nxd5 Nxd5 12.c4! pins the knight to Black's queen along the d-file and wins material.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Exploit the d-file pin created by O-O-O to win the pinned d5-knight with c4.",
          "b": "Push c4 to attack the pinned Nd5.",
          "r": "Follow up with c5 (trapping Bb6) or Rxd5 winning a piece.",
          "w": "Watch ...Bxe3+ checks and calculate whether ...Nxe3 leaves Black's queen hanging on d8.",
          "a": [
            "g:c2-c4",
            "b:d1-d8",
            "r:d5"
          ]
        },
        "c": {
          "22": "Pin and win the d5 knight along the d-file."
        }
      },
      {
        "id": "sc_potter_bb4",
        "n": "Potter 5...Bb4+ 6.c3 Be7 7.Bb5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb4+ 6.c3 Be7 7.Bb5",
        "i": "After gaining c3 for free against the check, develop the bishop actively to b5 to pressure c6 and inhibit ...d5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use the extra central tempo from c3 to clamp down with Bb5 and castle smoothly.",
          "b": "Support e4 with f3 or Bd3 if needed.",
          "r": "Castle O-O, develop Bf4 or Bg5, and bring Re1 into play.",
          "w": "Watch ...a6 forcing Bxc6 dxc6, which gives White a healthier pawn structure.",
          "a": [
            "b:f1-b5",
            "r:c6"
          ]
        },
        "c": {
          "10": "Block the check while gaining a free tempo on the bishop and building a strong center.",
          "12": "Develop Bb5 (not Bc4!) to pin/pressure c6 and clamp down on ...d5!"
        }
      },
      {
        "id": "sc_4qf6_bc5",
        "n": "4...Qf6 5.Nb5! Bc5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Bc5 6.Qe2 Bb6 7.N1c3 Nge7 8.Be3 O-O 9.Bxb6 cxb6 10.O-O-O a6 11.Nd6 Nd4 12.Qd3 Qxd6 13.Qxd4 Qxd4 14.Rxd4",
        "i": "Recommended 5.Nb5! hits c7; after 5...Bc5 6.Qe2 defends f2 and 9.Bxb6 wrecks Black's queenside.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Black has ugly doubled b-pawns, a backward d-pawn, and your pieces dominate the d-file.",
          "b": "Push g3 + Bg2 (or f4) and drop Nd6 into the giant d6 hole once Black pushes ...d6.",
          "r": "Plant Nd6 (or Rd6!), develop g3 + Bg2, and pile rooks onto the backward d7/d6 pawn.",
          "w": "Black wants ...a6 to kick Nb5 and ...d5 to free their game—control d5 and jump into d6!",
          "a": [
            "b:b5-d6",
            "b:d1-d6",
            "r:d6",
            "r:b6"
          ]
        }
      },
      {
        "id": "sc_4qf6_kd8",
        "n": "4...Qf6 5.Nb5! Kd8 (7.Be3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Kd8 6.N1c3 Bc5 7.Be3 Bxe3 8.fxe3 Nge7 9.Qd2 a6 10.Nd4",
        "i": "Develop fast with 7.Be3! instead of defending passively—after 7...Bxe3 8.fxe3 White dominates the f-file and centralizes Nd4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Black's king is stuck on d8 and your pieces are ready to flood the central files.",
          "b": "Push f4 or O-O-O + Bc4 to blast open lines against the d8 king.",
          "r": "Castle O-O-O, bring Bc4 + Rhe1, and reroute Na3–c4–d5 (or b1–d2) into the center.",
          "w": "Black wants ...d6, ...Be6, and ...Kc8 to hide the king—open the center with f4/e5 before they consolidate.",
          "a": [
            "b:e1-c1",
            "b:f1-c4",
            "r:d8",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4qf6_bb4",
        "n": "4...Qf6 5.Nb5! Bb4+",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Bb4+ 6.c3 Ba5 7.Be3 a6 8.Nd4 Nge7 9.Be2 O-O 10.O-O",
        "i": "6.c3 kicks the bishop offside to a5; retreat Nd4, castle cleanly, and enjoy a huge center.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Clean central control and faster development while Black's a5 bishop and f6 queen are misplaced.",
          "b": "Push f4 (gaining kingside space and threatening e5) or b4 to trap/harass the a5 bishop.",
          "r": "Develop Nd2–c4 (hitting Ba5!), put Re1 on the e-file, and push f4.",
          "w": "Black wants ...d5 to open the center—keep d5 controlled and harass Ba5 with Nd2–c4.",
          "a": [
            "b:b1-d2",
            "g:f2-f4",
            "r:a5",
            "r:d5"
          ]
        }
      },
      {
        "id": "sc_steinitz",
        "n": "Steinitz 4...Qh4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qh4 5.Nc3 Bb4 6.Be2 Qxe4 7.Nb5 Bxc3+ 8.bxc3 Kd8 9.O-O Nf6 10.Re1 Re8 11.Be3 Qe5 12.c4 d6 13.Nd4",
        "i": "Let Black grab e4; 7.Nb5 forces ...Kd8, then O-O, Re1, and Be3 unleash a fierce attack. Stockfish: ~+0.7.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "You gave up a pawn and wrecked your c-pawns, but Black's king is stuck on d8 and you have the bishop pair.",
          "b": "Push c4 (to free your dark bishop) or f4 to open lines toward the center.",
          "r": "Bring Re1 + Bf3 to harass the queen, then Ba3/Bb2 and Rad1 to dominate the open files.",
          "w": "Black wants ...Nf6, ...Re8, and ...a6 to kick your b5 knight and hide the king.",
          "a": [
            "b:f1-e1",
            "b:e2-f3",
            "r:d8",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_3d6",
        "n": "3...d6 4.d5 Nce7 (Space Bind)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Nf6 6.Nc3 Ng6 7.Be2 Be7 8.O-O O-O 9.Ne1",
        "i": "3...d6 4.d5 Nce7 (Space Bind)",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately before Black can challenge d5.",
          "10": "Develop Nc3 (not h3!) to overprotect e4 and control d5.",
          "12": "Keep Be2 solid (not Bd3!) so White’s queen/f3 remain flexible and ...Bg4 never pins annoyingly.",
          "16": "Clear the f-file with Ne1 to prepare f2-f4 and d3 outpost control."
        }
      },
      {
        "id": "sc_blunder_nf6",
        "n": "5...Nf6 6.e5 Qe7 7.Be3 Ng8 8...d6 (14.Rd1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Qe7 7.Be3 Ng8 8.Nc3 d6 9.Nd5 Qd7 10.exd6 Bxd6 11.Qxg7 Qe6 12.Qxh8 Qxd5 13.Qxg8+ Bf8 14.Rd1",
        "i": "Punishes premature 5...Nf6 6.e5! Qe7 7.Be3 Ng8 with 8.Nc3 d6 9.Nd5! winning the g7 pawn and Black's rook.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Black wasted two moves moving the knight back to g8 and is hopelessly behind in development.",
          "b": "Push f4 or Nd5 to keep Black suffocated—never let them breathe with ...d6 cleanly.",
          "r": "Castle queenside (O-O-O), bring Bc4/Bb5+, and jump Nd5 to fork the queen and c7.",
          "w": "Watch for ...Qb4 trading queens—keep your queen active or trade only if it wins c7/tempo.",
          "a": [
            "b:c3-d5",
            "b:f1-c4",
            "r:c7",
            "r:e7"
          ]
        }
      },
      {
        "id": "sc_nxd4_b6",
        "n": "4...Nxd4 5.Qxd4 b6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 b6 6.Nc3 Bb7 7.Bf4 Nf6 8.O-O-O Bc5 9.Qe5+ Be7 10.Qxc7 Qxc7 11.Bxc7 Bxe4 12.Re1",
        "i": "...b6 is way too slow in an open center; 9.Qe5+ disrupts Black's castling or wins c7. Stockfish: ~+1.5 White.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Massive development lead: your rooks are ready on the d-file while Black's king is stuck in the center.",
          "b": "Push f3 (if needed to blunt Bb7) and h4–g4 if Black somehow castles kingside.",
          "r": "After 9...Qe7 (or ...Be7), grab Qxc7 or dominate the d-file with Nb5/Nd5 and Bc4.",
          "w": "Watch your f2 pawn against ...Bc5 + ...Ng4—keep e5/f2 covered and stay forcing with checks.",
          "a": [
            "b:e5-c7",
            "b:c3-d5",
            "r:c7",
            "r:e8"
          ]
        }
      },
      {
        "id": "sc_nxd4_qf6",
        "n": "6...Qb6 7.Be3 Qxd4 8.Bxd4 Ne7 (19.Kb1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 Ne7 9.Nc3 Nc6 10.O-O-O Nxd4 11.Rxd4 Bc5 12.Rd2 O-O 13.Nd5 Bb6 14.Bc4 Re8 15.f4 c6 16.Nxb6 axb6 17.Rd6 Ra4 18.b3 Rxa2 19.Kb1",
        "i": "After 6...Qb6 7.Be3 Qxd4 8.Bxd4 Ne7, castle long, drop the knight into d5, trade off Black's bishop on b6, and plant Rd6 before kicking the a2 rook with Kb1.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Dominate the open d-file with Rd6 and cramp Black with the e5-f4 pawn wedge.",
          "b": "f4-f5 and b3-b4 to trap or push back Black's queenside rook.",
          "r": "Nc3-d5-b6; Rd4-d2-d6; Bc4 targeting f7.",
          "w": "Do not blunder b2 or a2 without counterplay; 19.Kb1 keeps the king safe and rook active.",
          "a": [
            "b:c3-d5",
            "b:d2-d6",
            "r:f7"
          ]
        },
        "c": {
          "12": "Play 7.Be3! instead of 7.Qxb6 — forces Qxd4 8.Bxd4 with a monster centralized bishop and fast O-O-O.",
          "24": "Leap into d5 immediately eyeing c7 and forcing ...Bb6.",
          "32": "Plant Rd6! Paralyzes d7 and locks Black's queenside pieces in.",
          "36": "Calm king sidestep — defends c2 and prepares Rhd1."
        }
      },
      {
        "id": "sc_3d5",
        "n": "3...d5?! (Bishop pair)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d5 4.exd5 Qxd5 5.Nc3 Bb4 6.Bd2 Bxc3 7.Bxc3",
        "i": "Off-engine 3...d5?! hands you the bishop pair and an open center.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "You have the bishop pair and a lead in development.",
          "b": "Play Be2, O-O, and dxe5 to open the d-file.",
          "r": "Bring Re1 and Ne5/Bf3 to dominate the central files.",
          "w": "Watch ...Bg4 pinning Nf3—meet ...Bg4 with Be2.",
          "a": [
            "b:f1-e2",
            "b:e1-g1",
            "r:d5"
          ]
        },
        "c": {
          "12": "Bishop pair and lead in development."
        }
      },
      {
        "id": "sc_4be7",
        "n": "4...Be7?! (5.Nc3 6.Nxc6 7.e5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Be7 5.Nc3 Nf6 6.Nxc6 bxc6 7.e5",
        "i": "Passive 4...Be7?! lets you trade on c6 and kick the f6 knight with e5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "You have a big central space edge and Black has doubled c-pawns.",
          "b": "Play f4 or Bd3 + O-O and f4.",
          "r": "Develop Bd3, O-O, and Qg4/Qf3 to pressure the kingside.",
          "w": "Black wants ...Nd5 + ...O-O—keep e5 solid and attack.",
          "a": [
            "b:f1-d3",
            "g:f2-f4",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_pgn_1797399179649_0_0",
        "n": "3...d6 4.d5 Nb8 (10.dxc6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb8 5.Be3 Be7 6.Bd3 Nf6 7.h3 c6 8.c4 b5 9.O-O O-O 10.dxc6",
        "i": "Against passive 3...d6 4.d5 Nb8, grab the center cleanly with Be3, Bd3, and c4 before punishing ...c6/b5 with dxc6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Use the c4+d5 bind and lead in development against the retreating knight.",
          "b": "Expand with c4 and push dxc6 when Black plays ...b5 or ...c6.",
          "r": "Be3, Bd3, Nc3, and O-O dominate the center while Black lags on the queenside.",
          "w": "Keep dxc6 timed so Black cannot smoothly recapture and equalize on d5.",
          "a": [
            "g:c2-c4",
            "b:c1-e3",
            "r:d6"
          ]
        },
        "c": {
          "8": "Develop actively to e3 FIRST (not c4 yet) so you control d4/b6 and keep flexible central tension.",
          "10": "Centralize the bishop on d3 to guard e4 and prepare kingside castling.",
          "14": "Clamp down on d5 and build a strong Maróczy-style c4+d5 space bind.",
          "18": "Release the tension cleanly with dxc6, exposing Black’s backward d6 pawn and queenside squares."
        }
      },
      {
        "id": "sc_pgn_1797399488712_0_1",
        "n": "3...d6 4.d5 Nb4 (12.c4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb4 5.h3 Nf6 6.Be3 c6 7.c3 Na6 8.Bxa6 bxa6 9.dxc6 Qc7 10.Qa4 Rb8 11.Nbd2 Be7 12.c4 Rxb2 13.O-O",
        "i": "Against 3...d6 4.d5 Nb4, kick the knight with h3/c3 after securing e3, trade dark-squared bishops off, and seize c4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Punish Black's premature ...Nb4 knight hop with tempo moves and pressure along the queenside.",
          "b": "Strike with c2-c3 kicking the knight, then c4 or dxe5/dxc6 to open lines.",
          "r": "Bc1-e3, Qd1-a4+, and Nbd2 keep pressure on the backward d6 pawn and b-file.",
          "w": "Meet ...Nxe4 with c3 and Qa4+; watch queenside counterplay on b2.",
          "a": [
            "g:c2-c3",
            "b:d1-a4",
            "r:d6"
          ]
        },
        "c": {
          "8": "Take away g4 from Black’s bishop/knight before committing c3.",
          "10": "Develop Be3 FIRST (not c3 yet) to guard d4 and prepare c3 kicking Nb4 with tempo.",
          "12": "Now kick the awkward b4 knight back to a6.",
          "22": "Secure your central space and lock Black’s misplaced a6 knight out."
        }
      },
      {
        "id": "sc_4be7_dxc6",
        "n": "4...Be7?! 6.Nxc6 dxc6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Be7 5.Nc3 Nf6 6.Nxc6 dxc6 7.Qxd8+ Bxd8 8.Bf4",
        "i": "Against 4...Be7?!, play Nxc6 to force ...dxc6, then trade queens with Qxd8+ and develop Bf4 to target c7.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use active piece play and central space against Black's inaccurate 4th move.",
          "b": "Open lines with e5 or Bf4/Be3 while Black's king remains uncastled.",
          "r": "Nc3, Bf4/Be3, Qe2/Qd2, and O-O-O exploit development lead.",
          "w": "Don't trade down carelessly when you have an initiative.",
          "a": [
            "b:b1-c3",
            "b:e1-c1",
            "r:d6"
          ]
        },
        "c": {
          "10": "Snap up the knight FIRST (not e5!) to ruin Black’s structure with ...dxc6.",
          "12": "Trade queens on d8! Forces Bxd8, denying Black castling rights and keeping a clean endgame edge.",
          "14": "Develop Bf4 immediately hitting the weak c7 pawn with tempo."
        }
      },
      {
        "id": "sc_4be7_d6",
        "n": "4...Be7?! 5...d6 (O-O-O Setup)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Be7 5.Nc3 d6 6.Be3 Nf6 7.Qd2 O-O 8.O-O-O",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use active piece play and central space against Black's inaccurate 4th move.",
          "b": "Open lines with e5 or Bf4/Be3 while Black's king remains uncastled.",
          "r": "Nc3, Bf4/Be3, Qe2/Qd2, and O-O-O exploit development lead.",
          "w": "Don't trade down carelessly when you have an initiative.",
          "a": [
            "b:b1-c3",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_4g6_bg7_nge7",
        "n": "4...g6 5.Be3 Bg7 6...Nge7",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 g6 5.Be3 Bg7 6.Nc3 Nge7 7.Qd2 O-O 8.O-O-O",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack the fianchettoed kingside with Be3, f3, Qd2, and O-O-O.",
          "b": "Push g4 and h4-h5 to pry open the h-file and trade off Black's dark-squared bishop.",
          "r": "Qd2, Bh6/Bxg7, and Nd5 create decisive dark-square pressure.",
          "w": "Beware ...Qa5 and ...Bxa2 ideas when Black counters on the queenside.",
          "a": [
            "g:g2-g4",
            "b:e3-h6",
            "r:g7"
          ]
        }
      },
      {
        "id": "sc_4g6_bg7_nf6",
        "n": "4...g6 5.Be3 Bg7 6...Nf6 (10...Ne7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 g6 5.Be3 Bg7 6.Nc3 Nf6 7.Nxc6 bxc6 8.e5 Ng8 9.f4 d6 10.Qf3 Ne7 11.O-O-O O-O 12.Bc4",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack the fianchettoed kingside with Be3, f3, Qd2, and O-O-O.",
          "b": "Push g4 and h4-h5 to pry open the h-file and trade off Black's dark-squared bishop.",
          "r": "Qd2, Bh6/Bxg7, and Nd5 create decisive dark-square pressure.",
          "w": "Beware ...Qa5 and ...Bxa2 ideas when Black counters on the queenside.",
          "a": [
            "g:g2-g4",
            "b:e3-h6",
            "r:g7"
          ]
        }
      },
      {
        "id": "sc_4g6_bg7_bd7",
        "n": "4...g6 5.Be3 Bg7 10...Bd7",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 g6 5.Be3 Bg7 6.Nc3 Nf6 7.Nxc6 bxc6 8.e5 Ng8 9.f4 d6 10.Qf3 Bd7 11.O-O-O Ne7 12.Bc4",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack the fianchettoed kingside with Be3, f3, Qd2, and O-O-O.",
          "b": "Push g4 and h4-h5 to pry open the h-file and trade off Black's dark-squared bishop.",
          "r": "Qd2, Bh6/Bxg7, and Nd5 create decisive dark-square pressure.",
          "w": "Beware ...Qa5 and ...Bxa2 ideas when Black counters on the queenside.",
          "a": [
            "g:g2-g4",
            "b:e3-h6",
            "r:g7"
          ]
        }
      },
      {
        "id": "sc_4g6_d6_be6",
        "n": "4...g6 5...d6 10...Be6 (13.Bh6!)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 g6 5.Be3 d6 6.f3 Bg7 7.Nc3 Nxd4 8.Bxd4 Nf6 9.Qd2 O-O 10.O-O-O Be6 11.g4 c5 12.Be3 Qa5 13.Bh6 Bxa2 14.Bxg7 Kxg7 15.Nxa2 Qxa2 16.Qc3",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack the fianchettoed kingside with Be3, f3, Qd2, and O-O-O.",
          "b": "Push g4 and h4-h5 to pry open the h-file and trade off Black's dark-squared bishop.",
          "r": "Qd2, Bh6/Bxg7, and Nd5 create decisive dark-square pressure.",
          "w": "Beware ...Qa5 and ...Bxa2 ideas when Black counters on the queenside.",
          "a": [
            "g:g2-g4",
            "b:e3-h6",
            "r:g7"
          ]
        }
      },
      {
        "id": "sc_4g6_d6_h5_c5",
        "n": "4...g6 5...d6 10...h5 13...c5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 g6 5.Be3 d6 6.f3 Bg7 7.Nc3 Nxd4 8.Bxd4 Nf6 9.Qd2 O-O 10.O-O-O h5 11.h4 Be6 12.Be2 a6 13.g4 c5 14.Bxf6",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack the fianchettoed kingside with Be3, f3, Qd2, and O-O-O.",
          "b": "Push g4 and h4-h5 to pry open the h-file and trade off Black's dark-squared bishop.",
          "r": "Qd2, Bh6/Bxg7, and Nd5 create decisive dark-square pressure.",
          "w": "Beware ...Qa5 and ...Bxa2 ideas when Black counters on the queenside.",
          "a": [
            "g:g2-g4",
            "b:e3-h6",
            "r:g7"
          ]
        }
      },
      {
        "id": "sc_4g6_d6_h5_hxg4",
        "n": "4...g6 5...d6 10...h5 13...hxg4 (17.Nd5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 g6 5.Be3 d6 6.f3 Bg7 7.Nc3 Nxd4 8.Bxd4 Nf6 9.Qd2 O-O 10.O-O-O h5 11.h4 Be6 12.Be2 a6 13.g4 hxg4 14.h5 gxh5 15.fxg4 Bxg4 16.Bxg4 hxg4 17.Nd5",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack the fianchettoed kingside with Be3, f3, Qd2, and O-O-O.",
          "b": "Push g4 and h4-h5 to pry open the h-file and trade off Black's dark-squared bishop.",
          "r": "Qd2, Bh6/Bxg7, and Nd5 create decisive dark-square pressure.",
          "w": "Beware ...Qa5 and ...Bxa2 ideas when Black counters on the queenside.",
          "a": [
            "g:g2-g4",
            "b:e3-h6",
            "r:g7"
          ]
        }
      },
      {
        "id": "sc_4k_5d6_bxc6_bd2",
        "n": "4...Nf6 5.Nc3 d6 7...Bxc6 (9.Bd2 Qg4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O Ng4 12.Qd3 Ne5 13.Qe2 Qg4 14.f3 Qd7 15.f4",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_bb4_dxc6_bg4",
        "n": "4...Nf6 5.Nc3 Bb4 6...dxc6 (8...Bg4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 dxc6 7.Qxd8+ Kxd8 8.Bd2 Bg4 9.f3 Bh5 10.g4 Bg6 11.h4 h6 12.h5 Bh7 13.O-O-O Ke7 14.e5 Nd7 15.f4",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_bb4_dxc6_be6_g6",
        "n": "4...Nf6 5.Nc3 Bb4 6...dxc6 (8...Be6 11...g6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 dxc6 7.Qxd8+ Kxd8 8.Bd2 Be6 9.Be2 Ke7 10.a3 Bc5 11.f4 g6 12.O-O-O",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_bb4_dxc6_be6_bd4",
        "n": "4...Nf6 5.Nc3 Bb4 6...dxc6 (8...Be6 11...Bd4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 dxc6 7.Qxd8+ Kxd8 8.Bd2 Be6 9.Be2 Ke7 10.a3 Bc5 11.f4 Bd4 12.O-O-O",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_bb4_bxc6_rxb2_cxd5",
        "n": "4...Nf6 5.Nc3 Bb4 11...Bd6 12...Rxb2 (13...cxd5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.Bd2 Rb8 9.O-O O-O 10.Re1 Re8 11.a3 Bd6 12.h3 Rxb2 13.exd5 cxd5 14.Nb5",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_bb4_bxc6_rxb2_c5",
        "n": "4...Nf6 5.Nc3 Bb4 11...Bd6 12...Rxb2 (13...c5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.Bd2 Rb8 9.O-O O-O 10.Re1 Re8 11.a3 Bd6 12.h3 Rxb2 13.exd5 c5 14.Nb5",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_bb4_bxc6_h6",
        "n": "4...Nf6 5.Nc3 Bb4 11...Bd6 12...h6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.Bd2 Rb8 9.O-O O-O 10.Re1 Re8 11.a3 Bd6 12.h3 h6 13.exd5",
        "i": "",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_qg6_nc3_qxc2_qg6",
        "n": "6...Qg6 7.Nc3! Qxc2?? 8.Bc4 Qg6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Qxc2 8.Bc4 Qg6 9.Nd5 Kd8 10.O-O",
        "i": "7.Nc3! sacrifices c2 for a crushing lead in development — after 7...Qxc2?? 8.Bc4 Qg6 9.Nd5 Kd8 10.O-O, Black's king is stranded in the center.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "Punish Black's greedy queen grab with rapid development and c7/e-file threats.",
          "b": "f2-f4-f5 or e5-e6 once rooks hit d1/e1.",
          "r": "Nc3-d5 hitting c7; Bf1-c4; O-O and Rd1/Re1.",
          "w": "Never waste time defending c2 passively with 7.Qc3.",
          "a": [
            "b:c3-d5",
            "b:f1-c4",
            "r:c7"
          ]
        },
        "c": {
          "12": "Develop with 7.Nc3! (+1.2) — ignore the c2 pawn and threaten Nb5!",
          "14": "Develop with tempo! Black's queen is way offside and c7 is defenseless.",
          "16": "Threatens Nxc7 — forces Black's king to lose castling rights."
        }
      },
      {
        "id": "sc_qg6_nc3_qxc2_qf5",
        "n": "6...Qg6 7.Nc3! Qxc2?? 8.Bc4 Qf5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Qxc2 8.Bc4 Qf5 9.O-O Ne7 10.Nb5 Kd8 11.Bd3",
        "i": "If Black's queen retreats to f5, castle immediately, jump Nb5 forcing Kd8, and kick the queen again with Bd3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "Hunt Black's queen with tempo while bringing every piece out.",
          "b": "f2-f4 and Re1 ripping open the e-file.",
          "r": "Nc3-b5; Bc4-d3 hitting Qf5; Bg5/Re1.",
          "w": "Don't rush Nd5 before castling when f5 covers e5.",
          "a": [
            "b:c3-b5",
            "b:c4-d3",
            "r:c7"
          ]
        },
        "c": {
          "18": "Hit c7 with tempo — forces 10...Kd8.",
          "20": "Attacks Qf5 with tempo and vacates c4 for Rc1."
        }
      },
      {
        "id": "sc_qg6_nc3_qxc2_bb4",
        "n": "6...Qg6 7.Nc3! Qxc2?? 8.Bc4 Bb4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Qxc2 8.Bc4 Bb4 9.O-O Qg6 10.Nd5 Ba5 11.b4",
        "i": "Against 8...Bb4, castle calmly, jump Nd5 attacking both Bb4 and c7, then chase the bishop with 11.b4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "Keep the initiative rolling with Nd5 and b4.",
          "b": "b2-b4 kicking the bishop and opening the a3-f8 diagonal.",
          "r": "Nc3-d5; b2-b4; Bd3/Ba3.",
          "w": "Castle first on move 9 so Bxc3 never comes with check or breaks your center.",
          "a": [
            "b:c3-d5",
            "g:b2-b4",
            "r:c7"
          ]
        },
        "c": {
          "18": "Forks Bb4 and c7!",
          "20": "Gains more space and kicks Ba5 off the active diagonal."
        }
      },
      {
        "id": "sc_qg6_nc3_ne7_kd8",
        "n": "6...Qg6 7.Nc3! Ne7 8.Nb5 Kd8",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Ne7 8.Nb5 Kd8 9.Be3 Nc6 10.Qd2 Bb4 11.c3",
        "i": "Against Black's best reply 7...Ne7, hit c7 immediately with 8.Nb5! forcing 8...Kd8, then develop Be3 and meet ...Bb4 with c3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Keep Black's king stuck on d8 and seize the center with O-O-O and f4.",
          "b": "c2-c3 and f2-f4.",
          "r": "Nb5; Be3; Qd2; O-O-O.",
          "w": "Watch 9...Nc6 hitting Qd4 and e5 — 10.Qd2 keeps c2 defended and prepares O-O-O (10...Nxe5 is a poison pawn).",
          "a": [
            "b:c3-b5",
            "b:c1-e3",
            "r:d8"
          ]
        },
        "c": {
          "14": "8.Nb5! hits c7 right away, forcing Black's king to move or queen to retreat.",
          "18": "Steps out of ...Nc6 while keeping c2 defended and preparing O-O-O."
        }
      },
      {
        "id": "sc_qg6_nc3_ne7_qc6",
        "n": "6...Qg6 7.Nc3! Ne7 8.Nb5 Qc6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Ne7 8.Nb5 Qc6 9.Qc4 Qxc4 10.Bxc4 Kd8 11.Bxf7",
        "i": "If Black guards c7 with 8...Qc6, force queens off via 9.Qc4! — after 9...Qxc4 10.Bxc4 Kd8, snap off the free f7 pawn.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Convert an extra pawn and uncastled Black king in the endgame.",
          "b": "f2-f4 and O-O-O.",
          "r": "Qc4 forcing the trade; Bc4xf7.",
          "w": "Don't forget 9.Qc4! hits both Qc6 and c7 simultaneously.",
          "a": [
            "b:d4-c4",
            "b:c4-f7",
            "r:c7"
          ]
        },
        "c": {
          "16": "Forces the queen trade while doubling the threat on c7!",
          "20": "Wins a clean pawn with a totally dominant endgame."
        }
      },
      {
        "id": "sc_qg6_nc3_ne7_nc6",
        "n": "6...Qg6 7.Nc3! Ne7 8.Nb5 Nc6 (9.Qf4!)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Ne7 8.Nb5 Nc6 9.Qf4 Bb4+ 10.Bd2 Bxd2+ 11.Kxd2",
        "i": "When Black counterattacks with 8...Nc6, step back with 9.Qf4! keeping c7 under fire. After 9...Bb4+ 10.Bd2 Bxd2+ 11.Kxd2, Black's king gets stuck defending c7 with ...Kd8 while White takes over with Re1/Rad1.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Keep Black's king stuck on d8 guarding c7 while White dominates the open d- and e-files.",
          "b": "Prioritize fast rook activation (Re1, Rad1) and Bd3 against the misplaced queen on g6, supporting c2-c3 as needed.",
          "r": "Qd4-f4 holds c7; Rhe1 and Rad1 pile up down the central files while Black's pieces tangle.",
          "w": "Do NOT play 9.Nxc7+?? Kd8 — your queen and knight get forked/trapped. Remember 11...Kd8 guards c7, so play for central domination.",
          "a": [
            "b:d4-f4",
            "b:h1-e1",
            "r:d8"
          ]
        },
        "c": {
          "16": "Key move! Keeps c7 attacked without hanging the queen or getting tangled by 9.Nxc7+?."
        }
      },
      {
        "id": "sc_qg6_nc3_d6",
        "n": "6...Qg6 7.Nc3! d6 8.Nb5!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 d6 8.Nb5 Kd8 9.exd6 Bxd6 10.Bf4",
        "i": "Against 7...d6, 8.Nb5! hits c7 right away, forcing 8...Kd8 — then 9.exd6 Bxd6 10.Bf4 piles a third attacker onto d6 while eyeing c7.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Exploit the overloaded d6 bishop and exposed king on d8.",
          "b": "O-O-O to pile onto the d-file.",
          "r": "Nb5; Bf4 attacking d6; O-O-O.",
          "w": "Play 10.Bf4 before Nxd6 so you keep maximum pressure on d6 and c7.",
          "a": [
            "b:c3-b5",
            "b:c1-f4",
            "r:d6"
          ]
        },
        "c": {
          "14": "Hits c7 immediately — 8...Na6 fails to 9.exd6.",
          "18": "Piles a third attacker onto Bd6, eyes c7, and prepares O-O-O!"
        }
      },
      {
        "id": "sc_qg6_nc3_qb6",
        "n": "6...Qg6 7.Nc3! Qb6 8.Qf4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Qb6 8.Qf4 Ne7 9.Bc4 Qg6 10.O-O",
        "i": "If Black offers a queen trade on move 7 with 7...Qb6, keep queens on with 8.Qf4! followed by Bc4 and O-O — Black wasted three queen moves.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Keep queens on to punish Black's huge lag in development.",
          "b": "Nb5 and Be3/Rad1.",
          "r": "Qd4-f4; Bf1-c4 hitting f7; O-O.",
          "w": "Don't help Black untangle by trading queens on b6 here.",
          "a": [
            "b:d4-f4",
            "b:f1-c4",
            "r:f7"
          ]
        },
        "c": {
          "14": "Keep queens on! White's development lead is huge (+2.1)."
        }
      },
      {
        "id": "sc_qg6_nc3_bb4",
        "n": "Trap 6...Qg6 7.Nc3! Bb4?? 8.Qxb4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 Bb4 8.Qxb4 Ne7 9.Nb5 Nd5 10.Qd4",
        "i": "Blitz blunder: Black forgets the queen on d4 attacks b4 — simply take the free bishop with 8.Qxb4!",
        "k": "p",
        "t": "trap",
        "p": {
          "st": "Punish Blunder",
          "g": "Convert a full extra piece cleanly without dropping c2.",
          "b": "Bc4 and O-O.",
          "r": "Qxb4; Nb5; Qd4.",
          "w": "Watch 9...Nd5 attacking the queen — 10.Qd4 keeps everything safe.",
          "a": [
            "b:d4-b4",
            "b:c3-b5",
            "r:b4"
          ]
        },
        "c": {
          "14": "Free piece! Black forgot Qd4 covers b4."
        }
      },
      {
        "id": "sc_qb6_ne7_13c6",
        "n": "6...Qb6 7.Be3 8...Ne7 13...c6 (19.Bf7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 Ne7 9.Nc3 Nc6 10.O-O-O Nxd4 11.Rxd4 Bc5 12.Rd2 O-O 13.Nd5 c6 14.b4 Bb6 15.Nxb6 axb6 16.Kb2 Re8 17.f4 f6 18.Bc4+ Kh8 19.Bf7",
        "i": "If Black kicks Nd5 with 13...c6, counter with 14.b4! forcing Bb6, trade on b6, defend a2 with Kb2, and invade f7 with Bc4+-Bf7.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Damage Black's b-pawns and harass Black's rook and king with Bc4+ and Bf7.",
          "b": "b2-b4 and f2-f4.",
          "r": "b4; Nxb6; Kb2; Bc4+-f7.",
          "w": "Play 14.b4! immediately when ...c6 kicks Nd5 so you force ...Bb6 and ruin Black's b-pawns.",
          "a": [
            "g:b2-b4",
            "b:f1-c4",
            "r:f7"
          ]
        },
        "c": {
          "26": "Intermezzo! Forces ...Bb6 so Nxb6 doubles Black's pawns.",
          "34": "Develops with check before sliding into f7."
        }
      },
      {
        "id": "sc_qb6_ne7_17b5",
        "n": "6...Qb6 7.Be3 8...Ne7 17...b5 (19.Rhd1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 Ne7 9.Nc3 Nc6 10.O-O-O Nxd4 11.Rxd4 Bc5 12.Rd2 O-O 13.Nd5 Bb6 14.Bc4 Re8 15.f4 c6 16.Nxb6 axb6 17.Rd6 b5 18.Bb3 Re7 19.Rhd1",
        "i": "When Black pushes 17...b5 instead of 17...Ra4, tuck the bishop to b3 and double rooks on the d-file with 19.Rhd1.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Double rooks on the d-file to completely paralyze Black's position.",
          "b": "g2-g4 and f4-f5 once rooks are doubled.",
          "r": "Bb3; Rhd1.",
          "w": "Keep the bishop on the a2-g8 diagonal with Bb3.",
          "a": [
            "b:c4-b3",
            "b:h1-d1",
            "r:d7"
          ]
        }
      },
      {
        "id": "sc_qb6_ne7_bb4",
        "n": "6...Qb6 7.Be3 8...Ne7 10...Bb4?! (12.Bc5!)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 Ne7 9.Nc3 Nc6 10.O-O-O Bb4 11.Nd5 Ba5 12.Bc5 Nxe5 13.b4 c6 14.bxa5 cxd5 15.Re1 f6 16.f4 d6 17.Bxd6 Kd7 18.fxe5 Re8 19.Bb5+",
        "i": "Punish 10...Bb4?! with 11.Nd5 Ba5 12.Bc5! stopping castling, then 13.b4 wins the bishop and Re1/f4/Bb5+ crushes Black's pinned pieces.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Trap Black's bishop on a5 and exploit the e-file pin.",
          "b": "b2-b4 winning material, then f2-f4 ripping open the pinned knight.",
          "r": "Nd5; Bc5; b4; Re1; Bb5+.",
          "w": "Play 12.Bc5! first to stop castling and seal the a5 bishop's fate.",
          "a": [
            "b:d4-c5",
            "g:b2-b4",
            "r:e5"
          ]
        },
        "c": {
          "22": "Stops O-O and prepares b4 trapping the bishop on a5!",
          "24": "Traps Ba5 — if ...c6, bxa5 wins a piece."
        }
      },
      {
        "id": "sc_qb6_d6_be6",
        "n": "6...Qb6 7.Be3 8...d6 10...Be6 (11.Bb5+)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 d6 9.exd6 cxd6 10.Nc3 Be6 11.Bb5+ Bd7 12.O-O-O",
        "i": "Against 8...d6 9.exd6 cxd6 10.Nc3 Be6, check on b5 and castle long with massive pressure against the isolated d6 pawn.",
        "k": "",
        "t": "core",
        "p": {
          "st": "IQP",
          "g": "Blockade and pile up on Black's isolated d6 pawn.",
          "b": "Rhe1 and Nd5.",
          "r": "Bb5+; O-O-O; Rhe1.",
          "w": "Trade off dark-squared bishops only on your terms while keeping d6 weak.",
          "a": [
            "b:f1-b5",
            "b:e1-c1",
            "r:d6"
          ]
        },
        "c": {
          "20": "Disrupts Black's coordination before castling long with tempo on d6."
        }
      },
      {
        "id": "sc_qb6_d6_nf6",
        "n": "6...Qb6 7.Be3 8...d6 10...Nf6 (11.Nb5!)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 d6 9.exd6 cxd6 10.Nc3 Nf6 11.Nb5 Kd7 12.Nxa7 Be7 13.Bb5+ Ke6 14.O-O-O Bd8 15.Rhe1+ Kf5 16.Nxc8 Rxc8 17.Bd3+",
        "i": "Punish 10...Nf6 with 11.Nb5! hitting c7 and a7 — after 11...Kd7 12.Nxa7, drag Black's king out with Bb5+, O-O-O, Rhe1+, and Bd3+.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hunt Black's exposed king across the center while up a clean pawn.",
          "b": "Rhe1+ and Bd3+.",
          "r": "Nb5xa7; Bb5+; O-O-O; Rhe1+; Nxc8.",
          "w": "Play 11.Nb5! right away before Black plays ...a6 or ...Be7.",
          "a": [
            "b:c3-b5",
            "b:f1-b5",
            "r:c7"
          ]
        },
        "c": {
          "20": "Forks c7 and a7 — forces 11...Kd7!",
          "28": "Brings the last rook with check against the exposed king."
        }
      },
      {
        "id": "sc_qb6_d6_nf6_mate",
        "n": "Trap 8...d6 14...d5?? (21.b4# King Hunt)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 d6 9.exd6 cxd6 10.Nc3 Nf6 11.Nb5 Kd7 12.Nxa7 Be7 13.Bb5+ Ke6 14.O-O-O d5 15.Rhe1+ Kd6 16.Be5+ Kc5 17.Bd4+ Kb4 18.c3+ Ka5 19.Rxe7 Rxa7 20.a4 Ne8 21.b4#",
        "i": "If Black plays 14...d5?? instead of 14...Bd8, walk the Black king all the way to a5 with checks and deliver 21.b4#!",
        "k": "p",
        "t": "trap",
        "p": {
          "st": "Punish Blunder",
          "g": "Force checkmate on the a5 square with consecutive checks.",
          "b": "c2-c3+, a2-a4, b2-b4#.",
          "r": "Rhe1+; Be5+-d4+; Rxe7.",
          "w": "Keep checking — don't give Black a tempo to hide.",
          "a": [
            "b:h1-e1",
            "g:b2-b4",
            "r:a5"
          ]
        },
        "c": {
          "30": "Drives the king forward onto the c5-b4-a5 mating net!",
          "40": "Pawn checkmate on the rim!"
        }
      },
      {
        "id": "sc_qb6_d6_f6",
        "n": "6...Qb6 7.Be3 8...d6 10...f6 (11.Nb5!)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 d6 9.exd6 cxd6 10.Nc3 f6 11.Nb5 Kd7 12.Nxa7 Ne7 13.O-O-O Nc6 14.Nxc8 Kxc8 15.Bc4 Ra4 16.Be6+ Kc7 17.Bc3",
        "i": "Just like 10...Nf6, 10...f6 runs straight into 11.Nb5! winning the a7 pawn and the bishop pair with a clean endgame edge.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Win a7 and keep the bishop pair active on e6 and c3.",
          "b": "Rhe1 and b2-b3.",
          "r": "Nb5xa7; Bc4-e6+; Bc3.",
          "w": "Tuck Bd4 back to c3 when ...Ra4 hits it.",
          "a": [
            "b:c3-b5",
            "b:f1-c4",
            "r:a7"
          ]
        }
      },
      {
        "id": "sc_qb6_b6_rde8",
        "n": "6...Qb6 7.Be3 8...b6 16...Rde8 (18.Re4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 b6 9.Nc3 Bb7 10.O-O-O O-O-O 11.f3 Ne7 12.Bc4 Nc6 13.Bxf7 Nxd4 14.Rxd4 Bc5 15.Rg4 g6 16.Bd5 Rde8 17.Bxb7+ Kxb7 18.Re4",
        "i": "Against 8...b6, castle long, meet ...Ne7-c6 with 13.Bxf7! grabbing a clean pawn, swing Rg4, trade light-squared bishops on d5, and lock e5 with 18.Re4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold the extra pawn cleanly by trading off Black's active b7 bishop.",
          "b": "a2-a4 and f3-f4.",
          "r": "Bc4xf7; Rd4-g4-e4; Bd5xb7+.",
          "w": "Play 11.f3 first so ...Bb7 never eyes g2.",
          "a": [
            "b:f1-c4",
            "b:c4-f7",
            "r:f7"
          ]
        },
        "c": {
          "24": "Tactical grab! 13...Nxd4 14.Rxd4 leaves White up a clean pawn.",
          "30": "Neutralizes the monster b7 bishop while defending e5!"
        }
      },
      {
        "id": "sc_qb6_b6_bxd5",
        "n": "6...Qb6 7.Be3 8...b6 16...Bxd5 (18.Nf6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 b6 9.Nc3 Bb7 10.O-O-O O-O-O 11.f3 Ne7 12.Bc4 Nc6 13.Bxf7 Nxd4 14.Rxd4 Bc5 15.Rg4 g6 16.Bd5 Bxd5 17.Nxd5 c6 18.Nf6 Be7 19.Ne4",
        "i": "If Black swaps bishops with 16...Bxd5, recapture Nxd5, hop into f6, and plant the knight on e4 backing up the extra pawn.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Plant the knight on e4 to lock down d6 and convert the extra pawn.",
          "b": "c2-c4 and Rd1.",
          "r": "Nc3-d5-f6-e4.",
          "w": "Keep the knight active via f6-e4 instead of retreating to c3.",
          "a": [
            "b:c3-d5",
            "b:f6-e4",
            "r:d6"
          ]
        },
        "c": {
          "34": "Jumps into f6 with tempo on d7 before rerouting to e4."
        }
      },
      {
        "id": "sc_qb6_b6_rhe8",
        "n": "6...Qb6 7.Be3 8...b6 16...Rhe8 (21.Re2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 b6 9.Nc3 Bb7 10.O-O-O O-O-O 11.f3 Ne7 12.Bc4 Nc6 13.Bxf7 Nxd4 14.Rxd4 Bc5 15.Rg4 g6 16.Bd5 Rhe8 17.Bxb7+ Kxb7 18.Re4 c6 19.Rd1 a5 20.f4 d5 21.Re2",
        "i": "Against 16...Rhe8, trade on b7, anchor e5 with Re4, centralize Rd1, and meet ...d5 with 21.Re2 staying a solid pawn up.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Consolidate the extra pawn against ...d5.",
          "b": "g2-g4 and Kb1.",
          "r": "Re4-e2; Rd1.",
          "w": "Don't take en passant if it activates Black's pieces — 21.Re2 keeps everything solid.",
          "a": [
            "b:g4-e4",
            "b:h1-d1",
            "r:d5"
          ]
        }
      },
      {
        "id": "sc_qb6_bb4_ba5",
        "n": "6...Qb6 7.Be3 8...Bb4+ 10...Ba5 (12.Bxb6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 Bb4+ 9.Nc3 Ne7 10.a3 Ba5 11.b4 Bb6 12.Bxb6 axb6 13.Bd3",
        "i": "Against 8...Bb4+ 9.Nc3 Ne7, kick the bishop with 10.a3 Ba5 11.b4 Bb6, trade on b6 to shatter Black's pawns, and develop 13.Bd3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Damage Black's queenside structure and castle quickly with a strong center.",
          "b": "f2-f4 and O-O.",
          "r": "a3-b4; Bxb6; Bd3; O-O.",
          "w": "Develop 13.Bd3 (not 13.Nb5? which drops b4/loses the edge after ...Kd8).",
          "a": [
            "g:b2-b4",
            "b:f1-d3",
            "r:b6"
          ]
        },
        "c": {
          "22": "Shatters Black's queenside pawns before developing calmly.",
          "24": "Develops cleanly and prepares O-O (+1.03) — avoid premature 13.Nb5?."
        }
      },
      {
        "id": "sc_qb6_bb4_bxc3",
        "n": "6...Qb6 7.Be3 8...Bb4+ 10...Bxc3+ (17.g3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qb6 7.Be3 Qxd4 8.Bxd4 Bb4+ 9.Nc3 Ne7 10.a3 Bxc3+ 11.Bxc3 O-O 12.O-O-O Nc6 13.Bc4 a6 14.f4 Re8 15.Bd5 Ne7 16.Bf3 Ng6 17.g3",
        "i": "If Black gives up the bishop pair on c3, castle long, sweep the board with Bc4-d5-f3, push f4, and solidify with 17.g3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Dominate both long diagonals with the unopposed bishop pair.",
          "b": "f4-f5 and h2-h4-h5.",
          "r": "Bc3; Bc4-d5-f3; O-O-O; Rhe1.",
          "w": "Protect f4 with 17.g3 so ...Ng6 never gets counterplay.",
          "a": [
            "b:f1-c4",
            "g:f2-f4",
            "r:g7"
          ]
        },
        "c": {
          "22": "Castle long immediately with the bishop pair and open d-file.",
          "32": "Cements f4 and shuts down Black's knight on g6 (+1.77)."
        }
      },
      {
        "id": "sc_potter_d6_9f3_bxe3_a3",
        "n": "Potter 6...d6 9.f3 Bxe3 (13.a3 clamp)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Bxe3 10.Qxe3 Be6 11.O-O-O Bxb3 12.cxb3 a5 13.a3",
        "i": "Play the accurate 9.f3! move order before O-O-O. After 9...Bxe3 10.Qxe3 Be6 11.O-O-O Bxb3 12.cxb3 a5, clamp with 13.a3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Neutralize Black's queenside advance with a3, use the semi-open c-file, and expand carefully.",
          "b": "Prepare g4 with h3 (never h4).",
          "r": "Bring Kb1, Rc1, and Bc4/Bd3 into active posts.",
          "w": "Do NOT play h4—it weakens g4 and lets Black's knight hop into g4 with tempo.",
          "a": [
            "g:a2-a3",
            "g:h2-h3",
            "b:h1-c1",
            "r:g4"
          ]
        },
        "c": {
          "24": "Blunt Black's queenside push and use the semi-open c-file."
        }
      },
      {
        "id": "sc_potter_d6_9f3_be6_mate",
        "n": "Potter 6...d6 9.f3 Be6 (g6 mate)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Be6 10.O-O-O Qd7 11.g4 h6 12.g5 hxg5 13.Bxg5 Nh7 14.h4 Nxg5 15.hxg5 f6 16.g6 Rfd8 17.Qh2 Kf8 18.Qh8+ Ke7 19.Qxg7+ Ke8 20.Rh8+ Bg8 21.Rxg8#",
        "i": "9.f3! delays castling so 9...Be6 10.O-O-O Qd7 meets the fierce g4-g5-g6 storm ripping open the h-file.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Rip open the h-file with g4-g5 and h4, then lock the king in with g6.",
          "b": "Push g4-g5-g6 and h4 to open the h-file.",
          "r": "Swing Qe2 to h2 and double with Rh1 on the open h-file.",
          "w": "If Black plays 11...a5 instead of 11...h6, answer ...a4 cleanly with a3.",
          "a": [
            "g:g4-g5",
            "g:h2-h4",
            "b:e2-h2",
            "r:h8"
          ]
        }
      },
      {
        "id": "sc_potter_d6_9f3_qe7_h5",
        "n": "Potter 6...d6 9.f3 Qe7 (16.h5! sac)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Be6 10.O-O-O Qe7 11.g4 Nd7 12.h4 a5 13.a3 a4 14.Nd2 Rfe8 15.g5 g6 16.h5 gxh5 17.Bxb6 Nxb6 18.Rxh5",
        "i": "9.f3! keeps flexibility; after 9...Qe7 10.O-O-O, launch g4/h4 and rip open the h-file with 18.Rxh5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Open the h-file via h5! while neutralizing Black's ...a5-a4 counterplay with a3.",
          "b": "Push g5 and h5 to crack open g6.",
          "r": "Trade Bxb6, recapture Rxh5, and double rooks on the h-file.",
          "w": "If Black declines with 16...Qf8 instead of 16...gxh5, push 17.f4 and activate Bh3.",
          "a": [
            "g:h4-h5",
            "b:e3-b6",
            "b:h1-h5",
            "r:h7"
          ]
        },
        "c": {
          "34": "Rip open the h-file after trading off b6."
        }
      },
      {
        "id": "sc_nxd4_d6_7bf4_be6",
        "n": "4...Nxd4 5.Qxd4 d6 7.Bf4 (9...Be6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Nf6 7.Bf4 Be7 8.O-O-O O-O 9.f3 Be6 10.Kb1 c5 11.Qf2 Qa5 12.Bxd6 Bxd6 13.Rxd6 Rfc8 14.e5 Ne8 15.Rd1",
        "i": "Against 4...Nxd4 5.Qxd4 d6, develop actively with 7.Bf4! targeting d6/c7 and castling O-O-O for a crisp central initiative.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_qg6_nc3_c6_10bf4",
        "n": "6...Qg6 7.Nc3 c6 8.Ne4 (10.Bf4!)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 c6 8.Ne4 d5 9.exd6 Bf5 10.Bf4 Rd8 11.O-O-O Nf6 12.Nc5 b6 13.Qe5+ Be6 14.Nxe6 Bxd6 15.Nc7+ Kf8 16.Rxd6",
        "i": "After 6...Qg6 7.Nc3 c6 8.Ne4 d5 9.exd6 Bf5, develop with tempo via 10.Bf4! keeping the monster d6 wedge intact.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Defend e4 and ride the protected d6 wedge to a crushing development lead.",
          "b": "Castle O-O-O, bring Bd3/Rhe1, and meet ...O-O-O with active central threats.",
          "r": "Bc1-f4 guards e4 and hits along the h2-b8 diagonal; Nc5 jumps in once c6 gives way.",
          "w": "Remember 9.exd6 en passant and meet 10...Rd8 with 11.O-O-O!",
          "a": [
            "b:c1-f4",
            "g:e5-d6",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_4k_5d6_kf8_12be3",
        "n": "4...Nf6 5.Nc3 d6 7...bxc6 (11...Kf8 12.Be3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 bxc6 8.Qf3 Be7 9.e5 dxe5 10.Nxc6 Bxc6 11.Qxc6+ Kf8 12.Be3 Rb8 13.Rd1 Bd6 14.Bc5",
        "i": "Both 7...Bxc6 and 7...bxc6 reach 11.Qxc6+ Kf8; unify on 12.Be3! Rb8 13.Rd1 Bd6 14.Bc5 winning the pin.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_5d6_nd7_15nxc7",
        "n": "4...Nf6 5.Nc3 d6 7...bxc6 (11...Nd7 15.Nxc7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 bxc6 8.Qf3 Be7 9.e5 dxe5 10.Nxc6 Bxc6 11.Qxc6+ Nd7 12.Be3 O-O 13.O-O-O Bd6 14.Nb5 Nb6 15.Nxc7 Qxc7 16.Rxd6 Qxc6 17.Rxc6",
        "i": "Against 11...Nd7, pressure d6 immediately with 12.Be3, 13.O-O-O, 14.Nb5, and 15.Nxc7! netting material.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_4k_bb4_bxc6_bg4_14bxf6",
        "n": "4...Nf6 5.Nc3 Bb4 11...Bg4 (14.Bxf6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.Bd2 Rb8 9.O-O O-O 10.Re1 Re8 11.a3 Bg4 12.Qc1 Bxc3 13.Bxc3 dxe4 14.Bxf6 Qxf6 15.Bxe4",
        "i": "After 11...Bg4 12.Qc1 Bxc3 13.Bxc3 dxe4, simplify favorably with 14.Bxf6 Qxf6 15.Bxe4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5qf6_6qg6_7c6",
        "n": "6...Qg6 10...O-O-O (12.d7+)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Qf6 6.e5 Qg6 7.Nc3 c6 8.Ne4 d5 9.exd6 Bf5 10.Bf4 O-O-O 11.Qxa7 Bxe4 12.d7+",
        "i": "Unified Scotch branch: 6...Qg6 10...O-O-O (12.d7+).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Answer 6...Qg6 with 7.Nc3! keeping rapid development and attacking c7/d5.",
          "b": "Drive the queen around and push c3/exd6 en passant if Black plays ...d5.",
          "r": "Nc3-b5/e4, Bc4/Bd3, Bf4, and O-O-O seize full initiative.",
          "w": "Watch ...Qxc2 grabbing the pawn; reply 8.Bc4! attacking f7.",
          "a": [
            "b:c3-e4",
            "b:f1-c4",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6nf6_7be7",
        "n": "5.Qxd4 5...d6 6...Nf6 9...Be6 10...a6 (11.g4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Nf6 7.Bf4 Be7 8.O-O-O O-O 9.f3 Be6 10.Kb1 a6 11.g4",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Nf6 9...Be6 10...a6 (11.g4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6nf6_7be7_9c5",
        "n": "5.Qxd4 5...d6 6...Nf6 7...Be7 9...c5 (15.Qxc5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Nf6 7.Bf4 Be7 8.O-O-O O-O 9.f3 c5 10.Qe3 a6 11.e5 Nh5 12.exd6 Bf6 13.Be5 Re8 14.Bxf6 Nxf6 15.Qxc5",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Nf6 7...Be7 9...c5 (15.Qxc5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6nf6_7be7_9a6",
        "n": "5.Qxd4 5...d6 6...Nf6 7...Be7 9...a6 (18.Bxd6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Nf6 7.Bf4 Be7 8.O-O-O O-O 9.f3 a6 10.g4 b5 11.Kb1 c5 12.Qf2 b4 13.Ne2 a5 14.Ng3 Be6 15.g5 Nd7 16.Nf5 Bxf5 17.exf5 Bxg5 18.Bxd6",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Nf6 7...Be7 9...a6 (18.Bxd6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6nf6_7be6",
        "n": "5.Qxd4 5...d6 6...Nf6 7...Be6 (8.O-O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Nf6 7.Bf4 Be6 8.O-O-O",
        "i": "Transposes to 6...Be6 7.Bf4 Nf6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        },
        "c": {
          "13": "Transposes to 6...Be6 7.Bf4 Nf6."
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6be6_7nf6",
        "n": "5.Qxd4 5...d6 6...Be6 7...Nf6 10...Qc8 (17.Rhe1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Be6 7.Bf4 Nf6 8.O-O-O Be7 9.e5 dxe5 10.Qxe5 Qc8 11.Nb5 O-O 12.Nxc7 Rb8 13.Nxe6 fxe6 14.Qxb8 Qxb8 15.Bxb8 Rxb8 16.Bc4 Kf7 17.Rhe1",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Be6 7...Nf6 10...Qc8 (17.Rhe1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6be6_7nf6_10bd6_11nd7",
        "n": "5.Qxd4 5...d6 6...Be6 10...Bd6 11...Nd7 (21.Qxf4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Be6 7.Bf4 Nf6 8.O-O-O Be7 9.e5 dxe5 10.Qxe5 Bd6 11.Bb5+ Nd7 12.Qxg7 Bxf4+ 13.Kb1 Rf8 14.Bxd7+ Bxd7 15.Nd5 c6 16.Nf6+ Ke7 17.Nxd7 Qxd7 18.Rhe1+ Qe6 19.Rxe6+ Kxe6 20.Qg4+ f5 21.Qxf4",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Be6 10...Bd6 11...Nd7 (21.Qxf4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6be6_7nf6_10bd6_11kf8",
        "n": "5.Qxd4 5...d6 6...Be6 10...Bd6 11...Kf8 (15.Rhe1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Be6 7.Bf4 Nf6 8.O-O-O Be7 9.e5 dxe5 10.Qxe5 Bd6 11.Bb5+ Kf8 12.Qe3 h5 13.Be2 Qe7 14.Bxd6 cxd6 15.Rhe1",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Be6 10...Bd6 11...Kf8 (15.Rhe1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6be6_7be7",
        "n": "5.Qxd4 5...d6 6...Be6 7...Be7 16...Rc8 (17.Rhd1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Be6 7.Bf4 Be7 8.Qxg7 Bf6 9.Qg3 Qe7 10.Bb5+ c6 11.Bxd6 Qd7 12.O-O-O cxb5 13.e5 Be7 14.Qg7 Bxd6 15.Rxd6 Qe7 16.Ne4 Rc8 17.Rhd1",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Be6 7...Be7 16...Rc8 (17.Rhd1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5d6_6be6_7be7_16qc7",
        "n": "5.Qxd4 5...d6 6...Be6 7...Be7 16...Qc7 (18.Qxc7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 d6 6.Nc3 Be6 7.Bf4 Be7 8.Qxg7 Bf6 9.Qg3 Qe7 10.Bb5+ c6 11.Bxd6 Qd7 12.O-O-O cxb5 13.e5 Be7 14.Qg7 Bxd6 15.Rxd6 Qe7 16.Ne4 Qc7 17.Rxe6+ fxe6 18.Qxc7",
        "i": "Unified Scotch branch: 5.Qxd4 5...d6 6...Be6 7...Be7 16...Qc7 (18.Qxc7).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5ne7_6nc6_7bb4",
        "n": "5.Qxd4 5...Ne7 6...Nc6 9...d6 13...Bxc3",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Ne7 6.Nc3 Nc6 7.Qe3 Bb4 8.Bd2 O-O 9.O-O-O d6 10.Qg3 Be6 11.f4 f5 12.exf5 Bxf5 13.a3 Bxc3 14.Bxc3",
        "i": "Unified Scotch branch: 5.Qxd4 5...Ne7 6...Nc6 9...d6 13...Bxc3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5ne7_6nc6_7bb4_9d6_13bc5",
        "n": "5.Qxd4 5...Ne7 6...Nc6 9...d6 13...Bc5 (16.Qxd3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Ne7 6.Nc3 Nc6 7.Qe3 Bb4 8.Bd2 O-O 9.O-O-O d6 10.Qg3 Be6 11.f4 f5 12.exf5 Bxf5 13.a3 Bc5 14.Nd5 Bd4 15.Bd3 Bxd3 16.Qxd3",
        "i": "Unified Scotch branch: 5.Qxd4 5...Ne7 6...Nc6 9...d6 13...Bc5 (16.Qxd3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5ne7_6nc6_7bb4_9re8",
        "n": "5.Qxd4 5...Ne7 6...Nc6 7...Bb4 9...Re8 (12.Bd3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Ne7 6.Nc3 Nc6 7.Qe3 Bb4 8.Bd2 O-O 9.O-O-O Re8 10.a3 Ba5 11.f4 d6 12.Bd3",
        "i": "Unified Scotch branch: 5.Qxd4 5...Ne7 6...Nc6 7...Bb4 9...Re8 (12.Bd3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5ne7_6nc6_7bd6",
        "n": "5.Qxd4 5...Ne7 6...Nc6 7...Bd6 (12.Qg3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Ne7 6.Nc3 Nc6 7.Qe3 Bd6 8.Bd2 O-O 9.O-O-O Re8 10.h4 Ne5 11.f4 Ng4 12.Qg3",
        "i": "Unified Scotch branch: 5.Qxd4 5...Ne7 6...Nc6 7...Bd6 (12.Qg3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5ne7_6d6",
        "n": "5.Qxd4 5...Ne7 6...d6 (12.h4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Ne7 6.Nc3 d6 7.Be3 Nc6 8.Qd2 Be7 9.Be2 O-O 10.f4 f5 11.O-O-O fxe4 12.h4",
        "i": "Unified Scotch branch: 5.Qxd4 5...Ne7 6...d6 (12.h4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6qe7_7ng8",
        "n": "5.Qxd4 5...Nf6 6...Qe7 8...c6 11...d6 (12.Bg3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Qe7 7.Be3 Ng8 8.Nc3 c6 9.O-O-O f6 10.Bf4 fxe5 11.Bxe5 d6 12.Bg3",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Qe7 8...c6 11...d6 (12.Bg3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6qe7_7ng8_8c6_11nf6",
        "n": "5.Qxd4 5...Nf6 6...Qe7 8...c6 11...Nf6 (19.Nc7+)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Qe7 7.Be3 Ng8 8.Nc3 c6 9.O-O-O f6 10.Bf4 fxe5 11.Bxe5 Nf6 12.Bc4 d5 13.Rhe1 Be6 14.Bxf6 gxf6 15.Bxd5 cxd5 16.Nxd5 Bh6+ 17.Kb1 Qf7 18.Rxe6+ Qxe6 19.Nc7+",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Qe7 8...c6 11...Nf6 (19.Nc7+).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6qe7_7c5",
        "n": "5.Qxd4 5...Nf6 6...Qe7 7...c5 9...dxe3 (11.fxe3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Qe7 7.Be3 c5 8.exf6 cxd4 9.fxe7 dxe3 10.exf8=Q+ Rxf8 11.fxe3",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Qe7 7...c5 9...dxe3 (11.fxe3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6qe7_7c5_9bxe7",
        "n": "5.Qxd4 5...Nf6 6...Qe7 7...c5 9...Bxe7 (11.Bd3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Qe7 7.Be3 c5 8.exf6 cxd4 9.fxe7 Bxe7 10.Bxd4 O-O 11.Bd3",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Qe7 7...c5 9...Bxe7 (11.Bd3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6ng8_7d6",
        "n": "5.Qxd4 5...Nf6 6...Ng8 7...d6 12...cxd6 (13.Bxg7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Ng8 7.Nc3 d6 8.Bf4 dxe5 9.Qxe5+ Qe7 10.Nb5 Qxe5+ 11.Bxe5 Bd6 12.Nxd6+ cxd6 13.Bxg7",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Ng8 7...d6 12...cxd6 (13.Bxg7).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6ng8_7d6_12kf8",
        "n": "5.Qxd4 5...Nf6 6...Ng8 7...d6 12...Kf8 (15.Nxa8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Ng8 7.Nc3 d6 8.Bf4 dxe5 9.Qxe5+ Qe7 10.Nb5 Qxe5+ 11.Bxe5 Bd6 12.Nxd6+ Kf8 13.Ne8 f6 14.Nxc7 fxe5 15.Nxa8",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Ng8 7...d6 12...Kf8 (15.Nxa8).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6ng8_7ne7",
        "n": "5.Qxd4 5...Nf6 6...Ng8 7...Ne7 (8.Bf4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Ng8 7.Nc3 Ne7 8.Bf4",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Ng8 7...Ne7 (8.Bf4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5nf6_6ng8_7c5",
        "n": "5.Qxd4 5...Nf6 6...Ng8 7...c5 (17.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 Nf6 6.e5 Ng8 7.Nc3 c5 8.Qe4 Ne7 9.Bg5 h6 10.Nb5 Qa5+ 11.Bd2 Qb6 12.Nd6+ Kd8 13.Nxf7+ Ke8 14.Nxh8 Qxb2 15.Rd1 Qxa2 16.Bc4 Qb2 17.O-O",
        "i": "Unified Scotch branch: 5.Qxd4 5...Nf6 6...Ng8 7...c5 (17.O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5c5_6d6",
        "n": "5.Qxd4 5...c5 6...d6 (17.Na4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 c5 6.Qe3 d6 7.Nc3 Nf6 8.b3 Be7 9.Bb2 O-O 10.O-O-O Ng4 11.Qd2 Bg5 12.f4 Bh6 13.h3 Nf6 14.g4 g5 15.fxg5 Bg7 16.gxf6 Qxf6 17.Na4",
        "i": "Guards b2 against ...Qxb2# while uncovering Bb2 on Qf6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Step the queen back safely to e3 and attack Black's weakened d6 square.",
          "b": "Use b3/Bb2 and g4 against ...Ng4, securing long-term dark-square play.",
          "r": "Bb2, Nc3, O-O-O, and Na4 guard b2 while hitting the queen.",
          "w": "Meet ...Ng4 with Qd2 and remember 17.Na4! prevents ...Qxb2#.",
          "a": [
            "b:c1-b2",
            "b:c3-a4",
            "r:f6"
          ]
        },
        "c": {
          "32": "Guards b2 against ...Qxb2# while uncovering Bb2 on Qf6."
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5c5_6nf6_9qe7",
        "n": "5.Qxd4 5...c5 6...Nf6 9...Qe7 14...f6 (18.Qf4+)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 c5 6.Qe3 Nf6 7.e5 Nd5 8.Qf3 Nb4 9.Bc4 Qe7 10.O-O Nxc2 11.Nc3 Nxa1 12.Ne4 Nc2 13.Nd6+ Kd8 14.Bg5 f6 15.exf6 gxf6 16.Bxf6 Nd4 17.Nf7+ Kc7 18.Qf4+",
        "i": "Unified Scotch branch: 5.Qxd4 5...c5 6...Nf6 9...Qe7 14...f6 (18.Qf4+).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Step the queen back safely to e3 and attack Black's weakened d6 square.",
          "b": "Use b3/Bb2 and g4 against ...Ng4, securing long-term dark-square play.",
          "r": "Bb2, Nc3, O-O-O, and Na4 guard b2 while hitting the queen.",
          "w": "Meet ...Ng4 with Qd2 and remember 17.Na4! prevents ...Qxb2#.",
          "a": [
            "b:c1-b2",
            "b:c3-a4",
            "r:f6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5c5_6nf6_9qe7_14qxg5",
        "n": "5.Qxd4 5...c5 6...Nf6 9...Qe7 14...Qxg5 (17.Ne4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 c5 6.Qe3 Nf6 7.e5 Nd5 8.Qf3 Nb4 9.Bc4 Qe7 10.O-O Nxc2 11.Nc3 Nxa1 12.Ne4 Nc2 13.Nd6+ Kd8 14.Bg5 Qxg5 15.Nxf7+ Kc7 16.Nxg5 Be7 17.Ne4",
        "i": "Unified Scotch branch: 5.Qxd4 5...c5 6...Nf6 9...Qe7 14...Qxg5 (17.Ne4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Step the queen back safely to e3 and attack Black's weakened d6 square.",
          "b": "Use b3/Bb2 and g4 against ...Ng4, securing long-term dark-square play.",
          "r": "Bb2, Nc3, O-O-O, and Na4 guard b2 while hitting the queen.",
          "w": "Meet ...Ng4 with Qd2 and remember 17.Na4! prevents ...Qxb2#.",
          "a": [
            "b:c1-b2",
            "b:c3-a4",
            "r:f6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5c5_6nf6_9nxc2",
        "n": "5.Qxd4 5...c5 6...Nf6 9...Nxc2+ 15...Qc6 (16.Bb5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 c5 6.Qe3 Nf6 7.e5 Nd5 8.Qf3 Nb4 9.Bc4 Nxc2+ 10.Kd1 d5 11.exd6 Qxd6+ 12.Kxc2 Qg6+ 13.Bd3 Qd6 14.Nc3 Be6 15.Bf4 Qc6 16.Bb5",
        "i": "Unified Scotch branch: 5.Qxd4 5...c5 6...Nf6 9...Nxc2+ 15...Qc6 (16.Bb5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Step the queen back safely to e3 and attack Black's weakened d6 square.",
          "b": "Use b3/Bb2 and g4 against ...Ng4, securing long-term dark-square play.",
          "r": "Bb2, Nc3, O-O-O, and Na4 guard b2 while hitting the queen.",
          "w": "Meet ...Ng4 with Qd2 and remember 17.Na4! prevents ...Qxb2#.",
          "a": [
            "b:c1-b2",
            "b:c3-a4",
            "r:f6"
          ]
        }
      },
      {
        "id": "sc_nxd4_4nxd4_5c5_6nf6_9nxc2_15qb6",
        "n": "5.Qxd4 5...c5 6...Nf6 9...Nxc2+ 15...Qb6 (18.Rhe1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nxd4 5.Qxd4 c5 6.Qe3 Nf6 7.e5 Nd5 8.Qf3 Nb4 9.Bc4 Nxc2+ 10.Kd1 d5 11.exd6 Qxd6+ 12.Kxc2 Qg6+ 13.Bd3 Qd6 14.Nc3 Be6 15.Bf4 Qb6 16.Bb5+ Kd8 17.Rad1+ Kc8 18.Rhe1",
        "i": "Unified Scotch branch: 5.Qxd4 5...c5 6...Nf6 9...Nxc2+ 15...Qb6 (18.Rhe1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Step the queen back safely to e3 and attack Black's weakened d6 square.",
          "b": "Use b3/Bb2 and g4 against ...Ng4, securing long-term dark-square play.",
          "r": "Bb2, Nc3, O-O-O, and Na4 guard b2 while hitting the queen.",
          "w": "Meet ...Ng4 with Qd2 and remember 17.Na4! prevents ...Qxb2#.",
          "a": [
            "b:c1-b2",
            "b:c3-a4",
            "r:f6"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6",
        "n": "Potter 6...d6 10...Qe7 12...Nde5 (17.Bxe2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Be6 10.O-O-O Qe7 11.g4 Nd7 12.h4 Nde5 13.Nd5 Bxd5 14.exd5 Na5 15.Nd4 Nec4 16.Bg1 Qxe2 17.Bxe2",
        "i": "Unified Scotch branch: Potter 6...d6 10...Qe7 12...Nde5 (17.Bxe2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9re8_11bxb3",
        "n": "Potter 6...d6 9...Re8 11...Bxb3 (15.h4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Re8 10.O-O-O Be6 11.g4 Bxb3 12.axb3 Bxe3+ 13.Qxe3 a5 14.g5 Nd7 15.h4",
        "i": "Unified Scotch branch: Potter 6...d6 9...Re8 11...Bxb3 (15.h4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9re8_11ne5_15h6",
        "n": "Potter 6...d6 11...Ne5 15...h6 (17.Bg2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Re8 10.O-O-O Be6 11.g4 Ne5 12.h3 Bxb3 13.axb3 c6 14.Kb1 Bxe3 15.Qxe3 h6 16.f4 Ng6 17.Bg2",
        "i": "Unified Scotch branch: Potter 6...d6 11...Ne5 15...h6 (17.Bg2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9re8_11ne5_15qb6",
        "n": "Potter 6...d6 11...Ne5 15...Qb6 (17.f4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Re8 10.O-O-O Be6 11.g4 Ne5 12.h3 Bxb3 13.axb3 c6 14.Kb1 Bxe3 15.Qxe3 Qb6 16.Qxb6 axb6 17.f4",
        "i": "Unified Scotch branch: Potter 6...d6 11...Ne5 15...Qb6 (17.f4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9qe7",
        "n": "Potter 6...d6 8...O-O 9...Qe7 (11.g4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Qe7 10.O-O-O Be6 11.g4",
        "i": "Transposes to 9...Be6 10.O-O-O Qe7.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        },
        "c": {
          "19": "Transposes to 9...Be6 10.O-O-O Qe7."
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9bxe3_10re8",
        "n": "Potter 6...d6 9...Bxe3 10...Re8 (11.O-O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Bxe3 10.Qxe3 Re8 11.O-O-O",
        "i": "Unified Scotch branch: Potter 6...d6 9...Bxe3 10...Re8 (11.O-O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9bxe3_10d5_12ne7",
        "n": "Potter 6...d6 10...d5 12...Ne7 (16.Nd4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Bxe3 10.Qxe3 d5 11.O-O-O Re8 12.g4 Ne7 13.h4 c6 14.h5 Nd7 15.h6 Ng6 16.Nd4",
        "i": "Unified Scotch branch: Potter 6...d6 10...d5 12...Ne7 (16.Nd4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9bxe3_10d5_12d4_18re5",
        "n": "Potter 6...d6 12...d4 18...Re5 (20.exd5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Bxe3 10.Qxe3 d5 11.O-O-O Re8 12.g4 d4 13.Nxd4 Nxd4 14.Rxd4 Qe7 15.g5 Nd7 16.Nd5 Qc5 17.Rd3 Qxe3+ 18.Rxe3 Re5 19.f4 Rxd5 20.exd5",
        "i": "Unified Scotch branch: Potter 6...d6 12...d4 18...Re5 (20.exd5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8oo_9bxe3_10d5_12d4_18rb8",
        "n": "Potter 6...d6 12...d4 18...Rb8 (20.Rd3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3 Bxe3 10.Qxe3 d5 11.O-O-O Re8 12.g4 d4 13.Nxd4 Nxd4 14.Rxd4 Qe7 15.g5 Nd7 16.Nd5 Qc5 17.Rd3 Qxe3+ 18.Rxe3 Rb8 19.Nxc7 Rd8 20.Rd3",
        "i": "Unified Scotch branch: Potter 6...d6 12...d4 18...Rb8 (20.Rd3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nf6_8bxe3",
        "n": "Potter 6...d6 7...Nf6 8...Bxe3 (10.f3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 Bxe3 9.Qxe3 O-O 10.f3",
        "i": "Transposes to 8...O-O 9.f3 Bxe3 10.Qxe3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        },
        "c": {
          "18": "Transposes to 8...O-O 9.f3 Bxe3 10.Qxe3."
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nge7",
        "n": "Potter 6...d6 7...Nge7 8...O-O (15.Be2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nge7 8.Be3 O-O 9.O-O-O f5 10.Bxb6 axb6 11.exf5 Bxf5 12.a3 Kh8 13.f4 Qd7 14.Qd2 Bg4 15.Be2",
        "i": "Unified Scotch branch: Potter 6...d6 7...Nge7 8...O-O (15.Be2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nge7_8f5",
        "n": "Potter 6...d6 7...Nge7 8...f5 (9.O-O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nge7 8.Be3 f5 9.O-O-O",
        "i": "Unified Scotch branch: Potter 6...d6 7...Nge7 8...f5 (9.O-O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nge7_8bxe3",
        "n": "Potter 6...d6 7...Nge7 8...Bxe3 (9.Qxe3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nge7 8.Be3 Bxe3 9.Qxe3",
        "i": "Unified Scotch branch: Potter 6...d6 7...Nge7 8...Bxe3 (9.Qxe3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6d6_7nge7_8be6",
        "n": "Potter 6...d6 7...Nge7 8...Be6 (13.g3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nge7 8.Be3 Be6 9.O-O-O O-O 10.f4 f5 11.e5 d5 12.Qf2 Qc8 13.g3",
        "i": "Unified Scotch branch: Potter 6...d6 7...Nge7 8...Be6 (13.g3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6nf6_7qe7",
        "n": "Potter 6...Nf6 7...Qe7 (8.Be3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Nf6 7.Qe2 Qe7 8.Be3",
        "i": "Unified Scotch branch: Potter 6...Nf6 7...Qe7 (8.Be3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6nge7_8d6",
        "n": "Potter 6...Nge7 8...d6 9...f5 (15.Be2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Nge7 7.Qe2 O-O 8.Be3 d6 9.O-O-O f5 10.Bxb6 axb6 11.exf5 Bxf5 12.a3 Kh8 13.f4 Qd7 14.Qd2 Bg4 15.Be2",
        "i": "Unified Scotch branch: Potter 6...Nge7 8...d6 9...f5 (15.Be2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_bc5_4bc5_5bb6_6nge7_8d6_9be6",
        "n": "Potter 6...Nge7 8...d6 9...Be6 (13.g3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Nge7 7.Qe2 O-O 8.Be3 d6 9.O-O-O Be6 10.f4 f5 11.e5 d5 12.Qf2 Qc8 13.g3",
        "i": "Unified Scotch branch: Potter 6...Nge7 8...d6 9...Be6 (13.g3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the flexible Potter setup (Nb3, Nc3, Qe2, Be3, f3, O-O-O) for a kingside storm.",
          "b": "Launch g2-g4 and h2-h4 once castled queenside, meeting ...Bxe3 with Qxe3.",
          "r": "O-O-O, Be3, and pushing g4-g5 open the h-file against Black's king.",
          "w": "Meet ...d5 breaks accurately along the d-file; watch ...a5-a4 kicking Nb3.",
          "a": [
            "g:g2-g4",
            "g:h2-h4",
            "r:h7"
          ]
        }
      },
      {
        "id": "sc_qf6_4qf6_5bc5_7a6_10bxc3",
        "n": "4...Qf6 7...a6 10...Bxc3+ 11...g6 (14.Bb2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Bc5 6.Qe2 Bb6 7.N1c3 a6 8.Nd5 Ba5+ 9.Nbc3 Qd8 10.Qg4 Bxc3+ 11.bxc3 g6 12.Qg3 d6 13.c4 f6 14.Bb2",
        "i": "Unified Scotch branch: 4...Qf6 7...a6 10...Bxc3+ 11...g6 (14.Bb2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Exploit Black's premature queen move with Nb5 threatening Nxc7+.",
          "b": "Secure the center with c3/Qe2 and develop Be3 before castling.",
          "r": "Nb5-d6 or Be3 and O-O-O put lasting pressure on c7 and d6.",
          "w": "Watch checks on b4 or tricks against d4 before taking c7.",
          "a": [
            "b:d4-b5",
            "b:e1-c1",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_qf6_4qf6_5bc5_7a6_10bxc3_11kf8",
        "n": "4...Qf6 7...a6 10...Bxc3+ 11...Kf8 (16.Qc3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Bc5 6.Qe2 Bb6 7.N1c3 a6 8.Nd5 Ba5+ 9.Nbc3 Qd8 10.Qg4 Bxc3+ 11.bxc3 Kf8 12.Qg3 d6 13.Bb2 Nf6 14.c4 h5 15.f4 h4 16.Qc3",
        "i": "Unified Scotch branch: 4...Qf6 7...a6 10...Bxc3+ 11...Kf8 (16.Qc3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Exploit Black's premature queen move with Nb5 threatening Nxc7+.",
          "b": "Secure the center with c3/Qe2 and develop Be3 before castling.",
          "r": "Nb5-d6 or Be3 and O-O-O put lasting pressure on c7 and d6.",
          "w": "Watch checks on b4 or tricks against d4 before taking c7.",
          "a": [
            "b:d4-b5",
            "b:e1-c1",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_qf6_4qf6_5bc5_7a6_10kf8",
        "n": "4...Qf6 7...a6 10...Kf8 (11.Bd2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Bc5 6.Qe2 Bb6 7.N1c3 a6 8.Nd5 Ba5+ 9.Nbc3 Qd8 10.Qg4 Kf8 11.Bd2",
        "i": "Unified Scotch branch: 4...Qf6 7...a6 10...Kf8 (11.Bd2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Exploit Black's premature queen move with Nb5 threatening Nxc7+.",
          "b": "Secure the center with c3/Qe2 and develop Be3 before castling.",
          "r": "Nb5-d6 or Be3 and O-O-O put lasting pressure on c7 and d6.",
          "w": "Watch checks on b4 or tricks against d4 before taking c7.",
          "a": [
            "b:d4-b5",
            "b:e1-c1",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_qf6_4qf6_5bd6",
        "n": "4...Qf6 (8.Be3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Bd6 6.Nxd6+ cxd6 7.Nc3 Nge7 8.Be3",
        "i": "Unified Scotch branch: 4...Qf6 (8.Be3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Exploit Black's premature queen move with Nb5 threatening Nxc7+.",
          "b": "Secure the center with c3/Qe2 and develop Be3 before castling.",
          "r": "Nb5-d6 or Be3 and O-O-O put lasting pressure on c7 and d6.",
          "w": "Watch checks on b4 or tricks against d4 before taking c7.",
          "a": [
            "b:d4-b5",
            "b:e1-c1",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_qf6_4qf6_5qd8",
        "n": "4...Qf6 (12.Qxe5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qf6 5.Nb5 Qd8 6.N1c3 a6 7.Nd4 Nxd4 8.Qxd4 d6 9.Bf4 Nf6 10.O-O-O Be7 11.e5 dxe5 12.Qxe5",
        "i": "Unified Scotch branch: 4...Qf6 (12.Qxe5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Exploit Black's premature queen move with Nb5 threatening Nxc7+.",
          "b": "Secure the center with c3/Qe2 and develop Be3 before castling.",
          "r": "Nb5-d6 or Be3 and O-O-O put lasting pressure on c7 and d6.",
          "w": "Watch checks on b4 or tricks against d4 before taking c7.",
          "a": [
            "b:d4-b5",
            "b:e1-c1",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_d6_4d6",
        "n": "Scotch 4...d6 (6.Bb5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 d6 5.Nc3 Nf6 6.Bb5",
        "i": "Transposes to 4...Nf6 5.Nc3 d6 6.Bb5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        },
        "c": {
          "10": "Transposes to 4...Nf6 5.Nc3 d6 6.Bb5."
        }
      },
      {
        "id": "sc_qh4_4qh4_8kd8_9a6",
        "n": "Steinitz 4...Qh4 8...Kd8 9...a6 (18.Qb6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qh4 5.Nc3 Bb4 6.Be2 Qxe4 7.Nb5 Bxc3+ 8.bxc3 Kd8 9.O-O a6 10.Nd4 Nxd4 11.cxd4 Nf6 12.Re1 Re8 13.Bg5 d5 14.Qd2 Qg6 15.Bf3 Be6 16.c4 c6 17.Qa5+ Kd7 18.Qb6",
        "i": "Unified Scotch branch: Steinitz 4...Qh4 8...Kd8 9...a6 (18.Qb6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "Meet the Steinitz 4...Qh4 actively with Nc3, Be2, Nb5!, catching Black's king in the center.",
          "b": "Castle kingside, open the e-file with Re1, and strike with c4.",
          "r": "Nb5, Be3, Re1, and Bf3 keep Black's king exposed on d8.",
          "w": "Watch ...Bxc3+ and ...Qxe4 counterplay; keep calculating forcing checks.",
          "a": [
            "b:d4-b5",
            "b:f1-e1",
            "r:d8"
          ]
        }
      },
      {
        "id": "sc_qh4_4qh4_8qe5",
        "n": "Steinitz 4...Qh4 8...Qe5 (16.Re1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Qh4 5.Nc3 Bb4 6.Be2 Qxe4 7.Nb5 Bxc3+ 8.bxc3 Qe5 9.g3 a6 10.Bf4 Qe4 11.Nxc7+ Kd8 12.O-O Ra7 13.Nd5 Nge7 14.Bf3 Qe6 15.Bc7+ Ke8 16.Re1",
        "i": "Unified Scotch branch: Steinitz 4...Qh4 8...Qe5 (16.Re1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "Meet the Steinitz 4...Qh4 actively with Nc3, Be2, Nb5!, catching Black's king in the center.",
          "b": "Castle kingside, open the e-file with Re1, and strike with c4.",
          "r": "Nb5, Be3, Re1, and Bf3 keep Black's king exposed on d8.",
          "w": "Watch ...Bxc3+ and ...Qxe4 counterplay; keep calculating forcing checks.",
          "a": [
            "b:d4-b5",
            "b:f1-e1",
            "r:d8"
          ]
        }
      },
      {
        "id": "sc_bb4_4bb4_5bc5_6bb6",
        "n": "4...Bb4+ 6...Bb6 (10.c4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bb4+ 5.c3 Bc5 6.Be3 Bb6 7.Nf5 Bxe3 8.Nxe3 Nf6 9.f3 O-O 10.c4",
        "i": "Unified Scotch branch: 4...Bb4+ 6...Bb6 (10.c4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Gain tempo with c3 and punish ...Bb4+ with active pieces and central control.",
          "b": "Use Nxc6, Be3, and f3/e5 to restrict Black's dark-squared bishop.",
          "r": "Nf5/Ne3 or a4-Nd2-c4 give crisp positional threats.",
          "w": "Check ...Nxe4 tactics and queen forks on g4 before pushing pawns.",
          "a": [
            "g:c2-c3",
            "b:c1-e3",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_bb4_4bb4_5bc5_6nf6_7bxc6",
        "n": "4...Bb4+ 6...Nf6 7...bxc6 (14.O-O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bb4+ 5.c3 Bc5 6.Be3 Nf6 7.Nxc6 bxc6 8.Bxc5 Nxe4 9.Qe2 d5 10.Nd2 Be6 11.Nxe4 dxe4 12.Qxe4 Qd5 13.Qxd5 Bxd5 14.O-O-O",
        "i": "Unified Scotch branch: 4...Bb4+ 6...Nf6 7...bxc6 (14.O-O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Gain tempo with c3 and punish ...Bb4+ with active pieces and central control.",
          "b": "Use Nxc6, Be3, and f3/e5 to restrict Black's dark-squared bishop.",
          "r": "Nf5/Ne3 or a4-Nd2-c4 give crisp positional threats.",
          "w": "Check ...Nxe4 tactics and queen forks on g4 before pushing pawns.",
          "a": [
            "g:c2-c3",
            "b:c1-e3",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_bb4_4bb4_5bc5_6nf6_7bxe3",
        "n": "4...Bb4+ 6...Nf6 7...Bxe3 (10.Qd4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bb4+ 5.c3 Bc5 6.Be3 Nf6 7.Nxc6 Bxe3 8.fxe3 bxc6 9.e5 Nd5 10.Qd4",
        "i": "Unified Scotch branch: 4...Bb4+ 6...Nf6 7...Bxe3 (10.Qd4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Gain tempo with c3 and punish ...Bb4+ with active pieces and central control.",
          "b": "Use Nxc6, Be3, and f3/e5 to restrict Black's dark-squared bishop.",
          "r": "Nf5/Ne3 or a4-Nd2-c4 give crisp positional threats.",
          "w": "Check ...Nxe4 tactics and queen forks on g4 before pushing pawns.",
          "a": [
            "g:c2-c3",
            "b:c1-e3",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_bb4_4bb4_5ba5_13nxb6",
        "n": "4...Bb4+ 13...Nxb6 (14.Bxf8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bb4+ 5.c3 Ba5 6.Nxc6 bxc6 7.a4 a6 8.Nd2 Nf6 9.e5 Nd5 10.Nc4 Bb6 11.Qg4 O-O 12.Bh6 g6 13.Nxb6 Nxb6 14.Bxf8",
        "i": "Unified Scotch branch: 4...Bb4+ 13...Nxb6 (14.Bxf8).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Gain tempo with c3 and punish ...Bb4+ with active pieces and central control.",
          "b": "Use Nxc6, Be3, and f3/e5 to restrict Black's dark-squared bishop.",
          "r": "Nf5/Ne3 or a4-Nd2-c4 give crisp positional threats.",
          "w": "Check ...Nxe4 tactics and queen forks on g4 before pushing pawns.",
          "a": [
            "g:c2-c3",
            "b:c1-e3",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_bb4_4bb4_5ba5_13re8",
        "n": "4...Bb4+ 13...Re8 (16.Be2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bb4+ 5.c3 Ba5 6.Nxc6 bxc6 7.a4 a6 8.Nd2 Nf6 9.e5 Nd5 10.Nc4 Bb6 11.Qg4 O-O 12.Bh6 g6 13.Nxb6 Re8 14.Nxa8 d6 15.Qg3 Rxe5+ 16.Be2",
        "i": "Unified Scotch branch: 4...Bb4+ 13...Re8 (16.Be2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Gain tempo with c3 and punish ...Bb4+ with active pieces and central control.",
          "b": "Use Nxc6, Be3, and f3/e5 to restrict Black's dark-squared bishop.",
          "r": "Nf5/Ne3 or a4-Nd2-c4 give crisp positional threats.",
          "w": "Check ...Nxe4 tactics and queen forks on g4 before pushing pawns.",
          "a": [
            "g:c2-c3",
            "b:c1-e3",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nb4_4nb4_5d6",
        "n": "4...Nb4 (8.O-O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nb4 5.Nc3 d6 6.Bf4 Nf6 7.Qe2 Be7 8.O-O-O",
        "i": "Unified Scotch branch: 4...Nb4 (8.O-O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use active piece play and central space against Black's inaccurate 4th move.",
          "b": "Open lines with e5 or Bf4/Be3 while Black's king remains uncastled.",
          "r": "Nc3, Bf4/Be3, Qe2/Qd2, and O-O-O exploit development lead.",
          "w": "Don't trade down carelessly when you have an initiative.",
          "a": [
            "b:b1-c3",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nb4_4nb4_5bc5",
        "n": "4...Nb4 (8.Nd5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nb4 5.Nc3 Bc5 6.Nf5 Qf6 7.a3 Nc6 8.Nd5",
        "i": "Unified Scotch branch: 4...Nb4 (8.Nd5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use active piece play and central space against Black's inaccurate 4th move.",
          "b": "Open lines with e5 or Bf4/Be3 while Black's king remains uncastled.",
          "r": "Nc3, Bf4/Be3, Qe2/Qd2, and O-O-O exploit development lead.",
          "w": "Don't trade down carelessly when you have an initiative.",
          "a": [
            "b:b1-c3",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_d5_4d5_6be7",
        "n": "4...d5 6...Be7 (12.Bxg7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 d5 5.exd5 Qxd5 6.Qe2+ Be7 7.Nb5 Qd8 8.Bf4 Nd4 9.Nxd4 Qxd4 10.Be5 Qb4+ 11.c3 Qb6 12.Bxg7",
        "i": "Unified Scotch branch: 4...d5 6...Be7 (12.Bxg7).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use active piece play and central space against Black's inaccurate 4th move.",
          "b": "Open lines with e5 or Bf4/Be3 while Black's king remains uncastled.",
          "r": "Nc3, Bf4/Be3, Qe2/Qd2, and O-O-O exploit development lead.",
          "w": "Don't trade down carelessly when you have an initiative.",
          "a": [
            "b:b1-c3",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_d5_4d5_6be6_8bb4",
        "n": "4...d5 6...Be6 8...Bb4 (16.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 d5 5.exd5 Qxd5 6.Qe2+ Be6 7.Nxe6 fxe6 8.Nc3 Bb4 9.Bd2 Bxc3 10.Bxc3 Nf6 11.Rd1 Qxa2 12.Qb5 O-O 13.Bc4 Qa6 14.Bxe6+ Kh8 15.Qxa6 bxa6 16.O-O",
        "i": "Unified Scotch branch: 4...d5 6...Be6 8...Bb4 (16.O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use active piece play and central space against Black's inaccurate 4th move.",
          "b": "Open lines with e5 or Bf4/Be3 while Black's king remains uncastled.",
          "r": "Nc3, Bf4/Be3, Qe2/Qd2, and O-O-O exploit development lead.",
          "w": "Don't trade down carelessly when you have an initiative.",
          "a": [
            "b:b1-c3",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_d5_4d5_6be6_8qf5",
        "n": "4...d5 6...Be6 8...Qf5 (11.Bg2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 d5 5.exd5 Qxd5 6.Qe2+ Be6 7.Nxe6 fxe6 8.Nc3 Qf5 9.Be3 O-O-O 10.g4 Qg6 11.Bg2",
        "i": "Unified Scotch branch: 4...d5 6...Be6 8...Qf5 (11.Bg2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use active piece play and central space against Black's inaccurate 4th move.",
          "b": "Open lines with e5 or Bf4/Be3 while Black's king remains uncastled.",
          "r": "Nc3, Bf4/Be3, Qe2/Qd2, and O-O-O exploit development lead.",
          "w": "Don't trade down carelessly when you have an initiative.",
          "a": [
            "b:b1-c3",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qd7",
        "n": "4K 5...d6 7...Bxc6 12...Nxf2 14...Bf6 (17.Rg3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O Ng4 12.Qd3 Nxf2 13.Qe2 Be7 14.Nf5 Bf6 15.Rdg1 Qh3 16.Qxf2 O-O-O 17.Rg3",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 12...Nxf2 14...Bf6 (17.Rg3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qd7_9qg4_11ng4_12nxf2_14qg5",
        "n": "4K 5...d6 7...Bxc6 12...Nxf2 14...Qg5 (15.Nxe7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O Ng4 12.Qd3 Nxf2 13.Qe2 Be7 14.Nf5 Qg5 15.Nxe7",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 12...Nxf2 14...Qg5 (15.Nxe7).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qd7_9qg4_11qxh1",
        "n": "4K 5...d6 7...Bxc6 9...Qg4 11...Qxh1 (15.exd5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O Qxh1 12.Rxh1 Ng4 13.Qg3 h5 14.Nd5 Bxd5 15.exd5",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 9...Qg4 11...Qxh1 (15.exd5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qd7_9qg4_11bxe4_12qxe4",
        "n": "4K 5...d6 7...Bxc6 11...Bxe4 12...Qxe4 (17.Rxe4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O Bxe4 12.Nxe4 Qxe4 13.Qxe4+ Nxe4 14.Rde1 d5 15.f3 O-O-O 16.fxe4 dxe4 17.Rxe4",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 11...Bxe4 12...Qxe4 (17.Rxe4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qd7_9qg4_11bxe4_12qg4",
        "n": "4K 5...d6 7...Bxc6 11...Bxe4 12...Qg4 (14.Qe8#)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O Bxe4 12.Nxe4 Qg4 13.Nxf6+ Kd8 14.Qe8#",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 11...Bxe4 12...Qg4 (14.Qe8#).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qd7_9qg4_11nxe4",
        "n": "4K 5...d6 7...Bxc6 9...Qg4 11...Nxe4 (15.f3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O Nxe4 12.Nxe4 Qxe4 13.Qxe4+ Bxe4 14.Rde1 d5 15.f3",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 9...Qg4 11...Nxe4 (15.f3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qd7_9be7",
        "n": "4K 5...d6 7...Bxc6 8...Qd7 9...Be7 (12.h3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qd7 9.Bd2 Be7 10.O-O-O O-O-O 11.Rhe1 Rde8 12.h3",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 8...Qd7 9...Be7 (12.h3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8be7",
        "n": "4K 5...d6 7...Bxc6 8...Be7 10...Nd5 (17.Rhd1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Be7 9.Nxc6 bxc6 10.e5 Nd5 11.Nxd5 cxd5 12.Qxd5 O-O 13.Be3 dxe5 14.O-O-O Qxd5 15.Rxd5 Bd6 16.Bc5 Rfd8 17.Rhd1",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 8...Be7 10...Nd5 (17.Rhd1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8be7_10dxe5_11nd7",
        "n": "4K 5...d6 7...Bxc6 10...dxe5 11...Nd7 (15.Nxc7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Be7 9.Nxc6 bxc6 10.e5 dxe5 11.Qxc6+ Nd7 12.Be3 O-O 13.O-O-O Bd6 14.Nb5 Nb6 15.Nxc7",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 10...dxe5 11...Nd7 (15.Nxc7).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8be7_10dxe5_11kf8",
        "n": "4K 5...d6 7...Bxc6 10...dxe5 11...Kf8 (14.Bc5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Be7 9.Nxc6 bxc6 10.e5 dxe5 11.Qxc6+ Kf8 12.Be3 Rb8 13.Rd1 Bd6 14.Bc5",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 10...dxe5 11...Kf8 (14.Bc5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_8qe7",
        "n": "4K 5...d6 7...Bxc6 8...Qe7 (9.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 Bxc6 8.Qf3 Qe7 9.O-O",
        "i": "Unified Scotch branch: 4K 5...d6 7...Bxc6 8...Qe7 (9.O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_9dxe5",
        "n": "4K 5...d6 7...bxc6 11...Nd7 14...Nf6 (19.Rxa6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 bxc6 8.Qf3 Be7 9.e5 dxe5 10.Nxc6 Bxc6 11.Qxc6+ Nd7 12.Be3 O-O 13.O-O-O Bd6 14.Nb5 Nf6 15.Nxc7 Qxc7 16.Rxd6 Qa5 17.Rhd1 Qxa2 18.Qa6 Qxa6 19.Rxa6",
        "i": "Unified Scotch branch: 4K 5...d6 7...bxc6 11...Nd7 14...Nf6 (19.Rxa6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_9nd5",
        "n": "4K 5...d6 7...bxc6 9...Nd5 12...gxf6 (14.Qxa8+)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 bxc6 8.Qf3 Be7 9.e5 Nd5 10.Nxc6 Bxc6 11.Nxd5 dxe5 12.Nf6+ gxf6 13.Qxc6+ Qd7 14.Qxa8+",
        "i": "Unified Scotch branch: 4K 5...d6 7...bxc6 9...Nd5 12...gxf6 (14.Qxa8+).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d6_7bxc6_9nd5_12bxf6",
        "n": "4K 5...d6 7...bxc6 9...Nd5 12...Bxf6 (19.Qxc7+)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bb5 Bd7 7.Bxc6 bxc6 8.Qf3 Be7 9.e5 Nd5 10.Nxc6 Bxc6 11.Nxd5 dxe5 12.Nf6+ Bxf6 13.Qxc6+ Kf8 14.Be3 Rb8 15.Bxa7 Rxb2 16.Rd1 Qe8 17.Bc5+ Be7 18.Bxe7+ Kxe7 19.Qxc7+",
        "i": "Unified Scotch branch: 4K 5...d6 7...bxc6 9...Nd5 12...Bxf6 (19.Qxc7+).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Use Bb5 and Bxc6 to damage Black's structure, then pressure the center with Qf3 and e5.",
          "b": "Break with e5 opening the long diagonal and hitting c6.",
          "r": "Be3, O-O-O/Rd1, and Nb5-xc7 exploit Black's misplaced king.",
          "w": "In 7...Bxc6 8.Qf3 Qd7 9.Bd2 Qg4 10.Qe3 Qxg2 11.O-O-O, trust the massive e/d-file lead.",
          "a": [
            "g:e4-e5",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7d5",
        "n": "4K Bb4 6...bxc6 8...Rb8 10...Bg4 (15.Bxe4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.Bd2 Rb8 9.O-O O-O 10.Re1 Bg4 11.Qc1 Re8 12.a3 Bxc3 13.Bxc3 dxe4 14.Bxf6 Qxf6 15.Bxe4",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 8...Rb8 10...Bg4 (15.Bxe4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7d5_8oo_10dxe4",
        "n": "4K Bb4 6...bxc6 8...O-O 10...dxe4 (21.Bxf7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.Bd2 O-O 9.O-O Bxc3 10.Bxc3 dxe4 11.Bc4 Qxd1 12.Raxd1 Bf5 13.Bxf6 gxf6 14.Rd4 Rad8 15.Rfd1 Rxd4 16.Rxd4 Re8 17.Kf1 Kf8 18.Ke2 Ke7 19.Ke3 Rd8 20.Rxd8 Kxd8 21.Bxf7",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 8...O-O 10...dxe4 (21.Bxf7).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7d5_8oo_10nxe4",
        "n": "4K Bb4 6...bxc6 8...O-O 10...Nxe4 (14.Bd4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d5 8.Bd2 O-O 9.O-O Bxc3 10.Bxc3 Nxe4 11.Bxe4 dxe4 12.Qe2 Bf5 13.Qe3 Qe7 14.Bd4",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 8...O-O 10...Nxe4 (14.Bd4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7d6",
        "n": "4K Bb4 6...bxc6 7...d6 10...g5 (15.Rxf2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d6 8.O-O O-O 9.Bg5 h6 10.Bh4 g5 11.Bg3 Bg4 12.f3 Bh5 13.Ne2 Bc5+ 14.Bf2 Bxf2+ 15.Rxf2",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 7...d6 10...g5 (15.Rxf2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7d6_10re8_16g5",
        "n": "4K Bb4 6...bxc6 10...Re8 16...g5 (17.Rxf6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d6 8.O-O O-O 9.Bg5 h6 10.Bh4 Re8 11.f4 Bc5+ 12.Kh1 Bd4 13.Ne2 Bxb2 14.Rb1 Ba3 15.e5 dxe5 16.fxe5 g5 17.Rxf6",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 10...Re8 16...g5 (17.Rxf6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7d6_10re8_16ng4",
        "n": "4K Bb4 6...bxc6 10...Re8 16...Ng4 (17.Bxd8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d6 8.O-O O-O 9.Bg5 h6 10.Bh4 Re8 11.f4 Bc5+ 12.Kh1 Bd4 13.Ne2 Bxb2 14.Rb1 Ba3 15.e5 dxe5 16.fxe5 Ng4 17.Bxd8",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 10...Re8 16...Ng4 (17.Bxd8).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7d6_10re8_16bg4",
        "n": "4K Bb4 6...bxc6 10...Re8 16...Bg4 (17.exf6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 d6 8.O-O O-O 9.Bg5 h6 10.Bh4 Re8 11.f4 Bc5+ 12.Kh1 Bd4 13.Ne2 Bxb2 14.Rb1 Ba3 15.e5 dxe5 16.fxe5 Bg4 17.exf6",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 10...Re8 16...Bg4 (17.exf6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7oo",
        "n": "4K Bb4 6...bxc6 7...O-O 8...d5 (15.Rfe1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 O-O 8.O-O d5 9.exd5 cxd5 10.h3 c6 11.Bf4 Bd6 12.Qd2 Rb8 13.b3 Rb4 14.Bxd6 Qxd6 15.Rfe1",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 7...O-O 8...d5 (15.Rfe1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7oo_8re8_10g5",
        "n": "4K Bb4 6...bxc6 8...Re8 10...g5 (19.Be5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 O-O 8.O-O Re8 9.Bg5 h6 10.Bh4 g5 11.Bg3 Bxc3 12.bxc3 Nxe4 13.Qh5 Kg7 14.Bxe4 Rxe4 15.f4 f6 16.fxg5 hxg5 17.Rae1 d5 18.Rxe4 dxe4 19.Be5",
        "i": "Threatens Rf7+ and Qh7#.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        },
        "c": {
          "36": "Threatens Rf7+ and Qh7#."
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7oo_8re8_10d5_11cxd5",
        "n": "4K Bb4 6...bxc6 10...d5 11...cxd5 (18.Bf1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 O-O 8.O-O Re8 9.Bg5 h6 10.Bh4 d5 11.exd5 cxd5 12.Bxf6 Qxf6 13.Nxd5 Qd6 14.Nxb4 Qxb4 15.Re1 Bb7 16.b3 Rxe1+ 17.Qxe1 Qg4 18.Bf1",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 10...d5 11...cxd5 (18.Bf1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bb4_6bxc6_7oo_8re8_10d5_11g5",
        "n": "4K Bb4 6...bxc6 10...d5 11...g5 (14.Qd2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Nxc6 bxc6 7.Bd3 O-O 8.O-O Re8 9.Bg5 h6 10.Bh4 d5 11.exd5 g5 12.Bg3 cxd5 13.a3 Bd6 14.Qd2",
        "i": "Unified Scotch branch: 4K Bb4 6...bxc6 10...d5 11...g5 (14.Qd2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "In the Scotch Four Knights 5.Nc3 Bb4, Nxc6 opens lines while White develops cleanly with Bd3/Bd2.",
          "b": "Strike with exd5 or e5 when Black lags, keeping f2-f4 ideas vs ...dxc6.",
          "r": "Bd2, O-O, Re1, and Nb5/Bxf6 exploit Black's doubled c-pawns.",
          "w": "Meet ...Rxb2 with exd5 and Nb5! attacking d6 and c7.",
          "a": [
            "b:d3-e4",
            "b:c3-b5",
            "r:c7"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6d6_7be7",
        "n": "4K Nxd4 6...d6 9...Be6 10...c5 (15.Rd1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 d6 7.Bf4 Be7 8.O-O-O O-O 9.f3 Be6 10.Kb1 c5 11.Qf2 Qa5 12.Bxd6 Bxd6 13.Rxd6 Rfc8 14.e5 Ne8 15.Rd1",
        "i": "Unified Scotch branch: 4K Nxd4 6...d6 9...Be6 10...c5 (15.Rd1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6d6_7be7_9be6_10a6",
        "n": "4K Nxd4 6...d6 9...Be6 10...a6 (11.g4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 d6 7.Bf4 Be7 8.O-O-O O-O 9.f3 Be6 10.Kb1 a6 11.g4",
        "i": "Unified Scotch branch: 4K Nxd4 6...d6 9...Be6 10...a6 (11.g4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6d6_7be7_9c5",
        "n": "4K Nxd4 6...d6 7...Be7 9...c5 (15.Qxc5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 d6 7.Bf4 Be7 8.O-O-O O-O 9.f3 c5 10.Qe3 a6 11.e5 Nh5 12.exd6 Bf6 13.Be5 Re8 14.Bxf6 Nxf6 15.Qxc5",
        "i": "Unified Scotch branch: 4K Nxd4 6...d6 7...Be7 9...c5 (15.Qxc5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6d6_7be7_9a6",
        "n": "4K Nxd4 6...d6 7...Be7 9...a6 (18.Bxd6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 d6 7.Bf4 Be7 8.O-O-O O-O 9.f3 a6 10.g4 b5 11.Kb1 c5 12.Qf2 b4 13.Ne2 a5 14.Ng3 Be6 15.g5 Nd7 16.Nf5 Bxf5 17.exf5 Bxg5 18.Bxd6",
        "i": "Unified Scotch branch: 4K Nxd4 6...d6 7...Be7 9...a6 (18.Bxd6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6d6_7be6",
        "n": "4K Nxd4 6...d6 7...Be6 (21.Qxf4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 d6 7.Bf4 Be6 8.O-O-O Be7 9.e5 dxe5 10.Qxe5 Bd6 11.Bb5+ Nd7 12.Qxg7 Bxf4+ 13.Kb1 Rf8 14.Bxd7+ Bxd7 15.Nd5 c6 16.Nf6+ Ke7 17.Nxd7 Qxd7 18.Rhe1+ Qe6 19.Rxe6+ Kxe6 20.Qg4+ f5 21.Qxf4",
        "i": "Unified Scotch branch: 4K Nxd4 6...d6 7...Be6 (21.Qxf4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6c5_11qxd6",
        "n": "4K Nxd4 6...c5 11...Qxd6 (15.Rd1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 c5 7.Qd3 d6 8.Bf4 Be7 9.O-O-O O-O 10.Bxd6 Bxd6 11.Qxd6 Qxd6 12.Rxd6 Be6 13.Be2 a6 14.Rb6 Rab8 15.Rd1",
        "i": "Unified Scotch branch: 4K Nxd4 6...c5 11...Qxd6 (15.Rd1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6c5_11qa5",
        "n": "4K Nxd4 6...c5 11...Qa5 (15.Qxd5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 c5 7.Qd3 d6 8.Bf4 Be7 9.O-O-O O-O 10.Bxd6 Bxd6 11.Qxd6 Qa5 12.Bc4 Bg4 13.f3 Bh5 14.Nd5 Nxd5 15.Qxd5",
        "i": "Unified Scotch branch: 4K Nxd4 6...c5 11...Qa5 (15.Qxd5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6b6_8nh5",
        "n": "4K Nxd4 6...b6 8...Nh5 (11.Bh6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 b6 7.e5 Bc5 8.Qf4 Nh5 9.Qf3 g6 10.Qxa8 O-O 11.Bh6",
        "i": "Unified Scotch branch: 4K Nxd4 6...b6 8...Nh5 (11.Bh6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6b6_8qe7",
        "n": "4K Nxd4 6...b6 8...Qe7 (9.Be2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 b6 7.e5 Bc5 8.Qf4 Qe7 9.Be2",
        "i": "Unified Scotch branch: 4K Nxd4 6...b6 8...Qe7 (9.Be2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6b6_8ng8",
        "n": "4K Nxd4 6...b6 8...Ng8 13...Rb8 (14.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 b6 7.e5 Bc5 8.Qf4 Ng8 9.Bc4 Qe7 10.Nd5 Qd8 11.Nxb6 Qe7 12.Nd5 g5 13.Qg3 Rb8 14.O-O",
        "i": "Unified Scotch branch: 4K Nxd4 6...b6 8...Ng8 13...Rb8 (14.O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6b6_8ng8_13qe6",
        "n": "4K Nxd4 6...b6 8...Ng8 13...Qe6 (14.Nxc7+)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 b6 7.e5 Bc5 8.Qf4 Ng8 9.Bc4 Qe7 10.Nd5 Qd8 11.Nxb6 Qe7 12.Nd5 g5 13.Qg3 Qe6 14.Nxc7+",
        "i": "Unified Scotch branch: 4K Nxd4 6...b6 8...Ng8 13...Qe6 (14.Nxc7+).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6b6_8ng8_13qf8",
        "n": "4K Nxd4 6...b6 8...Ng8 13...Qf8 (15.Nxa8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 b6 7.e5 Bc5 8.Qf4 Ng8 9.Bc4 Qe7 10.Nd5 Qd8 11.Nxb6 Qe7 12.Nd5 g5 13.Qg3 Qf8 14.Nxc7+ Kd8 15.Nxa8",
        "i": "Unified Scotch branch: 4K Nxd4 6...b6 8...Ng8 13...Qf8 (15.Nxa8).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxd4_6be7",
        "n": "4K Nxd4 6...Be7 (14.Ne4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxd4 6.Qxd4 Be7 7.e5 Ng8 8.Bf4 d6 9.exd6 Bxd6 10.Bxd6 Qxd6 11.Qxg7 Qf6 12.Qg3 Be6 13.O-O-O Ne7 14.Ne4",
        "i": "Unified Scotch branch: 4K Nxd4 6...Be7 (14.Ne4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d5_6bd7",
        "n": "4K 5...d5 6...Bd7 (16.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d5 6.Bb5 Bd7 7.exd5 Nxd4 8.Qxd4 Bxb5 9.Nxb5 a6 10.Qe5+ Be7 11.Nxc7+ Kf8 12.Nxa8 Qxa8 13.d6 Bd8 14.d7 Nxd7 15.Qd6+ Ke8 16.O-O",
        "i": "Unified Scotch branch: 4K 5...d5 6...Bd7 (16.O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5d5_6dxe4",
        "n": "4K 5...d5 6...dxe4 (11.Ke2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 d5 6.Bb5 dxe4 7.Nxc6 Qxd1+ 8.Kxd1 Bd7 9.Ne5 Bxb5 10.Nxb5 O-O-O+ 11.Ke2",
        "i": "Unified Scotch branch: 4K 5...d5 6...dxe4 (11.Ke2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bc5_15qxd6",
        "n": "4K 5...Bc5 15...Qxd6 (20.Be4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bc5 6.Be3 Nxd4 7.Bxd4 Qe7 8.Be2 O-O 9.e5 Bxd4 10.Qxd4 Ne8 11.Nd5 Qd8 12.O-O-O d6 13.exd6 Nxd6 14.Nxc7 Qxc7 15.Qxd6 Qxd6 16.Rxd6 Bf5 17.Rhd1 Rac8 18.Bd3 Be6 19.b3 Rc5 20.Be4",
        "i": "Unified Scotch branch: 4K 5...Bc5 15...Qxd6 (20.Be4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5bc5_15qa5",
        "n": "4K 5...Bc5 15...Qa5 (16.Kb1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bc5 6.Be3 Nxd4 7.Bxd4 Qe7 8.Be2 O-O 9.e5 Bxd4 10.Qxd4 Ne8 11.Nd5 Qd8 12.O-O-O d6 13.exd6 Nxd6 14.Nxc7 Qxc7 15.Qxd6 Qa5 16.Kb1",
        "i": "Unified Scotch branch: 4K 5...Bc5 15...Qa5 (16.Kb1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxe4_12qb4",
        "n": "4K 5...Nxe4 12...Qb4 (15.Be3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxe4 6.Nxe4 Qe7 7.f3 d5 8.Bb5 Bd7 9.Bxc6 bxc6 10.O-O dxe4 11.Re1 O-O-O 12.Rxe4 Qb4 13.Nb3 Qb5 14.Qe1 c5 15.Be3",
        "i": "Unified Scotch branch: 4K 5...Nxe4 12...Qb4 (15.Be3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxe4_12qf6_18qd5",
        "n": "4K 5...Nxe4 12...Qf6 18...Qd5 (20.Qxb7#)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxe4 6.Nxe4 Qe7 7.f3 d5 8.Bb5 Bd7 9.Bxc6 bxc6 10.O-O dxe4 11.Re1 O-O-O 12.Rxe4 Qf6 13.Qe2 c5 14.Nb3 Qb6 15.Be3 Bd6 16.c3 f5 17.Rb4 Qc6 18.Na5 Qd5 19.Qa6+ Qb7 20.Qxb7#",
        "i": "Unified Scotch branch: 4K 5...Nxe4 12...Qf6 18...Qd5 (20.Qxb7#).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_nf6_4nf6_5nxe4_12qf6_18cxb4",
        "n": "4K 5...Nxe4 12...Qf6 18...cxb4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Nxe4 6.Nxe4 Qe7 7.f3 d5 8.Bb5 Bd7 9.Bxc6 bxc6 10.O-O dxe4 11.Re1 O-O-O 12.Rxe4 Qf6 13.Qe2 c5 14.Nb3 Qb6 15.Be3 Bd6 16.c3 f5 17.Rb4 Qc6 18.Na5 cxb4 19.Nxc6 Bxc6 20.cxb4",
        "i": "Unified Scotch branch: 4K 5...Nxe4 12...Qf6 18...cxb4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Handle Black's 5th-move alternatives in the Four Knights with central pressure and fast castling.",
          "b": "Keep e5 breaks ready and use the open d/e files after trades.",
          "r": "Be3/Bf4, Qd2/Qf3, and O-O-O or O-O yield clean advantages.",
          "w": "Double-check early ...Nxe4 and ...Qxd4 tactics.",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:c6"
          ]
        }
      },
      {
        "id": "sc_3d6_4nb4_6c6_11rxb2",
        "n": "3...d6 4...Nb4 6...c6 11...Rxb2 (12.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb4 5.h3 Nf6 6.Be3 c6 7.c3 Na6 8.Bxa6 bxa6 9.dxc6 Qc7 10.Qa4 Rb8 11.Nbd2 Rxb2 12.O-O",
        "i": "Unified Scotch branch: 3...d6 4...Nb4 6...c6 11...Rxb2 (12.O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Punish Black's premature ...Nb4 knight hop with tempo moves and pressure along the queenside.",
          "b": "Strike with c2-c3 kicking the knight, then c4 or dxe5/dxc6 to open lines.",
          "r": "Bc1-e3, Qd1-a4+, and Nbd2 keep pressure on the backward d6 pawn and b-file.",
          "w": "Meet ...Nxe4 with c3 and Qa4+; watch queenside counterplay on b2.",
          "a": [
            "g:c2-c3",
            "b:d1-a4",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_3d6_4nb4_6nxe4_7na6",
        "n": "3...d6 4...Nb4 6...Nxe4 7...Na6 (9.Qxe4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb4 5.h3 Nf6 6.Be3 Nxe4 7.c3 Na6 8.Qa4+ Bd7 9.Qxe4",
        "i": "Unified Scotch branch: 3...d6 4...Nb4 6...Nxe4 7...Na6 (9.Qxe4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Punish Black's premature ...Nb4 knight hop with tempo moves and pressure along the queenside.",
          "b": "Strike with c2-c3 kicking the knight, then c4 or dxe5/dxc6 to open lines.",
          "r": "Bc1-e3, Qd1-a4+, and Nbd2 keep pressure on the backward d6 pawn and b-file.",
          "w": "Meet ...Nxe4 with c3 and Qa4+; watch queenside counterplay on b2.",
          "a": [
            "g:c2-c3",
            "b:d1-a4",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_3d6_4nb4_6nxe4_7nxc3",
        "n": "3...d6 4...Nb4 6...Nxe4 7...Nxc3",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb4 5.h3 Nf6 6.Be3 Nxe4 7.c3 Nxc3 8.Nxc3",
        "i": "Unified Scotch branch: 3...d6 4...Nb4 6...Nxe4 7...Nxc3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Punish Black's premature ...Nb4 knight hop with tempo moves and pressure along the queenside.",
          "b": "Strike with c2-c3 kicking the knight, then c4 or dxe5/dxc6 to open lines.",
          "r": "Bc1-e3, Qd1-a4+, and Nbd2 keep pressure on the backward d6 pawn and b-file.",
          "w": "Meet ...Nxe4 with c3 and Qa4+; watch queenside counterplay on b2.",
          "a": [
            "g:c2-c3",
            "b:d1-a4",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_3d6_4nb4_6nxe4_7nxd5",
        "n": "3...d6 4...Nb4 6...Nxe4 7...Nxd5 (10.c4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb4 5.h3 Nf6 6.Be3 Nxe4 7.c3 Nxd5 8.Qxd5 Nf6 9.Qd2 Be6 10.c4",
        "i": "Unified Scotch branch: 3...d6 4...Nb4 6...Nxe4 7...Nxd5 (10.c4).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Punish Black's premature ...Nb4 knight hop with tempo moves and pressure along the queenside.",
          "b": "Strike with c2-c3 kicking the knight, then c4 or dxe5/dxc6 to open lines.",
          "r": "Bc1-e3, Qd1-a4+, and Nbd2 keep pressure on the backward d6 pawn and b-file.",
          "w": "Meet ...Nxe4 with c3 and Qa4+; watch queenside counterplay on b2.",
          "a": [
            "g:c2-c3",
            "b:d1-a4",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_3d6_4nb8_7c6_8b5_9bxc4",
        "n": "3...d6 4...Nb8 8...b5 9...bxc4 (11.dxc6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb8 5.Be3 Be7 6.Bd3 Nf6 7.h3 c6 8.c4 b5 9.O-O bxc4 10.Bxc4 Nxe4 11.dxc6",
        "i": "Develop actively to e3 first to control d4/b6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Use the c4+d5 bind and lead in development against the retreating knight.",
          "b": "Expand with c4 and push dxc6 when Black plays ...b5 or ...c6.",
          "r": "Be3, Bd3, Nc3, and O-O dominate the center while Black lags on the queenside.",
          "w": "Keep dxc6 timed so Black cannot smoothly recapture and equalize on d5.",
          "a": [
            "g:c2-c4",
            "b:c1-e3",
            "r:d6"
          ]
        },
        "c": {
          "8": "Develop actively to e3 first to control d4/b6."
        }
      },
      {
        "id": "sc_3d6_4nb8_7c6_8cxd5",
        "n": "3...d6 4...Nb8 7...c6 8...cxd5 (11.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb8 5.Be3 Be7 6.Bd3 Nf6 7.h3 c6 8.c4 cxd5 9.cxd5 O-O 10.Nc3 Nbd7 11.O-O",
        "i": "Develop actively to e3 first to control d4/b6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Use the c4+d5 bind and lead in development against the retreating knight.",
          "b": "Expand with c4 and push dxc6 when Black plays ...b5 or ...c6.",
          "r": "Be3, Bd3, Nc3, and O-O dominate the center while Black lags on the queenside.",
          "w": "Keep dxc6 timed so Black cannot smoothly recapture and equalize on d5.",
          "a": [
            "g:c2-c4",
            "b:c1-e3",
            "r:d6"
          ]
        },
        "c": {
          "8": "Develop actively to e3 first to control d4/b6."
        }
      },
      {
        "id": "sc_3d6_4nb8_7oo",
        "n": "3...d6 4...Nb8 7...O-O (8.c4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nb8 5.Be3 Be7 6.Bd3 Nf6 7.h3 O-O 8.c4",
        "i": "Develop actively to e3 first to control d4/b6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Use the c4+d5 bind and lead in development against the retreating knight.",
          "b": "Expand with c4 and push dxc6 when Black plays ...b5 or ...c6.",
          "r": "Be3, Bd3, Nc3, and O-O dominate the center while Black lags on the queenside.",
          "w": "Keep dxc6 timed so Black cannot smoothly recapture and equalize on d5.",
          "a": [
            "g:c2-c4",
            "b:c1-e3",
            "r:d6"
          ]
        },
        "c": {
          "8": "Develop actively to e3 first to control d4/b6."
        }
      },
      {
        "id": "sc_3d6_4nce7_5nf6_6g6_9ne8",
        "n": "3...d6 4...Nce7 6...g6 9...Ne8 (10.b4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Nf6 6.Nc3 g6 7.a4 Bg7 8.a5 O-O 9.Bd3 Ne8 10.b4",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5nf6_6g6_9a6",
        "n": "3...d6 4...Nce7 6...g6 9...a6 (12.Qxf3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Nf6 6.Nc3 g6 7.a4 Bg7 8.a5 O-O 9.Bd3 a6 10.O-O Bg4 11.h3 Bxf3 12.Qxf3",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5ng6_6nf6_8oo",
        "n": "3...d6 4...Nce7 6...Nf6 8...O-O (12.Qxe2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Ng6 6.h4 Nf6 7.Nc3 Be7 8.g3 O-O 9.h5 Nh8 10.Nh4 Bg4 11.Be2 Bxe2 12.Qxe2",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5ng6_6nf6_8bg4",
        "n": "3...d6 4...Nce7 6...Nf6 8...Bg4 (16.O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Ng6 6.h4 Nf6 7.Nc3 Be7 8.g3 Bg4 9.Be2 c6 10.a4 Qd7 11.Bg5 O-O 12.Bxf6 Bxf6 13.h5 Bxf3 14.Bxf3 Ne7 15.Bg4 Qc7 16.O-O",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5ng6_6nf6_8h5",
        "n": "3...d6 4...Nce7 6...Nf6 8...h5 (13.Bd3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Ng6 6.h4 Nf6 7.Nc3 Be7 8.g3 h5 9.Ng5 Bg4 10.f3 Bd7 11.a4 a6 12.Be3 c6 13.Bd3",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5ng6_6h5",
        "n": "3...d6 4...Nce7 5...Ng6 6...h5 (12.Nc3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Ng6 6.h4 h5 7.Be2 Nf6 8.Ng5 Be7 9.g3 Bg4 10.f3 Bd7 11.Be3 O-O 12.Nc3",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5f5_12b6",
        "n": "3...d6 4...Nce7 5...f5 12...b6 (13.Nxd4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 f5 6.exf5 Nxf5 7.h3 Nf6 8.Nc3 Be7 9.g4 Nd4 10.Nxd4 exd4 11.Ne2 O-O 12.Bg2 b6 13.Nxd4",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5f5_12c6_14c5",
        "n": "3...d6 4...Nce7 12...c6 14...c5 (15.Bxa8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 f5 6.exf5 Nxf5 7.h3 Nf6 8.Nc3 Be7 9.g4 Nd4 10.Nxd4 exd4 11.Ne2 O-O 12.Bg2 c6 13.dxc6 bxc6 14.O-O c5 15.Bxa8",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5f5_12c6_14d5",
        "n": "3...d6 4...Nce7 12...c6 14...d5 (16.cxd5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 f5 6.exf5 Nxf5 7.h3 Nf6 8.Nc3 Be7 9.g4 Nd4 10.Nxd4 exd4 11.Ne2 O-O 12.Bg2 c6 13.dxc6 bxc6 14.O-O d5 15.Nxd4 Qd6 16.cxd5",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5bg4_9c6_11bxe4",
        "n": "3...d6 4...Nce7 9...c6 11...Bxe4 (18.Bxc8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Bg4 6.Nc3 Nf6 7.h3 Bh5 8.g4 Bg6 9.Qa4+ c6 10.c5 Nxe4 11.Nxe4 Bxe4 12.Qxe4 cxd5 13.Qa4+ Nc6 14.Qb3 dxc5 15.Qxb7 Qc8 16.Ba6 Be7 17.Qxc8+ Rxc8 18.Bxc8",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5bg4_9c6_11nxd5",
        "n": "3...d6 4...Nce7 9...c6 11...Nxd5 (12.Bg2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Bg4 6.Nc3 Nf6 7.h3 Bh5 8.g4 Bg6 9.Qa4+ c6 10.c5 Nxe4 11.Nxe4 Nxd5 12.Bg2",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nce7_5bg4_9nd7",
        "n": "3...d6 4...Nce7 5...Bg4 9...Nd7 (10.Be3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nce7 5.c4 Bg4 6.Nc3 Nf6 7.h3 Bh5 8.g4 Bg6 9.Qa4+ Nd7 10.Be3",
        "i": "Stake out the c4+d5 space bind immediately.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Hold the c4+d5 space wedge, cramping Black's pieces while developing harmoniously.",
          "b": "Prepare f2-f4 after Ne1 or g2-g4/h4-h5 against early ...Ng6.",
          "r": "Nc3, Be3/Be2, O-O, and maneuver Ne1-d3 to support c4-c5 or f2-f4.",
          "w": "Don't let Black land ...f5 unchallenged; answer with exf5 or keep the central bind.",
          "a": [
            "g:f2-f4",
            "b:f3-e1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Stake out the c4+d5 space bind immediately."
        }
      },
      {
        "id": "sc_3d6_4nd4_7be7_9c5",
        "n": "3...d6 4...Nd4 7...Be7 9...c5 (14.Qg3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nd4 5.Nxd4 exd4 6.Qxd4 Nf6 7.Nc3 Be7 8.b3 O-O 9.Bb2 c5 10.dxc6 bxc6 11.O-O-O c5 12.Qe3 Bb7 13.h4 Ng4 14.Qg3",
        "i": "Unified Scotch branch: 3...d6 4...Nd4 7...Be7 9...c5 (14.Qg3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Open the center with dxc6 and rapid piece activity against ...Nd4.",
          "b": "Use Bb2/Bf4 pressure against d6 and e5, preparing O-O-O.",
          "r": "Qd4-e3, Bb2, and O-O-O coordinate nicely on the central files.",
          "w": "Mind ...c5 counterattacks and keep your queen on active central squares.",
          "a": [
            "b:c1-b2",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_3d6_4nd4_7be7_9c6",
        "n": "3...d6 4...Nd4 7...Be7 9...c6 (11.Qd2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nd4 5.Nxd4 exd4 6.Qxd4 Nf6 7.Nc3 Be7 8.b3 O-O 9.Bb2 c6 10.O-O-O c5 11.Qd2",
        "i": "Unified Scotch branch: 3...d6 4...Nd4 7...Be7 9...c6 (11.Qd2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Open the center with dxc6 and rapid piece activity against ...Nd4.",
          "b": "Use Bb2/Bf4 pressure against d6 and e5, preparing O-O-O.",
          "r": "Qd4-e3, Bb2, and O-O-O coordinate nicely on the central files.",
          "w": "Mind ...c5 counterattacks and keep your queen on active central squares.",
          "a": [
            "b:c1-b2",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_3d6_4nd4_7c5",
        "n": "3...d6 4...Nd4 7...c5 (18.Rhf1)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 d6 4.d5 Nd4 5.Nxd4 exd4 6.Qxd4 Nf6 7.Nc3 c5 8.dxc6 bxc6 9.Bf4 c5 10.Bb5+ Bd7 11.Bxd7+ Qxd7 12.Qc4 Be7 13.O-O-O O-O 14.e5 Ng4 15.exd6 Nxf2 16.dxe7 Qxe7 17.Rde1 Qd7 18.Rhf1",
        "i": "Unified Scotch branch: 3...d6 4...Nd4 7...c5 (18.Rhf1).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Open the center with dxc6 and rapid piece activity against ...Nd4.",
          "b": "Use Bb2/Bf4 pressure against d6 and e5, preparing O-O-O.",
          "r": "Qd4-e3, Bb2, and O-O-O coordinate nicely on the central files.",
          "w": "Mind ...c5 counterattacks and keep your queen on active central squares.",
          "a": [
            "b:c1-b2",
            "b:e1-c1",
            "r:d6"
          ]
        }
      },
      {
        "id": "sc_3bd6_11qd2",
        "n": "3...Bd6 (11.Qd2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Bd6 4.dxe5 Nxe5 5.Nc3 Nf6 6.Nb5 Nxf3+ 7.gxf3 Bb4+ 8.c3 Ba5 9.Rg1 O-O 10.Bg5 Kh8 11.Qd2",
        "i": "Unified Scotch branch: 3...Bd6 (11.Qd2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3f6_6dxc3_8bxf2",
        "n": "3...f6 6...dxc3 8...Bxf2+ (12.Bxb2)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 f6 4.Bc4 exd4 5.O-O Bc5 6.c3 dxc3 7.Bxg8 Rxg8 8.Qd5 Bxf2+ 9.Rxf2 Ne7 10.Qh5+ g6 11.Qxh7 cxb2 12.Bxb2",
        "i": "Unified Scotch branch: 3...f6 6...dxc3 8...Bxf2+ (12.Bxb2).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3f6_6dxc3_8rf8",
        "n": "3...f6 6...dxc3 8...Rf8 (14.Qb3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 f6 4.Bc4 exd4 5.O-O Bc5 6.c3 dxc3 7.Bxg8 Rxg8 8.Qd5 Rf8 9.Qxc5 cxb2 10.Bxb2 d6 11.Qh5+ Rf7 12.Nc3 g6 13.Qb5 Kf8 14.Qb3",
        "i": "Unified Scotch branch: 3...f6 6...dxc3 8...Rf8 (14.Qb3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3f6_6nge7",
        "n": "3...f6 6...Nge7 (12.Qxg5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 f6 4.Bc4 exd4 5.O-O Bc5 6.c3 Nge7 7.cxd4 Bb6 8.d5 Ne5 9.Nxe5 fxe5 10.Qh5+ Ng6 11.Bg5 Qxg5 12.Qxg5",
        "i": "Unified Scotch branch: 3...f6 6...Nge7 (12.Qxg5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3f5_4fxe4",
        "n": "3...f5 4...fxe4 (17.Qxb5#)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 f5 4.Nxe5 fxe4 5.Nc3 Nf6 6.Bc4 d5 7.Nxd5 Nxd5 8.Qh5+ g6 9.Nxg6 Nf6 10.Bf7+ Kd7 11.Qh3+ Kd6 12.Bf4+ Ne5 13.Qa3+ Kc6 14.Nxe5+ Kb6 15.Qb3+ Ka6 16.Bc4+ b5 17.Qxb5#",
        "i": "Unified Scotch branch: 3...f5 4...fxe4 (17.Qxb5#).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3f5_4nxe5_6qe7_8qxb2",
        "n": "3...f5 4...Nxe5 6...Qe7 8...Qxb2 (13.Bb5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 f5 4.Nxe5 Nxe5 5.dxe5 fxe4 6.Nc3 Qe7 7.Nd5 Qxe5 8.Bf4 Qxb2 9.Rb1 Qxa2 10.Nxc7+ Kd8 11.Nxa8 Nf6 12.Bc7+ Ke7 13.Bb5",
        "i": "Unified Scotch branch: 3...f5 4...Nxe5 6...Qe7 8...Qxb2 (13.Bb5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3f5_4nxe5_6qe7_8qf5",
        "n": "3...f5 4...Nxe5 6...Qe7 8...Qf5 (10.Nxa8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 f5 4.Nxe5 Nxe5 5.dxe5 fxe4 6.Nc3 Qe7 7.Nd5 Qxe5 8.Bf4 Qf5 9.Nxc7+ Kd8 10.Nxa8",
        "i": "Unified Scotch branch: 3...f5 4...Nxe5 6...Qe7 8...Qf5 (10.Nxa8).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3f5_4nxe5_6bb4",
        "n": "3...f5 4...Nxe5 6...Bb4 (14.Bxf8)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 f5 4.Nxe5 Nxe5 5.dxe5 fxe4 6.Nc3 Bb4 7.Qd4 Bxc3+ 8.Qxc3 Ne7 9.Bc4 d5 10.exd6 Qxd6 11.Qxg7 Rf8 12.Bh6 Nf5 13.Qxf8+ Qxf8 14.Bxf8",
        "i": "Unified Scotch branch: 3...f5 4...Nxe5 6...Bb4 (14.Bxf8).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3bc5_10bb3",
        "n": "3...Bc5 (10.Bb3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Bc5 4.dxc5 Nf6 5.Nc3 O-O 6.Bb5 a6 7.Ba4 b5 8.cxb6 cxb6 9.Bg5 b5 10.Bb3",
        "i": "Unified Scotch branch: 3...Bc5 (10.Bb3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3qe7_4nc3",
        "n": "3...Qe7 (4.Nc3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Qe7 4.Nc3",
        "i": "Unified Scotch branch: 3...Qe7 (4.Nc3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4nxe4_8d6",
        "n": "3...Nf6 4...Nxe4 8...d6 (9.Bxc5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Nxe4 5.Qe2 Nc5 6.Nc3 Be7 7.Be3 O-O 8.O-O-O d6 9.Bxc5",
        "i": "Unified Scotch branch: 3...Nf6 4...Nxe4 8...d6 (9.Bxc5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4nxe4_8ne6_9d6_10dxe5",
        "n": "3...Nf6 4...Nxe4 10...dxe5 14...hxg5 (17.Qf5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Nxe4 5.Qe2 Nc5 6.Nc3 Be7 7.Be3 O-O 8.O-O-O Ne6 9.h4 d6 10.Nd5 dxe5 11.Nf6+ Bxf6 12.Rxd8 Rxd8 13.Ng5 h6 14.Qh5 hxg5 15.hxg5 Kf8 16.gxf6 gxf6 17.Qf5",
        "i": "Unified Scotch branch: 3...Nf6 4...Nxe4 10...dxe5 14...hxg5 (17.Qf5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4nxe4_8ne6_9d6_10dxe5_14nf4",
        "n": "3...Nf6 4...Nxe4 10...dxe5 14...Nf4 (17.Qg6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Nxe4 5.Qe2 Nc5 6.Nc3 Be7 7.Be3 O-O 8.O-O-O Ne6 9.h4 d6 10.Nd5 dxe5 11.Nf6+ Bxf6 12.Rxd8 Rxd8 13.Ng5 h6 14.Qh5 Nf4 15.Bxf4 exf4 16.Qxf7+ Kh8 17.Qg6",
        "i": "Unified Scotch branch: 3...Nf6 4...Nxe4 10...dxe5 14...Nf4 (17.Qg6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4nxe4_8ne6_9d6_10bd7",
        "n": "3...Nf6 4...Nxe4 9...d6 10...Bd7 (11.Qd3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Nxe4 5.Qe2 Nc5 6.Nc3 Be7 7.Be3 O-O 8.O-O-O Ne6 9.h4 d6 10.Nd5 Bd7 11.Qd3",
        "i": "Unified Scotch branch: 3...Nf6 4...Nxe4 9...d6 10...Bd7 (11.Qd3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4nxe4_8ne6_9h6",
        "n": "3...Nf6 4...Nxe4 8...Ne6 9...h6 (13.h5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Nxe4 5.Qe2 Nc5 6.Nc3 Be7 7.Be3 O-O 8.O-O-O Ne6 9.h4 h6 10.Qc4 a6 11.Qe4 b5 12.Bd3 g6 13.h5",
        "i": "Unified Scotch branch: 3...Nf6 4...Nxe4 8...Ne6 9...h6 (13.h5).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4ng4_9nd4",
        "n": "3...Nf6 4...Ng4 9...Nd4 (11.O-O-O)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Ng4 5.Qd5 Qe7 6.Nc3 Ngxe5 7.Bf4 Nxf3+ 8.gxf3 d6 9.Qb3 Nd4 10.Qa4+ Nc6 11.O-O-O",
        "i": "Unified Scotch branch: 3...Nf6 4...Ng4 9...Nd4 (11.O-O-O).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4ng4_9qf6_14qd7",
        "n": "3...Nf6 4...Ng4 9...Qf6 14...Qd7 (15.Qc3)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Ng4 5.Qd5 Qe7 6.Nc3 Ngxe5 7.Bf4 Nxf3+ 8.gxf3 d6 9.Qb3 Qf6 10.Nd5 Qd8 11.O-O-O Be6 12.Qxb7 Bxd5 13.Rxd5 Rb8 14.Qxc6+ Qd7 15.Qc3",
        "i": "Unified Scotch branch: 3...Nf6 4...Ng4 9...Qf6 14...Qd7 (15.Qc3).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nf6_4ng4_9qf6_14ke7",
        "n": "3...Nf6 4...Ng4 9...Qf6 14...Ke7 (17.Rxd6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nf6 4.dxe5 Ng4 5.Qd5 Qe7 6.Nc3 Ngxe5 7.Bf4 Nxf3+ 8.gxf3 d6 9.Qb3 Qf6 10.Nd5 Qd8 11.O-O-O Be6 12.Qxb7 Bxd5 13.Rxd5 Rb8 14.Qxc6+ Ke7 15.e5 f5 16.exd6+ cxd6 17.Rxd6",
        "i": "Unified Scotch branch: 3...Nf6 4...Ng4 9...Qf6 14...Ke7 (17.Rxd6).",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Punish Black's offbeat 3rd move with concrete central threats and fast development.",
          "b": "Open lines immediately with dxe5, Bc4, or Nc3 toward Black's exposed king.",
          "r": "Develop with tempo (Nc3, Nb5, Bc4, Qh5+/Qd5) before Black can castle.",
          "w": "Verify forcing tactical checks and don't hang e4 or f2 on the counter.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:f7"
          ]
        }
      },
      {
        "id": "sc_3nxd4_5qxd4",
        "n": "3...Nxd4 (5.Qxd4)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.d4 Nxd4 4.Nxd4 exd4 5.Qxd4",
        "i": "Transposes to 3...exd4 4.Nxd4 Nxd4 5.Qxd4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold strong central queen control after 4...Nxd4 5.Qxd4 with fast O-O-O development.",
          "b": "Push e5 or f4/g4 depending on Black's setup.",
          "r": "Nc3, Bf4/Be3, and O-O-O target d6 and c7 immediately.",
          "w": "Stay sharp for ...Ng4 and ...c5 queen harassment.",
          "a": [
            "b:c1-f4",
            "b:e1-c1",
            "r:d6"
          ]
        },
        "c": {
          "8": "Transposes to 3...exd4 4.Nxd4 Nxd4 5.Qxd4."
        }
      }
    ]
  },
  {
    "id": "it",
    "name": "Italian",
    "side": "w",
    "lines": [
      {
        "id": "it_pianissimo",
        "n": "Giuoco Pianissimo",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 Ba7 8.Re1 O-O 9.h3 h6 10.Nbd2 Re8 11.Nf1 Be6 12.Bxe6 Rxe6 13.Ng3",
        "i": "Classic slow Italian build with the Nbd2–f1–g3 knight tour.",
        "k": "",
        "leg": "it0",
        "p": {
          "st": "Symmetrical",
          "g": "Rich maneuvering middlegame where your knight on g3 eyes f5 and your center is ready to expand.",
          "b": "Prepare d4 (central break) or b4–b5 on the queenside once your rooks are connected.",
          "r": "Develop Be3 to contest Black's strong a7 bishop, hop Nf5 if allowed, and put Qb3/Qc2 + Rad1 on the center.",
          "w": "Black wants ...d5 to free their game—make sure e4 is well-protected before pushing d4.",
          "a": [
            "g:d3-d4",
            "b:g3-f5",
            "b:c1-e3",
            "r:f5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_early_d5",
        "n": "Pianissimo ...d5 break",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 O-O 6.O-O d5 7.exd5 Nxd5 8.Re1 Bg4 9.h3 Bh5 10.Nbd2",
        "i": "Take on d5 and target e5 with Re1 while questioning the g4 bishop.",
        "k": "",
        "leg": "it2",
        "p": {
          "st": "Open Center",
          "g": "Open e-file gives your rook a clear target on e5, and your pieces flow naturally.",
          "b": "Push b4 to gain queenside space and kick Bc5, or d4 later once Black's d5 knight moves.",
          "r": "Jump Ne4 to attack Bc5 and control d6/f6, or play Qb3 to hit d5 and b7.",
          "w": "Black wants ...Nb6 and ...Kh8 + ...f5 to counterattack on the kingside.",
          "a": [
            "b:d2-e4",
            "g:b2-b4",
            "r:e5",
            "r:c5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_hungarian",
        "n": "3...Be7 (Hungarian)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Be7 4.d4 d6 5.Nc3 Nf6 6.h3 O-O 7.O-O",
        "i": "Grab the center with d4 against Black's passive ...Be7.",
        "k": "",
        "leg": "it3",
        "p": {
          "st": "Space Edge",
          "g": "Big central space advantage and superior piece activity against Black's cramped setup.",
          "b": "Keep the tension or push d5 (if Black allows) or f4 after Re1 to squeeze the kingside.",
          "r": "Put Re1 on the e-file, Be3 on the center, and Qe2/Qd2 + Rad1 to keep maximum pressure.",
          "w": "Black wants ...exd4 Nxd4 and ...Re8 to trade pieces and relieve the cramp.",
          "a": [
            "b:f1-e1",
            "b:c1-e3",
            "r:d5",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_blunder_bg4",
        "n": "Blunder 6...Bg4? 7.Qb3!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O Bg4 7.Qb3 O-O 8.Qxb7",
        "i": "Classic Italian blitz blunder: early ...Bg4? leaves b7 undefended while f7 is also hit by Qb3!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You snatched a clean queenside pawn with tempo on c6 and ruined Black's queenside.",
          "b": "Play b4 or d4 once your queen steps safely back to a6/b3.",
          "r": "Retreat Qb7 safely (watch out for ...Na5 trapping the queen—play Qa6 or Qb5!), then finish Nbd2 and a4.",
          "w": "Always check if Black can trap your queen with ...Na5 + ...Rb8 or damage your kingside with ...Bxf3.",
          "a": [
            "b:b7-a6",
            "b:b1-d2",
            "r:c6",
            "r:a7"
          ]
        },
        "t": "trap"
      },
      {
        "id": "it_rousseau",
        "n": "Rousseau Gambit 3...f5?!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 f5 4.d3 Nf6 5.Nc3 Bb4 6.O-O",
        "i": "Decline 3...f5?! calmly with 4.d3! Black’s king is weakened for zero compensation.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Black weakened their king diagonal (a2–g8) and got no open f-file.",
          "b": "Play exf5 (only when it wins e5/tempo) or Ng5/Bg5 to pressure f7 and d5.",
          "r": "Develop Bg5, Nd5, and Re1 to dominate the center.",
          "w": "Watch ...Bxc3 bxc3 fxe4 dxe4—your d3+e4 center is still great.",
          "a": [
            "b:c1-g5",
            "b:c3-d5",
            "r:f7"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_3d6",
        "n": "Semi-Italian 3...d6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Be7 5.d4 Nf6 6.Nbd2 O-O 7.O-O",
        "i": "Against passive 3...d6, play c3 + d4 immediately to claim the full center.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a big central space edge and easy piece play.",
          "b": "Play Bb3, h3, and Re1 + Nf1–g3.",
          "r": "Target e5 and f5 with Nf1–g3–f5.",
          "w": "Black wants ...Bg4 or ...exd4 cxd4 d5—keep e4 overprotected with Re1.",
          "a": [
            "b:f1-e1",
            "b:d2-f1",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_blackburne",
        "n": "Blackburne Shilling 3...Nd4?!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxd4 exd4 5.c3 dxc3 6.Nxc3",
        "i": "Never take e5! Take on d4 and blast open the center with c3 + d4.",
        "k": "p",
        "p": {
          "st": "Open Center",
          "g": "You have a massive lead in development and central control.",
          "b": "Push d4 immediately to build a huge pawn center.",
          "r": "Develop O-O, Qb3 (hitting f7/b7), and Bf4/Rad1.",
          "w": "Watch ...Bc5 + ...Qh4—castle O-O and your king is completely safe.",
          "a": [
            "g:d2-d4",
            "b:d1-b3",
            "r:f7"
          ]
        },
        "t": "trap"
      },
      {
        "id": "it_4d6",
        "n": "4...d6 (→ Pianissimo)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 d6 5.d3 Nf6 6.O-O a6 7.a4 Ba7 8.Re1",
        "i": "Transposes straight into your Giuoco Pianissimo setup.",
        "k": "",
        "p": {
          "st": "Symmetrical",
          "g": "Standard slow Italian structure with a4 + Re1 and the Nbd2–f1–g3 knight tour.",
          "b": "Prepare d4 or b4–b5 once your rooks are connected.",
          "r": "Run Nbd2–f1–g3 and develop Be3.",
          "w": "Black wants ...O-O and ...d5—keep e4 overprotected with Re1.",
          "a": [
            "b:b1-d2",
            "g:d3-d4",
            "r:f5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_5oo_d6",
        "n": "5...O-O 6...d6 (→ Pianissimo)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 O-O 6.O-O d6 7.a4 a6 8.Re1 Ba7 9.h3",
        "i": "Early castling move order that transposes directly into your Giuoco Pianissimo.",
        "k": "",
        "p": {
          "st": "Symmetrical",
          "g": "Identical Pianissimo maneuvering middlegame with h3 stopping ...Bg4.",
          "b": "Prepare d4 or b4 once Nbd2–f1–g3 is complete.",
          "r": "Develop Nbd2–f1–g3 and Be3.",
          "w": "Watch for ...d5 breaks—keep e4 backed by Re1.",
          "a": [
            "b:b1-d2",
            "g:d3-d4",
            "r:f5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_4qe7",
        "n": "4...Qe7 (old Giuoco)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Qe7 5.d3 d6 6.O-O Nf6 7.Re1 a6 8.Nbd2",
        "i": "Against 4...Qe7, play the exact same d3, O-O, a4, and Nbd2–f1–g3 setup.",
        "k": "",
        "p": {
          "st": "Symmetrical",
          "g": "Harmonious Italian buildup while Black's queen sits passively on e7.",
          "b": "Prepare d4 or b4–b5 once developed.",
          "r": "Route Nbd2–f1–g3 and develop Be3.",
          "w": "Black wants ...Bb6 and ...O-O—keep central tension until coordinated.",
          "a": [
            "b:d2-f1",
            "g:d3-d4",
            "r:f5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_pianissimo_be6",
        "n": "Pianissimo 9...Be6 (fxe6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 Ba7 8.Re1 O-O 9.h3 Be6 10.Bxe6 fxe6 11.Nbd2",
        "i": "When Black plays ...Be6 before ...h6/...Re8, trade Bxe6 fxe6 and play Nbd2-c4 or b4.",
        "p": {
          "st": "Open f-file",
          "g": "Use the d4/e4 center and target e6/d6.",
          "b": "d3-d4 and b2-b4.",
          "r": "Nb1-d2-c4; Qb3.",
          "w": "Black counterplay on the f-file after ...Nh5.",
          "a": [
            "b:b1-d2",
            "g:d3-d4",
            "r:e6"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_pianissimo_a5",
        "n": "Pianissimo 6...a5 (no ...Ba7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a5 7.Re1 O-O 8.h3 h6 9.Nbd2",
        "i": "Against 6...a5, skip a4 and proceed with Re1, h3, and Nbd2-f1-g3.",
        "p": {
          "st": "Space Edge",
          "g": "Classic Nbd2-f1-g3 maneuver.",
          "b": "d3-d4 when pieces are coordinated.",
          "r": "Nb1-d2-f1-g3.",
          "w": "...Be6 forcing bishop decisions.",
          "a": [
            "b:b1-d2",
            "b:d2-f1",
            "b:f1-g3"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_pianissimo_qe7",
        "n": "Pianissimo 6...Qe7",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O Qe7 7.Re1 O-O 8.Nbd2",
        "i": "Black prepares ...Be6 or ...Nd8; keep developing with Re1 and Nbd2.",
        "p": {
          "st": "Space Edge",
          "g": "Steady kingside buildup.",
          "b": "d3-d4.",
          "r": "Nbd2-f1-g3; Bc1-g5.",
          "w": "...Nh5-f4.",
          "a": [
            "b:b1-d2",
            "g:d3-d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_5a6",
        "n": "5...a6 (early ...Ba7 prep)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 a6 6.O-O d6 7.a4 Ba7 8.Re1",
        "i": "Same Pianissimo setup: meet 5...a6 with O-O and a4 once ...d6 is played.",
        "p": {
          "st": "Space Edge",
          "g": "Control b5 and prepare Re1 + Nbd2.",
          "b": "d3-d4.",
          "r": "Nb1-d2-f1-g3.",
          "w": "Early ...Bg4 before h3.",
          "a": [
            "g:d3-d4",
            "b:b1-d2"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_5h6",
        "n": "5...h6 (preventing Bg5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 h6 6.O-O d6 7.Re1 O-O 8.Nbd2",
        "i": "Black prevents Bg5 early; castle and route Nbd2-f1-g3 as usual.",
        "p": {
          "st": "Space Edge",
          "g": "Use the h6 hook later with g4 or Ng3-f5.",
          "b": "d3-d4.",
          "r": "Nbd2-f1-g3.",
          "w": "...a5 / ...Ba7.",
          "a": [
            "b:b1-d2",
            "r:h6"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_2k_bc5",
        "n": "Two Knights 4.d3 Bc5 (→ Pianissimo)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Bc5 5.c3 d6 6.O-O a6 7.a4 Ba7 8.Re1",
        "i": "4.d3 avoids sharp Fried Liver/Ulvestad lines and transposes right into Giuoco Pianissimo.",
        "p": {
          "st": "Space Edge",
          "g": "Solid Italian maneuver.",
          "b": "d3-d4.",
          "r": "Nbd2-f1-g3.",
          "w": "Early ...d5.",
          "a": [
            "b:b1-d2",
            "g:d3-d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_2k_be7",
        "n": "Two Knights 4.d3 Be7",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Be7 5.O-O O-O 6.Re1 d6 7.c3 Na5 8.Bb5",
        "i": "Against 4...Be7, play O-O, Re1, c3, and keep the light-squared bishop on b5/a4 if ...Na5.",
        "p": {
          "st": "Space Edge",
          "g": "Retain the Italian bishop and build with d4.",
          "b": "d3-d4.",
          "r": "Bc4-b5-a4-c2; Nbd2.",
          "w": "...c5 clamping d4.",
          "a": [
            "g:d3-d4",
            "b:b1-d2"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_2k_h6",
        "n": "Two Knights 4.d3 h6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 h6 5.O-O d6 6.c3 g6 7.Re1 Bg7 8.Nbd2",
        "i": "Black prepares ...g6/...Bg7 fianchetto; take center space with c3 and d4.",
        "p": {
          "st": "Space Edge",
          "g": "Build a broad d4/e4 center against ...Bg7.",
          "b": "d3-d4.",
          "r": "Nbd2-f1-g3; Be3.",
          "w": "...Na5 chasing Bc4.",
          "a": [
            "g:d3-d4",
            "b:b1-d2"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_2k_d5",
        "n": "Two Knights 4.d3 d5?!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d5 5.exd5 Nxd5 6.O-O Be7 7.Re1 O-O 8.Nxe5",
        "i": "Early 4...d5? drops the e5 pawn cleanly after exd5, O-O, and Re1.",
        "p": {
          "st": "Punish Blunder",
          "g": "Win e5 and hold the extra pawn.",
          "b": "d3-d4.",
          "r": "Re1 pressure on e5.",
          "w": "...Nxe5 followed by ...Bf6.",
          "a": [
            "b:f3-e5",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_2k_na5",
        "n": "Two Knights 4.d3 Na5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Na5 5.Nxe5 Nxc4 6.Nxc4 d5 7.exd5 Qxd5 8.O-O",
        "i": "4...Na5?! hangs e5; grab Nxe5 and castle safely.",
        "p": {
          "st": "Punish Blunder",
          "g": "Stay up a clean pawn and develop fast.",
          "b": "Nc3 with tempo on Qd5.",
          "r": "Nb1-c3; Re1.",
          "w": "Black bishop pair compensation.",
          "a": [
            "b:b1-c3",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_evans_ba5",
        "n": "Evans Gambit 4.b4 (5...Ba5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O Nge7 8.cxd4 d5 9.exd5 Nxd5 10.Ba3",
        "k": "g",
        "t": "alt",
        "i": "Sharp Evans Gambit: sac b4 for rapid c3-d4 development and Ba3 cutting off castling.",
        "p": {
          "st": "Gambit Attack",
          "g": "Keep Black king stuck in the center with Ba3.",
          "b": "d4-d5.",
          "r": "Bc1-a3; Qd1-b3.",
          "w": "Trading queens into an endgame down a pawn.",
          "a": [
            "b:c1-a3",
            "r:f8"
          ]
        }
      },
      {
        "id": "it_evans_be7",
        "n": "Evans Gambit 4.b4 (5...Be7)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Be7 6.d4 Na5 7.Be2 exd4 8.Qxd4",
        "k": "g",
        "t": "alt",
        "i": "Against 5...Be7 6.d4 Na5, retreat Be2 and recapture Qxd4 hitting g7.",
        "p": {
          "st": "Gambit Attack",
          "g": "Attack g7 and dominate the center.",
          "b": "e4-e5.",
          "r": "Qd1-d4; Bc1-b2.",
          "w": "...Nf6 attacking Qd4.",
          "a": [
            "b:d1-d4",
            "r:g7"
          ]
        }
      },
      {
        "id": "it_3g6",
        "n": "3...g6 (Fianchetto)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 g6 4.d4 exd4 5.c3 Bg7 6.cxd4 d6 7.Nc3",
        "i": "Against 3...g6, strike with d4 and c3 to build a huge pawn duo on d4+e4.",
        "p": {
          "st": "Space Edge",
          "g": "Full central control with d4+e4.",
          "b": "d4-d5 or h3/Be3.",
          "r": "Nc3, Be3, Qd2.",
          "w": "...Bg4 pinning Nf3.",
          "a": [
            "g:d4-d5",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "it_3d6_bg4",
        "n": "Semi-Italian 4...Bg4? 5.Qb3!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Bg4 5.Qb3 Qd7 6.Bxf7+ Qxf7 7.Qxb7",
        "k": "p",
        "i": "4...Bg4? leaves b7 and f7 undefended — Qb3! wins material immediately.",
        "p": {
          "st": "Punish Blunder",
          "g": "Fork b7 and f7 with Qb3.",
          "b": "None — win rook/pawns.",
          "r": "Qd1-b3.",
          "w": "Nothing if ...Qd7.",
          "a": [
            "b:d1-b3",
            "r:b7",
            "r:f7"
          ]
        },
        "t": "trap"
      },
      {
        "id": "it_rousseau_fxe4",
        "n": "Rousseau 3...f5 4.d3 fxe4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 f5 4.d3 fxe4 5.dxe4 Nf6 6.Ng5 Bc5 7.Nf7",
        "k": "p",
        "i": "Taking on e4 opens the f7 square for Ng5-f7 forking Q and R.",
        "p": {
          "st": "Punish Blunder",
          "g": "Fork Qd8 and Rh8 on f7.",
          "b": "None.",
          "r": "Nf3-g5-f7.",
          "w": "Check ...Qe7 after Nf7.",
          "a": [
            "b:f3-g5",
            "b:g5-f7",
            "r:f7"
          ]
        },
        "t": "trap"
      },
      {
        "id": "it_2k_d6",
        "n": "Two Knights 4.d3 d6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d6 5.c3 Be7 6.O-O O-O 7.Re1 Na5 8.Bb5",
        "i": "Classic Two Knights 4.d3 d6: build the Pianissimo shell with c3, O-O, Re1, and step Bb5 when Black chases with ...Na5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Preserve your strong light-squared bishop while keeping solid central control and preparing d4.",
          "b": "Play h3, Nbd2-f1-g3, and time the d4 central strike once Black's knight is stranded on a5.",
          "r": "Retreat Bb5-a4-c2 if hit by ...a6/...c6 so the bishop stays aimed at kingside play.",
          "w": "After ...Na5, don't panic or rush into a trade — tuck the bishop back via b5 and a4.",
          "a": [
            "b:b5-a4",
            "b:b1-d2",
            "g:d3-d4",
            "r:e5"
          ]
        }
      },
      {
        "id": "it_pianissimo_h6",
        "n": "Pianissimo 6...h6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O h6 7.Re1 O-O 8.Nbd2 a6 9.a4 Ba7 10.h3",
        "i": "Against early 6...h6, follow the exact same 8.Nbd2 move order as 5...h6, then tuck a4 and h3 flexibly.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Textbook Giuoco Pianissimo maneuvering with harmonious piece coordination and kingside flexibility.",
          "b": "Prepare d4 after Re1/Nbd2 or expand queenside with a4-a5 if Black retreats ...Ba7.",
          "r": "Route Nbd2-f1-g3 or e3; keep Be3 ready to neutralize ...Ba7.",
          "w": "Watch for ...g5 or ...Be6 timing; keep h3 played to deny ...Ng4/...Bg4 annoyances.",
          "a": [
            "b:d2-f1",
            "b:f1-g3",
            "g:d3-d4",
            "r:f5"
          ]
        }
      },
      {
        "id": "it_4bb6",
        "n": "4...Bb6 (early retreat)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Bb6 5.d3 Nf6 6.O-O d6 7.Re1 O-O 8.h3",
        "i": "If Black tucks the bishop back early with 4...Bb6, avoid chasing with d4 prematurely — stay solid with d3, O-O, Re1, h3 and reach a strong Pianissimo.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Comfortable Italian setup where Black spent a tempo on ...Bb6 before finishing development.",
          "b": "Continue with a4 (threatening a5 to harass b6), Nbd2, and either d4 or Nf1-g3.",
          "r": "Swing Nbd2-f1-g3 and slide Be3 to challenge the b6 bishop.",
          "w": "Don't rush d4 if Black can counter ...d5 cleanly; castle first and build pressure.",
          "a": [
            "g:a2-a4",
            "b:b1-d2",
            "b:c1-e3",
            "r:b6"
          ]
        }
      },
      {
        "id": "it_pianissimo_10ne7",
        "n": "Pianissimo 10...Ne7–g6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 Ba7 8.Re1 O-O 9.h3 h6 10.Nbd2 Ne7 11.Nf1 Ng6 12.Ng3 c6 13.Bb3",
        "i": "Complete the Nf1–Ng3 tour and tuck Bb3 ahead of ...d5 so your bishop stays active and safe.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Symmetrical",
          "g": "Prepare d4 and fight for central control.",
          "b": "Strike with d4 once your pieces are coordinated (or meet ...d5 with exd5 cxd5 d4).",
          "r": "Develop Be3 to contest a7, place Qd2/Qc2 and Rad1 on central files, and eye Nf5.",
          "w": "Black plans ...d5 and ...Re8; stepping Bb3 early avoids ...d5 winning tempo on c4.",
          "a": [
            "g:d3-d4",
            "b:c1-e3",
            "r:d4",
            "r:g6"
          ]
        }
      },
      {
        "id": "it_pianissimo_10be6",
        "n": "Pianissimo 10...Be6 (fxe6)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 Ba7 8.Re1 O-O 9.h3 h6 10.Nbd2 Be6 11.Bxe6 fxe6 12.Nf1",
        "i": "Trade on e6 and route Nf1–Ng3 (or Ne3) to pressure the light squares and prepare d4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open f-file",
          "g": "Exploit Black's doubled e-pawns and central weakness.",
          "b": "Push d4 to crack open the center and expose Black's compromised e-pawns.",
          "r": "Swing Nf1-g3 (or e3), develop Be3 to trade off Black's strong a7 bishop, and double on the center.",
          "w": "Black gets the half-open f-file and ...Nh5/...Nf4 ideas; keep f4 controlled.",
          "a": [
            "b:f1-g3",
            "g:d3-d4",
            "r:e6"
          ]
        }
      },
      {
        "id": "it_pianissimo_8ng4",
        "n": "Pianissimo 8...Ng4 (f2 attack)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 Ba7 8.Re1 Ng4 9.Re2 O-O 10.h3 Nf6 11.Nbd2",
        "i": "Defend f2 calmly with 9.Re2! Then kick the knight back with h3 and continue Nbd2–f1–g3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Symmetrical",
          "g": "Neutralize the f2 tactic cleanly and resume your standard setup.",
          "b": "Build toward d4 once Nf1-g3 and Be3 are in place.",
          "r": "Route Nbd2-f1-g3 and tuck Re2 back to e1 (or keep it defending f2) before developing Be3.",
          "w": "Never meet 8...Ng4 with 9.d4? (9...exd4 leaves f2 weak); 9.Re2! keeps everything rock solid.",
          "a": [
            "b:d2-f1",
            "b:f1-g3",
            "g:d3-d4",
            "r:f2"
          ]
        }
      },
      {
        "id": "it_pianissimo_8bg4",
        "n": "Pianissimo 8...Bg4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 Ba7 8.Re1 Bg4 9.h3 Bh5 10.Nbd2 O-O 11.Nf1",
        "i": "Kick the bishop with h3 and route Nbd2–f1–g3 to unpin and take over the kingside.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Symmetrical",
          "g": "Challenge the h5 bishop and eye f5.",
          "b": "Expand with d4 or push g4 once Nf1-g3 drives the bishop back to g6.",
          "r": "Complete Nf1-g3 to question Bh5 and prepare Nf5 or Be3.",
          "w": "Wait until your knight reaches g3 before considering g4 so your king stays well shielded.",
          "a": [
            "b:f1-g3",
            "b:g3-f5",
            "r:h5",
            "r:f5"
          ]
        }
      },
      {
        "id": "it_pianissimo_8h6",
        "n": "Pianissimo 8...h6 (→ Main Line)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O a6 7.a4 Ba7 8.Re1 h6 9.h3 O-O 10.Nbd2",
        "i": "Play h3 and Nbd2 to transpose directly into your main line.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Symmetrical",
          "g": "Standard Nbd2–f1–g3 tour.",
          "b": "Prepare d4 once your knight reaches g3 and Be3 is ready.",
          "r": "Continue Nf1-g3, meet ...Be6 with Bxe6, and develop Be3 + Qc2/Rad1.",
          "w": "Black may play ...Be6 or ...Ne7-g6; stay flexible with the standard Pianissimo shell.",
          "a": [
            "b:d2-f1",
            "b:f1-g3",
            "r:f5"
          ]
        }
      },
      {
        "id": "it_pianissimo_6oo",
        "n": "Pianissimo 6...O-O (→ Main Line)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O O-O 7.a4 a6 8.Re1 Ba7 9.h3",
        "i": "Common move order that unifies with 5...O-O 6...d6 via 7.a4 and transposes straight back into your main Pianissimo setup.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Symmetrical",
          "g": "Standard Nbd2–f1–g3 knight tour and central expansion.",
          "b": "Build calmly toward d4 after Nbd2-f1-g3.",
          "r": "Route Nbd2-f1-g3 and develop Be3 to contest the a7 bishop.",
          "w": "Watch for ...Be6 (trade Bxe6 fxe6) or an early ...d5 break.",
          "a": [
            "b:b1-d2",
            "g:d3-d4",
            "r:f5"
          ]
        }
      },
      {
        "id": "it_pianissimo_6bg4",
        "n": "Pianissimo 6...Bg4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O Bg4 7.h3 Bh5 8.Nbd2 O-O 9.Re1 a6 10.Nf1",
        "i": "Meet the early pin with h3, Nbd2, Re1, and Nf1–Ng3 to kick or trade the h5 bishop.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Symmetrical",
          "g": "Break the pin cleanly and eye the f5 outpost.",
          "b": "Prepare a4 to secure the bishop retreat and d4 after Ng3.",
          "r": "Play Ng3 next to challenge Bh5, then follow with Be3 or Nf5.",
          "w": "Avoid rushing g4 before Ng3 is on the board and Black has committed their king.",
          "a": [
            "b:f1-g3",
            "b:g3-f5",
            "r:h5",
            "r:f5"
          ]
        }
      },
      {
        "id": "it_pianissimo_6na5",
        "n": "Pianissimo 6...Na5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O Na5 7.Bb5+ c6 8.Ba4 b5 9.Bc2 Bb6 10.h3",
        "i": "Keep the Italian bishop with Bb5+–Ba4–Bc2; Black's queenside pawns become targets for a4 later.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Preserve the strong light-squared bishop and prepare Re1 + Nbd2.",
          "b": "Strike Black's overextended queenside with a4 (undermining b5) and prepare d4.",
          "r": "Play Re1 and Nbd2-f1-g3 while Black's knight on a5 struggles to rejoin the game.",
          "w": "Don't let Black trade off your strong c2 bishop without gaining a structural target.",
          "a": [
            "g:a2-a4",
            "b:f1-e1",
            "b:b1-d2",
            "r:b5",
            "r:a5"
          ]
        }
      },
      {
        "id": "it_pianissimo_6be6",
        "n": "Pianissimo 6...Be6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O Be6 7.Bxe6 fxe6 8.b4 Bb6 9.a4 a6 10.Nbd2",
        "i": "Trade Bxe6 fxe6 and immediately claim queenside space with b4 + a4 while targeting e6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open f-file",
          "g": "Queenside expansion and pressure against Black's doubled e-pawns.",
          "b": "Push d4 in the center or a5 to cramp Black's b6 bishop.",
          "r": "Hop Nd2-c4 to attack the b6 bishop and target e5/d6, then bring Re1 and Be3.",
          "w": "Black will castle and use the half-open f-file; keep f2 defended and avoid weakening g3.",
          "a": [
            "b:d2-c4",
            "g:d3-d4",
            "r:e6"
          ]
        }
      },
      {
        "id": "it_5d5",
        "n": "Immediate 5...d5?!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d5 6.exd5 Nxd5 7.O-O O-O 8.Re1",
        "i": "Capture exd5, castle, and target e5 with Re1—transposing into your favorable ...d5 break line.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Pressure e5 along the open e-file with easy development.",
          "b": "Push b4 to drive the c5 bishop away or prepare d4 once developed.",
          "r": "Develop Nbd2-e4 (eyeing c5) and keep Re1 hammering e5.",
          "w": "Watch out for ...Bg4 pinning f3—meet it calmly with h3 and Nbd2.",
          "a": [
            "b:b1-d2",
            "g:b2-b4",
            "r:e5"
          ]
        }
      },
      {
        "id": "it_4f5",
        "n": "4...f5?! (Delayed Rousseau)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 f5 5.d3 Nf6 6.O-O d6 7.Nbd2",
        "i": "Stay calm with 5.d3, O-O, and Nbd2—identical philosophy to 3...f5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Solid development while Black's king sits on a weakened diagonal.",
          "b": "Expand with b4 to gain queenside space or strike d4 once your rook reaches e1.",
          "r": "Put Re1 on the e-file and route Nd2-f1-g3 (or b4 + Qb3 eyeing the a2-g8 diagonal).",
          "w": "Keep e4 overprotected and watch for ...f4 or ...fxe4 tactics before pushing d4.",
          "a": [
            "b:f1-e1",
            "g:b2-b4",
            "r:f7"
          ]
        }
      },
      {
        "id": "it_2k_be7_7bg4",
        "n": "Two Knights 4...Be7 7...Bg4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Be7 5.O-O O-O 6.Re1 d6 7.c3 Bg4 8.h3 Bh5 9.Nbd2",
        "i": "Meet the pin with h3 and Nbd2, routing Nf1–Ng3 to drive the bishop back.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Standard Pianissimo kingside regrouping and d4 prep.",
          "b": "Prepare the d4 central break once Nf1-g3 unpins your queen.",
          "r": "Complete Nd2-f1-g3 to push Bh5 back to g6, then develop Be3/Bb3.",
          "w": "Watch for ...Na5 chasing your c4 bishop—step Bb5/Ba4/Bc2 if needed.",
          "a": [
            "b:d2-f1",
            "b:f1-g3",
            "g:d3-d4",
            "r:h5"
          ]
        }
      },
      {
        "id": "it_2k_d5_7f6",
        "n": "Two Knights 4...d5 7...f6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d5 5.exd5 Nxd5 6.O-O Be7 7.Re1 f6 8.d4 exd4 9.Nxd4 O-O 10.Nxc6 bxc6 11.Nc3",
        "i": "If Black defends e5 with ...f6, rip open the center immediately with d4 before their king is safe, then pile onto d5 with Nc3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Shatter Black's queenside structure and dominate the open e-file.",
          "b": "Target the pinned d5 knight and weak c6/c7 pawns down the open files.",
          "r": "Develop Bf4/Be3, double rooks on the d- and e-files, and press on d5 and c6.",
          "w": "Don't trade off your active Bc4 needlessly—keep the a2-g8 pin working against Black's king.",
          "a": [
            "b:c1-f4",
            "b:c3-d5",
            "r:c6",
            "r:e7"
          ]
        }
      },
      {
        "id": "it_2k_d5_7qd6",
        "n": "Two Knights 4...d5 7...Qd6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d5 5.exd5 Nxd5 6.O-O Be7 7.Re1 Qd6 8.Nbd2 O-O 9.Ne4 Qd8 10.Bb5",
        "i": "Develop Nbd2–e4 with tempo on the queen, then target e5 via Bb5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Active pieces and relentless pressure on Black's e5 pawn.",
          "b": "Win e5 or force structural concessions after Bxc6 bxc6 Nxe5.",
          "r": "Keep Re1 and Nf3 trained on e5, with Bd2/c4 ready to claim space.",
          "w": "Watch out for ...Bg4 or ...Nd4 counterplay—keep e4 and c2 secure.",
          "a": [
            "b:b5-c6",
            "b:f3-e5",
            "r:e5"
          ]
        }
      },
      {
        "id": "it_2k_d5_6bg4",
        "n": "Two Knights 4...d5 6...Bg4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d5 5.exd5 Nxd5 6.O-O Bg4 7.h3 Bh5 8.Re1 Be7 9.g4 Bg6 10.Nxe5",
        "i": "Question the bishop with h3 and Re1; if Black stays pinned, g4 + Nxe5 wins e5 cleanly.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Punish Blunder",
          "g": "Win the e5 pawn while Black's king is still stuck in the center.",
          "b": "Consolidate the extra pawn and challenge the d5 knight with Nc3.",
          "r": "Recapture Rxe5 if Black trades on e5, develop Nc3 and Qf3/Bd2, and coordinate quickly.",
          "w": "Since you pushed g4, keep your kingside dark squares covered and finish queenside development fast.",
          "a": [
            "b:b1-c3",
            "b:e1-e5",
            "r:e5"
          ]
        }
      },
      {
        "id": "it_2k_d6_5g6",
        "n": "Two Knights 4...d6 5...g6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d6 5.c3 g6 6.O-O Bg7 7.Re1 O-O 8.Nbd2",
        "i": "Same plan as 4...h6: castle, play Re1 and Nbd2, and claim the center with d4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Broad d4+e4 center against Black's fianchetto.",
          "b": "Push d4 to claim the center and blunt Black's g7 bishop.",
          "r": "Play h3 (stopping ...Bg4), complete Nf1-g3, and develop Be3.",
          "w": "Black wants ...Na5 to trade your c4 bishop or ...d5 to free the g7 diagonal.",
          "a": [
            "g:d3-d4",
            "b:h2-h3",
            "r:d4",
            "r:e4"
          ]
        }
      },
      {
        "id": "it_2k_d6_5na5",
        "n": "Two Knights 4...d6 5...Na5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d6 5.c3 Na5 6.Bb5+ c6 7.Ba4 b5 8.Bc2",
        "i": "Step Bb5+–Ba4–Bc2 to preserve your Italian bishop while Black's knight sits offside on a5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Keep the light-squared bishop and build with O-O, Re1, and d4.",
          "b": "Play d4 in the center and a4 later to challenge Black's pushed queenside pawns.",
          "r": "Castle kingside, put Re1 on the e-file, and route Nbd2-f1-g3.",
          "w": "Black's ...b5 gains queenside space, so don't let ...c5 come for free without countering in the center.",
          "a": [
            "g:e1-g1",
            "g:d3-d4",
            "r:a5"
          ]
        }
      },
      {
        "id": "it_2k_d6_5bg4",
        "n": "Two Knights 4...d6 5...Bg4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d6 5.c3 Bg4 6.h3 Bh5 7.Nbd2 Be7 8.O-O O-O 9.Re1",
        "i": "Stay solid with h3, Nbd2, O-O, and Re1—unpinning naturally with Nf1–Ng3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Classic Pianissimo knight tour to kick the h5 bishop.",
          "b": "Prepare d4 once Nf1-g3 breaks the pin cleanly.",
          "r": "Route Nd2-f1-g3 to question Bh5 and keep Bb3/Bb5 ready against ...Na5.",
          "w": "Avoid playing g4 prematurely before Nf1-g3 is ready.",
          "a": [
            "b:d2-f1",
            "b:f1-g3",
            "r:h5"
          ]
        }
      },
      {
        "id": "it_hungarian_exd4",
        "n": "Hungarian 4...exd4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Be7 4.d4 exd4 5.Nxd4 Nf6 6.Nc3 O-O 7.O-O",
        "i": "Recapture cleanly with Nxd4, develop Nc3, and castle with a comfortable space advantage.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Active pieces and easy kingside/central play against Black's passive bishop.",
          "b": "Consider f4 or Re1 + e5 if Black plays passively without ...d5.",
          "r": "Bring Re1 and Bf4 (or Be3), place Qd2/Qf3 actively, and keep central control.",
          "w": "Watch for ...Nxe4 Nxe4 ...d5 fork tricks—protect e4 with Re1 first.",
          "a": [
            "b:f1-e1",
            "b:c1-f4",
            "r:d4",
            "r:e4"
          ]
        }
      },
      {
        "id": "it_3d6_bg4_h3",
        "n": "Semi-Italian 3...d6 4.c3 Bg4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Bg4 5.h3 Bh5 6.d3 Nf6 7.Nbd2 Be7 8.O-O",
        "i": "Against the early pin, stay calm with h3, d3, and Nbd2—heading into a favorable Pianissimo where Black's bishop is sidelined.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Unpin with Re1–Nf1–Ng3 and pressure the kingside.",
          "b": "Prepare d4 once your knight reaches g3 and Re1 supports e4.",
          "r": "Continue Re1 and Nd2-f1-g3 to kick the h5 bishop and seize f5.",
          "w": "Black may try ...Na5 to trade your c4 bishop—keep Bb5/Ba4/Bc2 ready.",
          "a": [
            "b:f1-e1",
            "b:d2-f1",
            "b:f1-g3",
            "r:h5"
          ]
        }
      },
      {
        "id": "it_3d6_nf6",
        "n": "Semi-Italian 3...d6 4.c3 Nf6 (→ Two Knights)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Nf6 5.d3 Be7 6.O-O O-O 7.Re1",
        "i": "Transposes straight into your Two Knights 4.d3 d6 Pianissimo shell.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Keep the Italian bishop and prepare Nbd2 + d4.",
          "b": "Expand in the center with d4 once Nbd2 and h3 are in place.",
          "r": "Step Bb5 if Black plays ...Na5, and route Nbd2-f1-g3.",
          "w": "Black wants ...Na5 to hunt c4 or ...Be6 to simplify—preserve your bishop pair.",
          "a": [
            "b:b1-d2",
            "g:d3-d4",
            "r:e5"
          ]
        }
      },
      {
        "id": "it_3d6_be6",
        "n": "Semi-Italian 3...d6 4.c3 Be6",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Be6 5.Bxe6 fxe6 6.Qb3 Qc8 7.d4",
        "i": "Trade on e6, hit b7 and e6 immediately with Qb3, then strike in the center with d4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open f-file",
          "g": "Target Black's doubled e-pawns and awkward queen placement.",
          "b": "Open the center with d4-d5 or dxe5 to expose Black's uncastled king and weak e6 pawn.",
          "r": "Develop Be3, Nbd2, and O-O (or O-O-O), keeping Qb3 hammering b7 and e6.",
          "w": "Check ...Na5 harassing Qb3 if you delay castling—retreat Qa4+ or Qc2 cleanly.",
          "a": [
            "b:c1-e3",
            "b:b1-d2",
            "r:e6",
            "r:b7"
          ]
        }
      },
      {
        "id": "it_3g6_dxc3",
        "n": "3...g6 5...dxc3 (Accepted)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 g6 4.d4 exd4 5.c3 dxc3 6.Nxc3 Bg7 7.O-O Nge7 8.Bg5",
        "i": "Recapture with Nxc3, castle, and pin the knight with Bg5 for a crushing lead in development.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Dominate the dark squares and d5 outpost.",
          "b": "Plant Nd5 to pile onto e7 and f6, or launch Qd2 + Bh6 to trade Black's g7 defender.",
          "r": "Hop Nc3-d5, connect rooks via Qd2, and seize the d- and e-files.",
          "w": "If Black tries ...h6, step Bh4 or Be3 and keep the d5 outpost locked down.",
          "a": [
            "b:c3-d5",
            "b:d1-d2",
            "r:d5",
            "r:f6"
          ]
        }
      },
      {
        "id": "it_rousseau_fxe4_oo",
        "n": "Rousseau 4...fxe4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 f5 4.d3 fxe4 5.dxe4 Nf6 6.O-O Bc5 7.Nc3 d6 8.Bg5",
        "i": "Recapture dxe4 and castle calmly (6...Nxe4?? loses to 7.Qd5!), then pin the knight with Bg5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open f-file",
          "g": "Control the d5 square and exploit Black's weakened kingside diagonal.",
          "b": "Jump Nd5 to pile pressure onto the pinned f6 knight and Black's exposed king.",
          "r": "Keep Bc4 slicing the a2-g8 diagonal, use Nc3-d5, and bring Qd3/Rad1 into play.",
          "w": "Black wants ...Bg4 or ...Na5 to challenge your bishop; keep Nd5 and h3 ready.",
          "a": [
            "b:c3-d5",
            "b:g5-f6",
            "r:d5",
            "r:f7"
          ]
        }
      },
      {
        "id": "it_rousseau_bc5",
        "n": "Rousseau 4...Bc5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 f5 4.d3 Bc5 5.Nc3 Nf6 6.O-O d6 7.Bg5",
        "i": "Develop naturally with Nc3, O-O, and Bg5; Black's f5 thrust only weakens their king.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Pressure the pinned knight and fight for d5.",
          "b": "Jump Nd5 or capture exf5 if Black leaves the diagonal wide open.",
          "r": "Combine Bg5 + Nc3-d5 with Bc4 slicing a2-g8 so Black can never castle comfortably.",
          "w": "Watch for ...Na5 hunting Bc4 or ...f4 locking the center—meet ...Na5 with Bb3/Bb5+.",
          "a": [
            "b:c3-d5",
            "b:g5-f6",
            "r:d5",
            "r:f7"
          ]
        }
      },
      {
        "id": "it_3nd4_core",
        "n": "Blackburne Shilling 3...Nd4?!",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxd4 exd4 5.O-O d6 6.c3 dxc3 7.Nxc3 Nf6 8.d4",
        "i": "Never take e5 (4.Nxe5?? Qg5!); trade on d4, castle, and blast the center with c3 and d4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Huge central lead and rapid development against Black's wasted knight moves.",
          "b": "Push e5 or f4 once Bg5 and Re1 are deployed to overwhelm Black's uncastled king.",
          "r": "Develop Bg5, Re1, and Qb3 (hitting f7/b7) while Black lags far behind.",
          "w": "Keep your e4 pawn defended before pushing d5; never touch e5 on move 4.",
          "a": [
            "b:c1-g5",
            "b:f1-e1",
            "r:d4",
            "r:e4"
          ]
        }
      },
      {
        "id": "it_3h6",
        "n": "3...h6 (Anti-Ng5)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 h6 4.d4 exd4 5.Nxd4 Nf6 6.Nc3 Bb4 7.O-O",
        "i": "Punish the slow 3...h6 immediately with 4.d4 and active piece play.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Claim the center and lead in development while Black lags behind.",
          "b": "Meet ...Bxc3 bxc3 with e5 or Re1 + Ba3 to punish Black's weakened dark squares.",
          "r": "Bring Re1 and Bf4 (or Nxc6 bxc6 e5) to seize open lines while Black spent a tempo on ...h6.",
          "w": "If Black takes ...Nxd4 Qxd4, you gain even more central tempo.",
          "a": [
            "b:f1-e1",
            "b:c1-f4",
            "r:e5"
          ]
        }
      }
    ]
  },
  {
    "id": "fl",
    "name": "Fried Liver",
    "side": "w",
    "lines": [
      {
        "id": "fl_main",
        "n": "5...Nxd5? Fried Liver",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7 Kxf7 7.Qf3+ Ke6 8.Nc3",
        "i": "Classic f7 sac forcing ...Ke6; pile onto the pinned d5 knight.",
        "k": "p",
        "leg": "fl0",
        "p": {
          "st": "King Hunt",
          "g": "Black's king is stranded in the middle of the board on e6 and d5 is pinned.",
          "b": "Blast the center open with d4! Opening files toward an exposed king is always lethal.",
          "r": "Castle O-O, swing Re1 (or Rd1), and bring Bf4/Bg5 to overwhelm the e6 king.",
          "w": "Black will defend d5 with ...Nb4 or ...Ne7—don't rush to win the knight back; keep developing with tempo.",
          "a": [
            "g:d2-d4",
            "b:e1-g1",
            "r:d5",
            "r:e6"
          ]
        },
        "t": "trap"
      },
      {
        "id": "fl_polerio",
        "n": "5...Na5! (Polerio)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6 9.Nf3 e4 10.Ne5 Bd6 11.d4 exd3 12.Nxd3",
        "i": "Black's best defense. Keep the extra pawn cleanly after 11.d4 exd3 12.Nxd3.",
        "k": "",
        "leg": "fl1",
        "p": {
          "st": "Space Edge",
          "g": "You are a clean pawn up with a healthy structure, while Black has active pieces as compensation.",
          "b": "Play c4 or b3 later to solidify your queenside and blunt Black's bishops.",
          "r": "Castle O-O immediately, develop Nc3/Nd2 and Bf4/Be3, and trade off Black's active pieces.",
          "w": "Black wants ...Qc7, ...O-O, and a kingside attack—don't get greedy; trade pieces to reach a winning endgame.",
          "a": [
            "b:e1-g1",
            "b:b1-c3",
            "r:c6",
            "r:a5"
          ]
        },
        "t": "core"
      },
      {
        "id": "fl_traxler",
        "n": "4...Bc5 (Traxler)",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 Bc5 5.Bxf7+ Ke7 6.Bd5",
        "i": "Take with Bxf7+ (not Nxf7?!) to stay a calm pawn up while denying Black's king castling.",
        "k": "",
        "leg": "fl2",
        "p": {
          "st": "Space Edge",
          "g": "Clean extra pawn and Black's king is stuck on e7, with zero Traxler chaos.",
          "b": "Build a solid center with c3 + d4 once your king is castled.",
          "r": "Castle O-O, tuck Nf3 back if kicked by ...h6, and develop d3/Nc3 + Be3.",
          "w": "Black wants ...Rf8, ...d6, and ...Qe8–g6 to attack your kingside—keep it boring and trade pieces.",
          "a": [
            "g:c2-c3",
            "b:e1-g1",
            "r:e7",
            "r:f8"
          ]
        },
        "t": "core"
      },
      {
        "id": "fl_ncb4",
        "n": "Fried Liver 8...Ncb4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7 Kxf7 7.Qf3+ Ke6 8.Nc3 Ncb4 9.O-O c6 10.d4 Kd7 11.a3 Nxc3 12.axb4 Nd5 13.Bxd5",
        "i": "Blast the center open with d4 against ...Ncb4. Stockfish: ~+1.3 White.",
        "k": "p",
        "leg": "fl3",
        "p": {
          "st": "King Hunt",
          "g": "Black's king is exposed on d7, the center is blown wide open, and your rooks are ready to invade.",
          "b": "Keep opening lines with dxe5 and c4 to tear away the remaining cover around d7.",
          "r": "Bring Rd1 and Re1 onto the central files and keep the queen active on f7/f5.",
          "w": "Black wants ...Kc7 and ...Bxb4 to escape—keep checking and hitting loose pieces.",
          "a": [
            "g:d4-e5",
            "b:f1-d1",
            "r:d7",
            "r:d5"
          ]
        },
        "t": "trap"
      },
      {
        "id": "fl_polerio_qc7",
        "n": "Polerio 10...Qc7",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6 9.Nf3 e4 10.Ne5 Qc7 11.d4 exd3 12.Nxd3 Bd6 13.h3 O-O 14.O-O",
        "i": "Same Polerio extra-pawn structure with h3 stopping ...Ng4.",
        "k": "",
        "leg": "fl4",
        "p": {
          "st": "Space Edge",
          "g": "Extra pawn, castled king, and Black has an isolated c6 pawn and offside a5 knight.",
          "b": "Play b3 + Bb2 or c4 to fight for the long diagonal and clamp down on d5.",
          "r": "Develop Nc3, Bf3/Be3, and bring Re1 to neutralize Black's activity.",
          "w": "Black wants ...Rb8, ...Rd8, and ...c5–c4 to activate their pieces—stay solid and trade down.",
          "a": [
            "b:b1-c3",
            "g:b2-b3",
            "r:c6",
            "r:a5"
          ]
        },
        "t": "core"
      },
      {
        "id": "fl_polerio_bd7",
        "n": "Polerio 6...Bd7",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Na5 6.Bb5+ Bd7 7.Qe2 Be7 8.Nc3 O-O 9.O-O",
        "i": "Keep the d5 pawn with Qe2 pinning d7, then develop and castle.",
        "k": "",
        "leg": "fl5",
        "p": {
          "st": "Space Edge",
          "g": "You are a full pawn up and already castled; Black's a5 knight is awkward.",
          "b": "Play d3 (or d4 once coordinated) to solidify your extra pawn and open lines for Bc1.",
          "r": "Trade on d7 if Black insists, bring Nge4 or Re1, and simplify toward a winning endgame.",
          "w": "Black wants ...Nxd5 or ...Bxb5 followed by ...c6 to win back the pawn—defend d5 cleanly.",
          "a": [
            "g:d2-d3",
            "b:f1-e1",
            "r:e5",
            "r:a5"
          ]
        },
        "t": "core"
      },
      {
        "id": "fl_fritz",
        "n": "Fritz 5...Nd4",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nd4 6.c3 b5 7.Bf1 Nxd5 8.cxd4 Qxg5 9.Bxb5+ Kd8 10.Qf3",
        "i": "Forced tactical sequence leaving Black's king on d8; Qf3 hits d5 and f7. Stockfish: equal.",
        "k": "",
        "leg": "fl6",
        "p": {
          "st": "Open Center",
          "g": "Wild, sharp position where Black's king cannot castle but Black has active pieces.",
          "b": "Keep lines open; avoid grabbing greedy pawns if it lets Black's rooks and bishops swarm you.",
          "r": "Castle O-O immediately, bring Nc3 to challenge d5, and connect rooks on e1/d1.",
          "w": "Black wants ...Bb7 (discovering attacks on your queen and g2)—get your king castled and watch the a8–h1 diagonal!",
          "a": [
            "b:e1-g1",
            "b:b1-c3",
            "r:d5",
            "r:d8"
          ]
        },
        "t": "core"
      },
      {
        "id": "fl_ulvestad",
        "n": "Ulvestad 5...b5",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 b5 6.Bf1 Nd4 7.c3 Nxd5 8.cxd4 Qxg5 9.Bxb5+ Kd8 10.Qf3",
        "i": "Retreat 6.Bf1! and transpose directly into the Fritz line.",
        "k": "",
        "leg": "fl7",
        "p": {
          "st": "Open Center",
          "g": "Identical sharp tabiya to the Fritz: Black's king is on d8 and your Qf3 hits d5 + f7.",
          "b": "Focus on rapid piece development rather than slow pawn moves.",
          "r": "Castle O-O, develop Nc3, and put Re1 on the e-file to punish the uncastled king.",
          "w": "Watch out for ...Bb7 x-raying g2 and your queen on f3.",
          "a": [
            "b:e1-g1",
            "b:b1-c3",
            "r:d5",
            "r:d8"
          ]
        },
        "t": "core"
      },
      {
        "id": "fl_traxler_rf8",
        "n": "Traxler 6...Rf8",
        "m": "1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 Bc5 5.Bxf7+ Ke7 6.Bd5 d6 7.c3 Rf8 8.O-O",
        "i": "Clean pawn up, safely castled against Black's ...Rf8 buildup. Stockfish: ~+0.8 White.",
        "k": "",
        "leg": "fl8",
        "p": {
          "st": "Space Edge",
          "g": "You are a pawn up with a safe king while Black's king sits awkwardly on e7.",
          "b": "Strike in the center with d4 to open lines against Black's uncastled king.",
          "r": "Develop Nd2 (or Na3), tuck Ng5 back to f3 if kicked by ...h6, and trade pieces.",
          "w": "Black wants ...Bg4, ...Qe8–h5, or ...Nxd5 to stir up kingside tactics—keep f2 guarded.",
          "a": [
            "g:d2-d4",
            "b:b1-d2",
            "r:e7",
            "r:f8"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "pe",
    "name": "Petrov / Stafford",
    "side": "w",
    "lines": [
      {
        "id": "ot_petrov_main",
        "n": "Petrov main 5.Nc3",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.Nc3 Nxc3 6.dxc3 Be7 7.Be3 O-O 8.Qd2 Nd7 9.O-O-O",
        "i": "Most dangerous anti-Petrov plan: castle long and launch a kingside pawn storm.",
        "k": "",
        "leg": "ot5",
        "p": {
          "st": "Opposite Castling",
          "g": "Opposite-side castling where your open d-file and rapid kingside attack give you the initiative.",
          "b": "Storm with h4–h5 and g4–g5 (after Bd3/Bc4) to rip open Black's castled king.",
          "r": "Develop Bd3 (aiming at h7), bring Rhe1/Rdg1, and avoid trading queens while attacking.",
          "w": "Black wants ...Ne5 to trade pieces and ...c6 + ...b5 on your king—keep queens on and push h4!",
          "a": [
            "g:h2-h4",
            "b:f1-d3",
            "r:h7",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_petrov_3nxe4",
        "n": "Petrov 3...Nxe4? trap",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nxe4 4.Qe2 Qe7 5.Qxe4 d6 6.d4 dxe5 7.dxe5",
        "i": "Punishes copycat 3...Nxe4? with 4.Qe2, staying a clean pawn up.",
        "k": "p",
        "leg": "ot6",
        "p": {
          "st": "Punish Blunder",
          "g": "You are a clean central pawn up with easy development and zero weaknesses.",
          "b": "Push f4 later only if safe; mostly focus on rapid piece development to protect e5.",
          "r": "Develop Nc3, Bf4/Bd2, Bc4, and O-O-O (or O-O). Trade queens if Black offers—your extra pawn wins.",
          "w": "Watch for ...Qb4+ checking you or ...Nc6 hitting e5—defend e5 with Bf4 or Bb5.",
          "a": [
            "b:b1-c3",
            "b:c1-f4",
            "r:e5"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ot_petrov_nf6",
        "n": "Petrov 4...Nf6?? Nc6+",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nxe4 4.Qe2 Nf6 5.Nc6+",
        "i": "Discovered check on e8 while the knight attacks d8—wins the queen on move 5!",
        "k": "p",
        "leg": "ot7",
        "p": {
          "st": "Punish Blunder",
          "g": "You win Black's queen for a knight and bishop—completely winning.",
          "b": "Keep the position simple; trade pieces and open lines for your queen.",
          "r": "Grab Nxd8, develop d4, Nc3, Bf4, and castle safely. Don't get sloppy with back-rank tricks.",
          "w": "Black will try desperate piece sacrifices—trade down every piece you can.",
          "a": [
            "b:c6-d8",
            "r:d8",
            "r:e8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ot_stafford",
        "n": "Stafford Gambit 3...Nc6",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5 6.Be2 h5 7.c3 Ng4 8.d4",
        "i": "Calm refutation of the Stafford: shut down ...Ng4 tricks and grab a huge center. Stockfish: ~+3.",
        "k": "",
        "leg": "ot8",
        "p": {
          "st": "Punish Blunder",
          "g": "You are a clean pawn up with a massive d4+e4 pawn center and Black's attack is dead.",
          "b": "Push h3 to kick the g4 knight (once f2 is safe) and e5 to roll the center forward.",
          "r": "Castle O-O, develop Nd2–f3 or Bf4, and trade off Black's active pieces.",
          "w": "Never take ...Ng4 carelessly if it lets ...Qh4+ hit f2/h2—just castle O-O and stay solid.",
          "a": [
            "g:h2-h3",
            "b:e1-g1",
            "r:c5",
            "r:g4"
          ]
        },
        "t": "core"
      },
      {
        "id": "pe_stafford_nxe4",
        "n": "Stafford 5...Nxe4?! 6.Qe2!",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Nxe4 6.Qe2 Qe7 7.dxe4",
        "i": "Punish greedy 5...Nxe4?! with 6.Qe2! pinning the knight to the king.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You are a full piece up with zero compensation for Black.",
          "b": "Develop Nc3, Bd2, and O-O-O (or O-O) and trade queens if Black offers.",
          "r": "Keep e4 defended, finish development, and simplify.",
          "w": "Watch for ...Bf5 or ...Bg4 pinning—just trade pieces.",
          "a": [
            "b:b1-c3",
            "b:c1-d2",
            "r:e4"
          ]
        },
        "t": "trap"
      },
      {
        "id": "pe_3qe7",
        "n": "3...Qe7?! (Queen sortie)",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 Qe7 4.d4 d6 5.Nf3 Qxe4+ 6.Be2 Bf5 7.c4",
        "i": "Off-engine 3...Qe7?! wastes queen tempi; grab space with c4 and Nc3.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "You gain huge development tempi chasing Black’s exposed queen.",
          "b": "Push d5 later to cramp Black’s pieces.",
          "r": "Play Nc3, O-O, Re1, and Nh4/Bd3 to harass the queen and f5 bishop.",
          "w": "Watch c2 against ...Bf5—defend c2 with Na3 or Qb3/Bd3 if needed (7.c4 already prevents ...Qxc2!).",
          "a": [
            "b:b1-c3",
            "b:f1-e1",
            "r:e4"
          ]
        },
        "t": "extra"
      },
      {
        "id": "pe_5bf5",
        "n": "Blunder 5...Bf5?! 6.Qe2!",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.Nc3 Bf5 6.Qe2 Qe7 7.Nd5",
        "i": "Off-engine 5...Bf5?! walks into 6.Qe2! pinning e4 and 7.Nd5 hitting c7 and e7.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You win material or completely wreck Black’s coordination on move 7.",
          "b": "Play d3 next to win the pinned e4 knight if Black defends e7.",
          "r": "Grab Nxc7+ or d3, then castle long or short with a winning game.",
          "w": "Check 7...Qd7 8.d3 winning the pinned knight.",
          "a": [
            "b:d2-d3",
            "b:d5-c7",
            "r:e4",
            "r:c7"
          ]
        },
        "t": "trap"
      },
      {
        "id": "pe_6nc6",
        "n": "Petrov 6...Nc6",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.Nc3 Nxc3 6.dxc3 Nc6 7.Be3 Be7 8.Qd2 Be6 9.O-O-O",
        "i": "Same 5.Nc3 + O-O-O plan against 6...Nc6: develop Be3, Qd2, and castle long.",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Opposite-side castling with an open d-file and fast kingside pawn storm.",
          "b": "Launch h4–h5 and g4–g5 (after Bd3) to attack Black's castled king.",
          "r": "Develop Bd3, Rhe1, and keep queens on.",
          "w": "Black wants ...Bf6 and ...Ne5 to trade pieces—push h4 fast.",
          "a": [
            "g:h2-h4",
            "b:f1-d3",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "pe_5nf6",
        "n": "Petrov 5...Nf6 (retreat)",
        "m": "1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.Nc3 Nf6 6.d4 Be7 7.Bd3 O-O 8.O-O",
        "i": "When Black retreats 5...Nf6 instead of trading on c3, claim the center with d4 and develop smoothly.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Lead in development and central control after Black wasted two knight moves.",
          "b": "Push c4 or h3 + Re1 to build central pressure.",
          "r": "Develop Re1, Bg5/Bf4, and Qd2.",
          "w": "Black wants ...Bg4 or ...c5—play h3 to prevent ...Bg4.",
          "a": [
            "b:f1-e1",
            "g:h2-h3",
            "r:e5"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "ph",
    "name": "Philidor",
    "side": "w",
    "lines": [
      {
        "id": "ot_phil_3d4_exd4",
        "n": "Philidor 3.d4 exd4 (O-O-O)",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Be7 6.Bf4 O-O 7.Qd2 Nc6 8.O-O-O",
        "i": "Sharp 3.d4! main line: Bf4 + Qd2 + O-O-O sets up a fierce kingside attack.",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Opposite-side castling with a huge central space edge and rapid kingside pawn storm.",
          "b": "Launch f3 + g4 + h4–h5 to rip open Black's castled king.",
          "r": "Keep Bc4/Bb5 flexible, avoid trading queens, and double rooks on the d- or g-file.",
          "w": "Black wants ...Nxd4 Qxd4 and ...Be6 + ...c5—push f3 + g4 fast and keep your queen active.",
          "a": [
            "g:f2-f3",
            "g:g2-g4",
            "r:g7",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_phil_3d4_nf6",
        "n": "Philidor 3.d4 Nf6 (Hanham)",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 Nf6 4.Nc3 Nbd7 5.Bc4 Be7 6.O-O O-O 7.Re1 c6 8.a4",
        "i": "Classical Hanham squeeze: a4 stops ...b5 and locks Black into a cramped position.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Clean central space advantage with harmonious pieces while Black is cramped behind e5/d6.",
          "b": "Play h3 (stopping ...Bg4), then b3 + Bb2 or dxe5 dxe5 + Nh4–f5.",
          "r": "Develop h3, Be3 (or b3+Bb2), Qd2/Qe2, and route Nh4–f5 once the center clarifies.",
          "w": "Black wants ...b5 (stopped by a4!) or ...exd4 Nxd4 Ne5—drop Bc4 to b3/a2 if kicked.",
          "a": [
            "g:h2-h3",
            "b:c1-e3",
            "r:d6",
            "r:f5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_phil_3d4_bg4",
        "n": "Philidor 3.d4 Bg4 4.dxe5 (Qb3!)",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3",
        "i": "Punishes early 3...Bg4 with 4.dxe5 and the classic 7.Qb3 fork on f7 and b7!",
        "k": "",
        "p": {
          "st": "Punish Blunder",
          "g": "You have the bishop pair, open d-file, and immediate double attack on f7 and b7.",
          "b": "No slow pawn breaks needed—grab b7 (or force passive ...Qd7/...Qe7) and flood the open files.",
          "r": "Develop Nc3, Bg5/Be3, and O-O-O to dominate the d-file while Black scrambles to save pawns.",
          "w": "If Black plays 7...Qd7, check before taking b7 (8.Qxb7 Qc6 9.Bb5 pins the queen!).",
          "a": [
            "b:b3-b7",
            "b:b3-f7",
            "r:b7",
            "r:f7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_phil_3d4_f5",
        "n": "Philidor 3.d4 f5? 4.Bc4!",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 f5 4.Bc4 fxe4 5.Nxe5 d5 6.Qh5+ g6 7.Nxg6 Nf6 8.Qe5+",
        "i": "Crushes the Philidor Countergambit (3...f5?) with 4.Bc4! and Nxe5/Qh5+ tactics.",
        "k": "p",
        "p": {
          "st": "King Hunt",
          "g": "Black's kingside is completely shattered and their king is trapped in the center.",
          "b": "Focus on forcing checks and captures rather than pawn breaks.",
          "r": "Take Qxh8 or Nxh8 next, castle O-O, and bring Nc3 + Bg5 to finish the uncastled king.",
          "w": "Watch your c4 bishop on d5—after 8...Be7 9.Nxe7 Qxe7 10.Qxe7+ Kxe7 11.Be2 you are a clean pawn+ up with a winning endgame.",
          "a": [
            "b:g6-h8",
            "b:e5-h8",
            "r:e8",
            "r:h8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ph_g6",
        "n": "3.d4 exd4 4...g6 (Fianchetto)",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 exd4 4.Nxd4 g6 5.Nc3 Bg7 6.Be3 Nf6 7.Qd2 O-O 8.O-O-O",
        "i": "Against the fianchetto Philidor, set up Be3 + Qd2 + O-O-O and attack g7!",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Opposite-side castling with a straightforward kingside attack.",
          "b": "Push f3, h4–h5, and Bh6 to trade off Black’s g7 bishop.",
          "r": "Put Rhe1 on the e-file and launch h4–h5.",
          "w": "Black wants ...Nc6 or ...Re8 + ...c6—keep f3 solid and attack fast.",
          "a": [
            "g:h2-h4",
            "b:e3-h6",
            "r:g7"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ph_3nc6",
        "n": "3.d4 Nc6?! (Bb5!)",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 Nc6 4.Bb5 Bd7 5.Nc3 Nf6 6.Bxc6 Bxc6 7.Qd3",
        "i": "Pin with Bb5, trade on c6 to saddle Black with passive pawns, and defend e4 with Qd3.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a big central space edge and Black’s c6 bishop is clumsy.",
          "b": "Push d5 (if allowed) or f4 to open lines.",
          "r": "Castle O-O-O (or O-O), bring Bg5/Be3, and double rooks on the d-file.",
          "w": "Black wants ...exd4 Nxd4 Bd7—keep central tension with Qd3.",
          "a": [
            "b:c1-g5",
            "b:e1-c1",
            "r:e5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ph_nd7_trap",
        "n": "Blunder 3...Nd7?! 6...dxe5? Ng5!",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 Nd7 4.Bc4 c6 5.O-O Be7 6.dxe5 dxe5 7.Ng5",
        "i": "Classic Philidor blunder: 6...dxe5? (instead of ...Nxe5) runs into 7.Ng5! hitting f7.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You win f7 or force ...Bxg5 Bxg5 Qxg5 leaving Black’s dark squares in ruins.",
          "b": "Push f4 after Ng5/Qh5 to blast open the f-file.",
          "r": "Target f7 with Ng5 + Qh5/Bxf7+.",
          "w": "Check 7...Nh6 8.Ne6! fxe6 9.Bxh6 winning.",
          "a": [
            "b:g5-f7",
            "b:c4-f7",
            "r:f7"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ph_4nf6_g6",
        "n": "4...Nf6 5...g6 (→ fianchetto)",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.Qd2 O-O 8.O-O-O",
        "i": "Transposes directly into your Be3 + Qd2 + O-O-O anti-fianchetto Philidor attack.",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Opposite-side castling with a direct kingside attack against Black's fianchetto.",
          "b": "Push f3, h4–h5, and Bh6 to trade off Black's g7 bishop.",
          "r": "Put Rhe1 on the e-file and launch h4–h5.",
          "w": "Black wants ...Nc6 and ...Re8—keep f3 solid and attack fast.",
          "a": [
            "g:h2-h4",
            "b:e3-h6",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ph_4bd7_ooo",
        "n": "Philidor 3...exd4 4.Nxd4 Bd7 (O-O-O)",
        "m": "1.e4 e5 2.Nf3 d6 3.d4 exd4 4.Nxd4 Bd7 5.Nc3 Nf6 6.f3 Be7 7.Bf4 Nc6 8.Qd2 Nxd4 9.Qxd4 O-O 10.O-O-O",
        "i": "Philidor 3...exd4 4.Nxd4 Bd7 (O-O-O)",
        "k": "",
        "t": "core"
      }
    ]
  },
  {
    "id": "ot",
    "name": "e4 e5 Gambits",
    "side": "w",
    "lines": [
      {
        "id": "ot_elephant",
        "n": "Elephant Gambit 2...d5",
        "m": "1.e4 e5 2.Nf3 d5 3.exd5 Bd6 4.Nc3 Nf6 5.Bb5+ c6 6.dxc6 bxc6 7.Bc4",
        "i": "Accept the pawn, disrupt Black with Bb5+, and keep a clean extra pawn.",
        "k": "",
        "leg": "ot9",
        "p": {
          "st": "Space Edge",
          "g": "Clean extra pawn and Black's queenside pawns are isolated on a7 and c6.",
          "b": "Push d3 (or d4 after O-O) to open lines for Bc1 and challenge Black's e5 pawn.",
          "r": "Castle O-O, bring Re1 + Bg5/Be3, and trade pieces to convert the extra pawn.",
          "w": "Black wants ...e4 and ...O-O with a kingside attack—meet ...e4 with Ng5 or Nd4 calmly.",
          "a": [
            "g:d2-d3",
            "b:e1-g1",
            "r:c6",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_damiano_fxe5",
        "n": "Damiano 2...f6? 3.Nxe5!",
        "m": "1.e4 e5 2.Nf3 f6 3.Nxe5 fxe5 4.Qh5+ Ke7 5.Qxe5+ Kf7 6.Bc4+ d5 7.Bxd5+ Kg6 8.h4",
        "i": "Crushing knight sac; 8.h4 threatens h5+ and mate in a few moves.",
        "k": "p",
        "leg": "ot10",
        "p": {
          "st": "King Hunt",
          "g": "Black's king is on g6 in the open with h5+ and Qg3/d4 coming next.",
          "b": "Push h5+ and d4 to open the c1 bishop directly onto Black's king.",
          "r": "Bring d4, Qg3+, and Nc3/Bf4 into the hunt—every check leads straight to checkmate.",
          "w": "Watch for ...Bd6 hitting your queen—just sidestep with Qg5+ or check with h5+ first.",
          "a": [
            "g:h4-h5",
            "g:d2-d4",
            "r:g6"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ot_damiano_qe7",
        "n": "Damiano 3...Qe7",
        "m": "1.e4 e5 2.Nf3 f6 3.Nxe5 Qe7 4.Nf3 Qxe4+ 5.Be2",
        "i": "Black's best try; block with Be2 and develop with huge tempo on the queen.",
        "k": "",
        "leg": "ot11",
        "p": {
          "st": "Open Center",
          "g": "Material is equal, but Black's queen is exposed on e4 and ...f6 weakened their kingside.",
          "b": "Push d4 and c4 to claim the full center with tempo.",
          "r": "Castle O-O, play Re1 and Nc3 kicking the queen around, and open lines against e8.",
          "w": "Avoid blundering the e2 bishop or g2 pawn—castle first and then unleash Re1.",
          "a": [
            "b:e1-g1",
            "g:d2-d4",
            "b:b1-c3",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_latvian",
        "n": "Latvian Gambit 2...f5",
        "m": "1.e4 e5 2.Nf3 f5 3.Nxe5 Qf6 4.d4 d6 5.Nc4 fxe4 6.Nc3",
        "i": "Take e5, grab the center with d4, and develop Nc3 targeting e4.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Black’s kingside is weakened by ...f5 and their queen is exposed on f6.",
          "b": "Play d5 or f3 to open lines against Black’s uncastled king.",
          "r": "Develop Be2, O-O, and Nxe4/Bf4 with huge tempo.",
          "w": "Watch ...Qg6 hitting g2—defend g2 with Ne3 or g3/Be2.",
          "a": [
            "b:c3-e4",
            "b:f1-e2",
            "r:e8"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ot_latvian_nc6",
        "n": "Latvian 3...Nc6? Qh5+!",
        "m": "1.e4 e5 2.Nf3 f5 3.Nxe5 Nc6 4.Qh5+ g6 5.Nxg6 Nf6 6.Qh3 hxg6 7.Qxh8",
        "i": "Punishes greedy 3...Nc6? with 4.Qh5+ and 7.Qxh8!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You won the h8 rook and wrecked Black’s kingside.",
          "b": "Push d3/Nc3 and castle cleanly.",
          "r": "Retreat Qh4/Qh3, develop Be2/Nc3, and trade queens.",
          "w": "Watch ...Qe7 pinning e4—defend e4 with Nc3 or d3.",
          "a": [
            "b:b1-c3",
            "b:f1-e2",
            "r:e8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ot_greco",
        "n": "Blunder 2...Qf6? Bxf7+!",
        "m": "1.e4 e5 2.Nf3 Qf6 3.Bc4 Qg6 4.O-O Qxe4 5.Bxf7+ Kxf7 6.Ng5+",
        "i": "Classic blitz trap against 2...Qf6? ...Qg6: 5.Bxf7+! Kxf7 6.Ng5+ forks king and queen!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You win Black’s queen on move 6!",
          "b": "Open lines with d4 and Nc3.",
          "r": "Take Qxe4, develop d4 + Nc3, and checkmate the exposed king.",
          "w": "Simple conversion—don’t hang pieces.",
          "a": [
            "b:g5-e4",
            "g:d2-d4",
            "r:e4"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ot_gunderam_2qe7",
        "n": "Gunderam 2...Qe7?! (full center)",
        "m": "1.e4 e5 2.Nf3 Qe7 3.Nc3 c6 4.Bc4 Nf6 5.O-O d6 6.d4",
        "i": "Black locked in their dark bishop with 2...Qe7?!; develop smoothly and claim the full center with d4.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a big lead in development and central space while Black's queen blocks their f8 bishop.",
          "b": "Push a4 (if Black plays ...b5) or Re1 and dxe5 to open lines.",
          "r": "Develop Re1, Bg5/Bf4, and Qd2/Qd3 to dominate the center.",
          "w": "Black wants ...Bg4 pinning Nf3—meet ...Bg4 with Be2 or h3.",
          "a": [
            "b:f1-e1",
            "b:c1-g5",
            "r:e7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_brazilian_2bd6",
        "n": "Brazilian 2...Bd6?! (blocks d-pawn)",
        "m": "1.e4 e5 2.Nf3 Bd6 3.Bc4 Nf6 4.d4 Nc6 5.O-O O-O 6.Re1",
        "i": "2...Bd6?! blocks Black's own d-pawn; build a dream center with Bc4, d4, O-O, and Re1.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Full classical center and huge piece activity while Black's c8 bishop is jailed behind d7.",
          "b": "Push dxe5 Nxe5 Nxe5 Bxe5 f4 to drive Black's pieces back with tempo.",
          "r": "Develop Nc3, Bg5/Bf4, and target the cramped kingside.",
          "w": "Black wants ...exd4 Nxd4 Be5—keep e4 protected with Re1 and Nc3.",
          "a": [
            "g:d4-e5",
            "b:b1-c3",
            "r:d6"
          ]
        },
        "t": "core"
      },
      {
        "id": "ot_elephant_e4",
        "n": "Elephant 3...e4",
        "m": "1.e4 e5 2.Nf3 d5 3.exd5 e4 4.Qe2 Nf6 5.d3 Be7 6.dxe4 O-O 7.Nc3",
        "i": "Pin the e4 pawn with 4.Qe2, win it with 5.d3, and hold a clean extra central pawn.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You are a clean central pawn up with easy development and zero weaknesses.",
          "b": "Keep the center solid; develop Bd2 and O-O-O (or O-O).",
          "r": "Play Bd2, O-O-O, and trade pieces to convert your extra pawn.",
          "w": "Black wants ...Re8 and ...Bb4—unpin cleanly with Bd2 + O-O-O.",
          "a": [
            "b:c1-d2",
            "b:e1-c1",
            "r:e4"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "ck",
    "name": "Caro-Kann",
    "side": "b",
    "lines": [
      {
        "id": "ck_adv_short",
        "n": "Advance – Short system",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 c5 6.Be3 cxd4 7.Nxd4 Ne7",
        "i": "Get Bf5 out before ...e6, strike with ...c5, and route ...Ne7 to c6 or g6.",
        "k": "",
        "leg": "ck0",
        "p": {
          "st": "French Chain",
          "g": "You solved your light bishop and already chipped away White's d4 base with ...c5.",
          "b": "Prepare ...f6 later if White overextends, or play ...Nbc6 + ...Nxd4 to pressure e5.",
          "r": "Route ...Ne7–c6 (or ...Ng6 to hit e5), put ...Be7, ...O-O, and ...Rc8 on the open c-file.",
          "w": "Watch out for c4 breaking the center or g4 trapping your f5 bishop—keep ...Bg6/...h6 ready.",
          "a": [
            "b:e7-c6",
            "b:a8-c8",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_adv_bayonet",
        "n": "Advance – Bayonet 5.g4",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nc3 e6 5.g4 Bg6 6.Nge2 c5 7.h4 h5 8.Nf4 Bh7",
        "i": "Meet g4–h4 calmly with ...h5 and ...Bh7 while counter-striking the center with ...c5.",
        "k": "",
        "leg": "ck1",
        "p": {
          "st": "French Chain",
          "g": "White's kingside pawns are horribly overextended; your bishop is safe on h7.",
          "b": "Keep pressuring d4 with ...cxd4 and ...Nc6; later ...f6 can blow up White's exposed king.",
          "r": "Put ...Nc6, ...Qb6 (or ...Qc7), ...Rc8, and ...Nge7–f5 (or ...cxd4) into play.",
          "w": "Watch for Nxh5 or g5—always keep h5 defended and don't castle kingside into an open g/h-file.",
          "a": [
            "g:c5-d4",
            "b:b8-c6",
            "r:d4",
            "r:g4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_adv_bd3",
        "n": "Advance – 4.Bd3",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 c5 7.dxc5 Bxc5 8.c4 Ne7",
        "i": "Trade light bishops, undermine d4 with ...c5, recapture ...Bxc5, and meet 8.c4 with solid ...Ne7 development.",
        "k": "",
        "leg": "ck2",
        "p": {
          "st": "French Chain",
          "g": "Smooth equality after trading off White's light-squared bishop and targeting e5 and d4.",
          "b": "Follow with ...Nbc6, ...O-O, and contest the d4/c4 squares while keeping e5 under watch.",
          "r": "Route ...Ne7 to g6 or c6 to pressure e5; place ...Rc8 on the open c-file.",
          "w": "Watch for cxd5 Nxd5 or Qb5+ tactics before castling — ...Ne7 shields c6 and prepares ...O-O.",
          "a": [
            "b:e7-c6",
            "b:e7-g6",
            "r:e5",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_classical",
        "n": "Classical 4...Bf5",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6 11.Bd2 Ngf6 12.O-O-O Be7",
        "i": "Rock-solid Classical setup: tuck Bh7, trade light bishops, develop smoothly.",
        "k": "",
        "leg": "ck3",
        "p": {
          "st": "Opposite Castling",
          "g": "Ultra-solid pawn structure with zero weaknesses; White's h5 pawn can become a target.",
          "b": "Break with ...c5 (after ...O-O or ...Qc7) to open lines against White's queenside king.",
          "r": "Play ...O-O, ...Qc7, ...Rfd8/...Rac8, and route knights to d5 or c4 after ...c5.",
          "w": "White wants Kb1, Ne4, and c4/g4—make sure your ...c5 break lands with full rook support.",
          "a": [
            "g:c6-c5",
            "b:d8-c7",
            "r:c2",
            "r:h5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_exch_bd3",
        "n": "Exchange 4.Bd3",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 10.Bxd6 Qxd6",
        "i": "Develop ...Bg4 before ...e6, cover b7 with ...Qd7, and trade off Bf4 with ...Bd6.",
        "k": "",
        "leg": "ck4",
        "p": {
          "st": "Carlsbad",
          "g": "Symmetrical Carlsbad structure where you traded off White's strong f4 bishop and kept your light bishop active.",
          "b": "Push ...b5–b4 (the minority attack) backed by ...a5 and ...Rab8 to create a permanent weakness on c3 or d4.",
          "r": "Castle ...O-O, place rooks on c8 and b8, and eye c4 or e4 with your knights.",
          "w": "White wants Ne5 + f4 + Qh5 on the kingside—keep your kingside pawns unmoved so you give them no hooks.",
          "a": [
            "g:b7-b5",
            "b:a8-b8",
            "r:c3",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_exch_rub",
        "n": "Exchange Rubinstein 4.c3",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c3 Nc6 5.Bf4 Bf5 6.Nf3 e6 7.Qb3 Qc8 8.Nbd2 Nf6",
        "i": "Get ...Bf5 out before ...e6; ...Qc8 defends b7 cleanly.",
        "k": "",
        "leg": "ck5",
        "p": {
          "st": "Carlsbad",
          "g": "Solid Carlsbad structure with your light-squared bishop freely outside the pawn chain.",
          "b": "Prepare the ...b5–b4 minority attack after ...Be7, ...O-O, and ...a6.",
          "r": "Develop ...Be7, ...O-O, put rooks on c8/d8, and meet Nh4 with ...Bg4 or ...Be4.",
          "w": "Watch for Bb5 pins or Ne5 + Qa4 pressure on c6—keep ...Be7 and ...O-O prompt.",
          "a": [
            "g:b7-b5",
            "b:f8-e7",
            "r:c3"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_panov",
        "n": "Panov 4.c4",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 6.Nf3 Be7 7.cxd5 Nxd5 8.Bd3 Nc6 9.O-O O-O",
        "i": "White gets an IQP on d4; blockade d5 and trade pieces.",
        "k": "",
        "leg": "ck6",
        "p": {
          "st": "IQP",
          "g": "You are playing AGAINST an Isolated Queen's Pawn (d4)—every piece trade brings you closer to a winning endgame.",
          "b": "No need for risky pawn breaks; wait for ...b6 + ...Bb7 (or ...Bf6) to pile onto d4.",
          "r": "Keep a piece firmly blockading d5, develop ...b6 + ...Bb7 (or ...Bd7–c6), and put rooks on c8 and d8.",
          "w": "White wants Re1, Bc2 + Qd3 (battery on h7), and d4–d5—trade minor pieces to kill their attack.",
          "a": [
            "b:b7-b6",
            "b:c8-b7",
            "r:d4",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2n_nc3",
        "n": "Two Knights 2.Nc3",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6",
        "i": "Trade light bishop for the f3 knight for a rock-solid dark-square setup.",
        "k": "",
        "leg": "ck7",
        "p": {
          "st": "Space Edge",
          "g": "White has the bishop pair, but your structure is bulletproof and White's queen is awkward on f3.",
          "b": "Strike with ...c5 (or ...Bb4 + ...c5) once developed to challenge White's center.",
          "r": "Develop ...Be7 (or ...Bb4), ...Nbd7, ...O-O, and put rooks on c8/e8.",
          "w": "White wants Bd3, O-O, and e5 or Bg5—keep the position slightly closed so your knights shine.",
          "a": [
            "g:c6-c5",
            "b:b8-d7",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_modern_nd2",
        "n": "Modern 3.Nd2 (4...Bf5)",
        "m": "1.e4 c6 2.d4 d5 3.Nd2 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.Nf3 Nd7 7.h4 h6 8.h5 Bh7",
        "i": "Plays identically to the Classical: tuck Bh7 and stay rock solid.",
        "k": "",
        "leg": "ck8",
        "p": {
          "st": "Opposite Castling",
          "g": "Same rock-solid Classical structure; you will trade off White's light bishop on d3.",
          "b": "Prepare ...c5 after ...e6, ...Ngf6, ...Be7, and ...O-O to challenge White's center.",
          "r": "Develop ...e6, ...Ngf6, ...Be7, ...Qc7, and bring rooks to d8/c8.",
          "w": "White will likely play Bd3, Bd2, Qe2, and O-O-O—time your ...c5 counterstrike well.",
          "a": [
            "g:c6-c5",
            "b:g8-f6",
            "r:h5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_adv_short_oo",
        "n": "Advance Short 6.O-O",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 c5 6.O-O Nc6 7.c3 cxd4 8.cxd4 Nge7",
        "i": "Classic ...c5 break; ...Nge7 heads to f5 or c6 to pile onto d4.",
        "k": "",
        "leg": "ck9",
        "p": {
          "st": "French Chain",
          "g": "Balanced Advance structure where your c-file is open and d4 is your main target.",
          "b": "Use ...f6 later if White's e5 pawn gets overextended, or ...Qb6 to hit d4 and b2.",
          "r": "Route ...Nge7–f5 (or ...Nc8–b6–c4), put ...Rc8 on the open file, and castle ...O-O.",
          "w": "White wants Nc3, Be3, and a queenside push with a3+b4—control c4 and pressure d4.",
          "a": [
            "b:e7-f5",
            "b:a8-c8",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_adv_h4",
        "n": "Advance 4.h4",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.h4 h5 5.Bd3 Bxd3 6.Qxd3 e6 7.Bg5 Qb6 8.Nd2 c5",
        "i": "Stop h5 cold with ...h5, trade bishops, and counterattack d4+b2 with ...Qb6 + ...c5.",
        "k": "",
        "leg": "ck10",
        "p": {
          "st": "French Chain",
          "g": "White's h4 pawn weakened g4 and committed their kingside while you attack the center.",
          "b": "Follow up with ...cxd4 (or ...Nc6) to blow open the c-file and win d4 or b2.",
          "r": "Develop ...Nc6, ...Nge7–f5, and ...Rc8; your queen on b6 ties down White's queenside.",
          "w": "Watch for c3 + O-O-O or e6 sacrifices—keep your king safe and don't grab b2 if it traps your queen.",
          "a": [
            "b:b8-c6",
            "g:c5-d4",
            "r:d4",
            "r:b2"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_adv_be3",
        "n": "Advance 4.Be3",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Be3 e6 5.Nd2 Ne7 6.Ngf3 Nd7 7.Be2 h6 8.O-O Bg6",
        "i": "Solid ...Ne7 + ...Nd7 + ...h6 setup; ready to strike with ...c5.",
        "k": "",
        "leg": "ck11",
        "p": {
          "st": "French Chain",
          "g": "Flexible, solid position where White's Be3 is slightly exposed to ...Nf5.",
          "b": "Break with ...c5 immediately (or ...f6 later) to challenge White's central chain.",
          "r": "Jump ...Nf5 to harass Be3 (trading off White's dark bishop), then ...Be7 and ...O-O.",
          "w": "White wants c4 or Nh4—...Bg6 already dodged Nh4 tricks nicely.",
          "a": [
            "g:c6-c5",
            "b:e7-f5",
            "r:e3",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_classical_6nf3",
        "n": "Classical 6.Nf3",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.Nf3 Nd7 7.h4 h6 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6",
        "i": "Different move order into the rock-solid Classical.",
        "k": "",
        "leg": "ck12",
        "p": {
          "st": "Opposite Castling",
          "g": "Identical solid Classical structure with light bishops traded and zero weaknesses.",
          "b": "Prepare ...c5 after ...Ngf6, ...Be7, ...O-O, and ...Qc7.",
          "r": "Bring ...Ngf6, ...Be7, ...O-O, and rooks to d8/c8.",
          "w": "Watch for White's O-O-O and Ne4–d6+ tricks—keep d6 covered with ...Qc7 or ...Be7.",
          "a": [
            "g:c6-c5",
            "b:g8-f6",
            "r:h5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_classical_qa5",
        "n": "Classical 11.Bf4 Qa5+",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7 8.h5 Bh7 9.Bd3 Bxd3 10.Qxd3 e6 11.Bf4 Qa5+ 12.Bd2 Qc7 13.O-O-O Ngf6 14.Ne4 O-O-O",
        "i": "...Qa5+ pushes Bf4 back to d2, then castle long safely.",
        "k": "",
        "leg": "ck13",
        "p": {
          "st": "Symmetrical",
          "g": "Same-side queenside castling where White's h5 pawn is overextended and your pieces are super solid.",
          "b": "Break with ...c5 to open the c-file or ...e5 when coordinated.",
          "r": "Develop ...Be7, trade knights on e4 if helpful, and target White's h5 pawn in the endgame.",
          "w": "Watch for g3 + Bf4 hitting your queen on c7, or c4 + d5 breaks.",
          "a": [
            "g:c6-c5",
            "b:f8-e7",
            "r:h5",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_fantasy",
        "n": "Fantasy 3.f3",
        "m": "1.e4 c6 2.d4 d5 3.f3 e6 4.Nc3 Bb4 5.Bd2 Ne7 6.Bd3 c5 7.a3 Bxc3 8.Bxc3 Nbc6",
        "i": "Avoid ...dxe4; use ...e6 + ...Bb4 + ...c5 to undermine White's center. Stockfish: equal.",
        "k": "",
        "leg": "ck14",
        "p": {
          "st": "Open Center",
          "g": "White has the bishop pair, but f3 weakened their dark squares and e1–h4 diagonal.",
          "b": "Play ...c4 (locking the queenside) or ...cxd4 to open lines against White's center.",
          "r": "Develop ...Nbc6, ...O-O, and ...Qb6 (or ...Qc7) to pressure d4 and e4.",
          "w": "White wants Ne2, O-O, and e5 or f4–f5—keep central tension so their bishops stay blunted.",
          "a": [
            "b:b8-c6",
            "g:c5-d4",
            "r:d4",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_exch_nf3",
        "n": "Exchange 7.Nf3",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Nf3 e6 8.Nbd2 Bd6 9.Bxd6 Qxd6 10.O-O O-O",
        "i": "Same Exchange setup: ...Bg4, trade dark bishops with ...Bd6, castle cleanly.",
        "k": "",
        "leg": "ck15",
        "p": {
          "st": "Carlsbad",
          "g": "Textbook Carlsbad middlegame where your minority attack is the clearest plan on the board.",
          "b": "Push ...b5–b4 (supported by ...Rab8 and ...a5) to force bxc3 and leave White with a weak c3 or d4 pawn.",
          "r": "Put rooks on b8 and c8, and meet Ne5 with ...Bh5 or ...Bf5.",
          "w": "White wants Re1, Ne5, and a kingside attack—don't weaken your king with ...g6.",
          "a": [
            "g:b7-b5",
            "b:a8-b8",
            "r:c3"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_panov_c5",
        "n": "Panov 7.c5",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 6.Nf3 Be7 7.c5 O-O 8.Bd3 b6 9.b4 a5",
        "i": "Immediately undermine White's c5 space grab with ...b6 and ...a5.",
        "k": "",
        "leg": "ck16",
        "p": {
          "st": "Open Center",
          "g": "White's queenside pawn chain is under immediate fire from ...b6 and ...a5.",
          "b": "Follow up with ...axb4 and ...bxc5 (or ...Ne4) to shatter White's queenside pawns.",
          "r": "Put ...Ba6 (trading off White's strong d3 bishop!), ...Nc6, and ...Rb8 into play.",
          "w": "Watch for Bb5 pins or b5 pushing your knight—trade on b4 and keep ...Ba6 ready.",
          "a": [
            "g:a5-b4",
            "b:c8-a6",
            "r:c5",
            "r:b4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2nc3_3d4",
        "n": "2.Nc3 3.d4 (transposes)",
        "m": "1.e4 c6 2.Nc3 d5 3.d4 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6",
        "i": "Transposes directly into the Classical Caro-Kann.",
        "k": "",
        "leg": "ck17",
        "p": {
          "st": "Opposite Castling",
          "g": "Standard Classical structure where you will meet h4 with ...h6 and tuck ...Bh7.",
          "b": "Prepare ...c5 once you finish ...Nd7, ...e6, ...Ngf6, and ...Be7.",
          "r": "Develop ...Nd7 (never ...Nf6 before ...Nd7 if it ruins structure), ...e6, ...Ngf6, ...Be7.",
          "w": "Watch for h4–h5 trapping your g6 bishop—always answer h4 with ...h6 immediately.",
          "a": [
            "g:h7-h6",
            "b:b8-d7",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_kia",
        "n": "KIA 2.d3",
        "m": "1.e4 c6 2.d3 d5 3.Nd2 e5 4.Ngf3 Bd6 5.g3 Nf6 6.Bg2 O-O 7.O-O Re8",
        "i": "Claim the full center with ...d5 + ...e5 against White's slow 2.d3.",
        "k": "",
        "leg": "ck18",
        "p": {
          "st": "Space Edge",
          "g": "You have a full central pawn duo and easy development—basically playing White a tempo down.",
          "b": "Play ...Re8 + ...h6 + ...Be6, and wait for White's d4 or c4 before deciding on ...d4 or ...c5.",
          "r": "Develop ...Re8, ...Nbd7–f8–g6 (or ...c5), and ...Be6 to dominate the center.",
          "w": "White wants Re1, d4 (or exd5), and c4 to chip at your center—keep e5 solidly defended.",
          "a": [
            "b:f8-e8",
            "b:b8-d7",
            "r:e4",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_acc_panov",
        "n": "Accelerated Panov 2.c4",
        "m": "1.e4 c6 2.c4 d5 3.exd5 cxd5 4.cxd5 Nf6 5.Nc3 Nxd5 6.Nf3 Nc6 7.d4 Bg4",
        "i": "Recapture with the knight on d5 and develop rapidly against White's IQP.",
        "k": "",
        "leg": "ck19",
        "p": {
          "st": "IQP",
          "g": "White has an isolated d4 pawn; your d5 knight is a textbook blockade.",
          "b": "Play ...e6 + ...Be7 (or ...g6 + ...Bg7) and castle quickly; no need for early pawn breaks.",
          "r": "Develop ...Bg4 (pressuring f3/d4), ...e6, ...Be7, ...O-O, and put rooks on c8 and d8.",
          "w": "White wants Bc4/Bb5 and Ne5—keep d5 firmly controlled and welcome piece trades.",
          "a": [
            "b:c8-g4",
            "g:e7-e6",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2n_be2",
        "n": "Two Knights 4.Be2",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.Be2 e6 5.d4 Nf6 6.e5 Nfd7",
        "i": "Keep the light bishop outside the chain; it's a dream Advance French for Black.",
        "k": "",
        "leg": "ck20",
        "p": {
          "st": "French Chain",
          "g": "You got an Advance French structure WITH your light-squared bishop already outside the pawn chain.",
          "b": "Strike immediately with ...c5 to attack the base of White's d4–e5 chain.",
          "r": "Develop ...Nc6 (after ...c5), ...Be7, ...O-O, and ...Qb6/...Rc8 to pile onto d4.",
          "w": "White wants O-O, Be3, and Ng5 or h3—don't hesitate to trade ...Bxe2 if kicked.",
          "a": [
            "g:c6-c5",
            "b:b8-c6",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_hillbilly",
        "n": "Hillbilly 2.Bc4 d5!",
        "m": "1.e4 c6 2.Bc4 d5 3.Bb3 dxe4 4.Qh5 g6 5.Qe2 Nf6 6.Nc3 Bg7",
        "i": "Clean refutation of the blitz Hillbilly Attack: grab e4, kick the queen, and fianchetto.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "You won a central tempo, forced White's queen back, and your g7 bishop will rule the long diagonal.",
          "b": "Play ...O-O and ...c5 (or ...a5–a4 to harass Bb3) once your king is tucked away.",
          "r": "Develop ...O-O, ...Na6–c5 (hunting Bb3!), and ...Bf5/...Re8.",
          "w": "White wants Nxe4 and Nf3 to recover the pawn—let them take on e4 if it costs them time, then seize the initiative.",
          "a": [
            "b:e8-g8",
            "b:b8-a6",
            "r:b3",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_blunder_c4",
        "n": "Blunder Advance 4.c4?",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.c4 Bxb1 5.Rxb1 Qa5+ 6.Bd2 Qxa2",
        "i": "Single-move blunder punishment: 4.c4? leaves b1 and a2 undefended to ...Bxb1 + ...Qa5+!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You snatched a clean queenside pawn and ruined White's structure on move 6.",
          "b": "Play ...e6 and ...c5 later once your queen retreats safely to a6 or b6.",
          "r": "Pull ...Qa6 (or ...dxc4 if White attacks the queen), then ...e6, ...Ne7–f5, and ...Be7 + ...O-O.",
          "w": "Don't let your queen get trapped on a2 after c5 or Ra1—retreat it promptly and consolidate.",
          "a": [
            "b:a2-a6",
            "g:e7-e6",
            "r:c4",
            "r:d4"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ck_blunder_bf4",
        "n": "Blunder Exchange 4.Bf4? Qb6",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bf4 Nc6 5.Nf3 Bg4 6.Be2 e6 7.O-O Bxf3 8.Bxf3 Qb6",
        "i": "Early Bf4 leaves b2 and d4 vulnerable; 8...Qb6 forks both pawns!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You win either the b2 or d4 pawn (or force awkward passive defense like c3/Bc1).",
          "b": "Play ...Nf6, ...Be7, ...O-O, and use your extra pawn or queenside pressure.",
          "r": "Grab ...Qxd4 or ...Qxb2 (check for Rb1/Na4 traps first!), then finish ...Nf6 + ...Be7 + ...O-O.",
          "w": "If you take b2, always check White's Nd2–Rb1 counterplay before getting greedy.",
          "a": [
            "b:b6-d4",
            "b:b6-b2",
            "r:d4",
            "r:b2"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ck_2f3_nc3",
        "n": "2.f3 d5 3.Nc3 d4!",
        "m": "1.e4 c6 2.f3 d5 3.Nc3 d4 4.Nce2 e5 5.Ng3 Nf6 6.Bc4 Bd6",
        "i": "2.f3 weakens White's dark squares; 3...d4! kicks the knight to e2 and claims a big center. Stockfish: ~−0.5 Black.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You kicked White's knight backward and built a commanding d4+e5 wedge while White's f3 pawn clogs their kingside.",
          "b": "Push ...c5 (solidifying d4) and later ...b5–b4 on the queenside, or ...h5–h4 to harass Ng3.",
          "r": "Castle ...O-O, develop ...Nbd7–c5 (or ...Qe7 + ...Be6 to trade off White's good c4 bishop).",
          "w": "White wants f4 to open the f-file or Nf5—keep e5 rock solid and meet Nf5 with ...Bxf5 exf5.",
          "a": [
            "g:c6-c5",
            "b:c8-e6",
            "r:c4",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2f3_exd5",
        "n": "2.f3 d5 3.exd5 cxd5",
        "m": "1.e4 c6 2.f3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bf5 6.Bd3 Bxd3 7.Qxd3 e6",
        "i": "Against 3.exd5 cxd5, get ...Bf5 out before ...e6 and trade light bishops cleanly. Stockfish: ~−0.6 Black.",
        "k": "",
        "p": {
          "st": "Carlsbad",
          "g": "Dream Carlsbad structure: White's f3 pawn blocks their g1 knight and weakens e3, while your light bishop is already traded.",
          "b": "Launch the ...b5–b4 minority attack after ...Nf6, ...Bd6/e7, ...O-O, and ...Rc8.",
          "r": "Develop ...Nf6 (or ...Nge7–f5 targeting d4!), ...Bd6, ...O-O, and put rooks on c8 and b8.",
          "w": "White wants Nge2–f4 and O-O—keep d4 pressured and roll your queenside pawns.",
          "a": [
            "g:b7-b5",
            "b:g8-f6",
            "r:d4",
            "r:c3"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2f3_d4",
        "n": "2.f3 d5 3.d4 (→ Fantasy)",
        "m": "1.e4 c6 2.f3 d5 3.d4 e6 4.Nc3 Bb4 5.Bd2 Ne7 6.Bd3 c5 7.a3 Bxc3 8.Bxc3 Nbc6",
        "i": "Transposes straight into your ...e6 + ...Bb4 Fantasy Caro-Kann setup. Stockfish: equal.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "White has the bishop pair, but f3 softened their dark squares and e1–h4 diagonal.",
          "b": "Play ...c4 (locking the queenside) or ...cxd4 to crack open White's center.",
          "r": "Develop ...Nbc6, ...O-O, and ...Qb6/...Qc7 to hammer d4 and e4.",
          "w": "White wants Ne2, O-O, and e5 or f4–f5—keep central tension so their bishops stay blunted.",
          "a": [
            "b:b8-c6",
            "g:c5-d4",
            "r:d4",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_cl_bc4_oo",
        "n": "Classical 7.Bc4 e6 8.O-O",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.Nf3 Nd7 7.Bc4 e6 8.O-O Ngf6 9.Re1 Be7",
        "i": "Always get ...Ngf6 and ...Be7 in before castling so Bxe6 sacrifices never work.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Ultra-solid Classical structure with zero weaknesses; your king is ready to castle safely.",
          "b": "Break with ...c5 (after ...O-O and ...Qc7/...Re8) to challenge White's d4 center.",
          "r": "Castle ...O-O, play ...Qc7 (or ...b5–a6 if White plays a4), and bring rooks to d8 and c8.",
          "w": "White wants Qe2 + Bd3 (or Ne5) and Bxe6 sacs—once ...Be7 and ...O-O are in, Bxe6 is completely dead.",
          "a": [
            "b:e8-g8",
            "g:c6-c5",
            "r:d4",
            "r:e6"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_cl_bc4_qe2",
        "n": "Classical 7.Bc4 e6 8.Qe2",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.Nf3 Nd7 7.Bc4 e6 8.Qe2 Ngf6 9.O-O Be7",
        "i": "Same discipline against 8.Qe2: develop ...Ngf6 + ...Be7 before ...O-O to neutralize e6 tactics.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Rock-solid piece coordination; White's Qe2 + Bc4 battery hits nothing once ...Be7 and ...O-O land.",
          "b": "Prepare ...c5 (after ...O-O and ...Re8/...Qc7) to open the c-file and equalize effortlessly.",
          "r": "Play ...O-O, ...Re8 (neutralizing the e-file), ...Qc7, and ...Rad8/...c5.",
          "w": "Watch for Ne5 or h4–h5—meet h4 with ...h6 immediately so your g6 bishop has h7.",
          "a": [
            "b:e8-g8",
            "g:c6-c5",
            "r:e6",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_cl_bc4_ng5",
        "n": "Classical 7.Bc4 e6 8.Ng5 Be7!",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.Nf3 Nd7 7.Bc4 e6 8.Ng5 Be7 9.N5e4 Ngf6 10.Nxf6+ Nxf6",
        "i": "Meet 8.Ng5 calmly with 8...Be7! (Bxe6? fails to ...fxe6 Nxe6 Qa5+), forcing the knight to retreat.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "White wasted two tempi with Ng5–e4 and traded knights, leaving you with effortless development.",
          "b": "Break with ...c5 right after ...O-O to grab active central play.",
          "r": "Castle ...O-O, put ...Qc7 + ...Rfd8/...Rac8 on the central files, and enjoy a super clean position.",
          "w": "White wants O-O, Re1, and Bd3 to trade your g6 bishop—accepting ...Bxd3 Qxd3 is totally fine once ...c5 is ready.",
          "a": [
            "b:e8-g8",
            "g:c6-c5",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_cl_6bc4",
        "n": "Classical 6.Bc4 e6",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.Bc4 e6 7.N1e2 Nf6 8.Nf4 Bd6 9.O-O O-O",
        "i": "Against early 6.Bc4, play 6...e6, develop ...Nf6 + ...Bd6, and castle safely.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Harmonious development with ...Bd6 eyeing f4/h2 and zero e6 weaknesses.",
          "b": "Prepare ...c5 (or ...Qc7 + ...Nbd7 + ...e5) to challenge White's central space.",
          "r": "Develop ...Nbd7, ...Qc7 (or ...Re8), and ...Rad8; if White takes Nxg6, recapture ...hxg6 opening the h-file.",
          "w": "White wants Nxg6 hxg6 and Re1—recapturing ...hxg6 is completely solid and gives you ...c5 counterplay.",
          "a": [
            "g:c6-c5",
            "b:b8-d7",
            "r:f4",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2nf3_nc3",
        "n": "2.Nf3 d5 3.Nc3 (→ Two Knights)",
        "m": "1.e4 c6 2.Nf3 d5 3.Nc3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6",
        "i": "Transposes straight into your Two Knights 2.Nc3 Caro-Kann line.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Bulletproof dark-square pawn structure while White's queen is awkward on f3.",
          "b": "Strike with ...c5 once developed to challenge White's center.",
          "r": "Develop ...Be7, ...Nbd7, ...O-O, and ...Rc8.",
          "w": "White wants Bd3, O-O, and e5—keep the center slightly closed.",
          "a": [
            "g:c6-c5",
            "b:b8-d7",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2nf3_e5",
        "n": "2.Nf3 d5 3.e5 (→ Advance)",
        "m": "1.e4 c6 2.Nf3 d5 3.e5 Bf5 4.d4 e6 5.Be2 c5 6.Be3 cxd4 7.Nxd4 Ne7",
        "i": "Transposes straight into your Advance Short Caro-Kann system.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Your light-squared bishop is outside the chain and ...c5 already chipped at d4.",
          "b": "Prepare ...Nbc6 + ...Nxd4 or ...f6 later to pressure e5.",
          "r": "Route ...Ne7–c6 (or ...Ng6), ...Be7, ...O-O, and ...Rc8.",
          "w": "Watch for c4 or g4—keep ...Bg6/...h6 ready.",
          "a": [
            "b:e7-c6",
            "b:a8-c8",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_adv_4c3",
        "n": "Advance 4.c3",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.c3 e6 5.Be2 c5 6.Nf3 Nc6 7.O-O cxd4 8.cxd4 Nge7",
        "i": "Against 4.c3, play ...e6, ...c5, ...Nc6, and route ...Nge7–f5 to pile onto d4.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Classic Advance structure with an open c-file and direct pressure on d4.",
          "b": "Use ...f6 later if White overextends, or ...Qb6 to hit d4 and b2.",
          "r": "Route ...Nge7–f5, put ...Rc8 on the c-file, and develop ...Be7 + ...O-O.",
          "w": "White wants Na3–c2 or b4—keep d4 under pressure.",
          "a": [
            "b:e7-f5",
            "b:a8-c8",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_nf3_qxf3",
        "n": "2.Bc4 3.exd5 4.Bb3 (6.Bf4 7.Nf3 9.Qxf3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nf3 Bg4 8.h3 Bxf3 9.Qxf3 Nxd4 10.Ba4+ b5",
        "i": "2.Bc4 3.exd5 4.Bb3 (6.Bf4 7.Nf3 9.Qxf3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_nf3_gxf3",
        "n": "2.Bc4 3.exd5 4.Bb3 (6.Bf4 9.gxf3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nf3 Bg4 8.h3 Bxf3 9.gxf3 Nge7 10.Nc3 Nf5",
        "i": "2.Bc4 3.exd5 4.Bb3 (6.Bf4 9.gxf3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_c3",
        "n": "2.Bc4 3.exd5 4.Bb3 (6.Bf4 7.c3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.c3 Nge7 8.Be3 h5",
        "i": "2.Bc4 3.exd5 4.Bb3 (6.Bf4 7.c3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_nc3_ba4",
        "n": "2.Bc4 3.exd5 4.Bb3 (7.Nc3 8.Nf3 12.Ba4+)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nc3 Nf6 8.Nf3 a6 9.O-O Bg4 10.h3 Bxf3 11.Qxf3 Nxd4 12.Ba4+ b5",
        "i": "2.Bc4 3.exd5 4.Bb3 (7.Nc3 8.Nf3 12.Ba4+)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_nc3_qd3",
        "n": "2.Bc4 3.exd5 4.Bb3 (7.Nc3 8.Nf3 12.Qd3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nc3 Nf6 8.Nf3 a6 9.O-O Bg4 10.h3 Bxf3 11.Qxf3 Nxd4 12.Qd3 Nxb3 13.axb3 Be7 14.Rfe1 O-O 15.Rad1 Rc8 16.Ne2 Qb6",
        "i": "2.Bc4 3.exd5 4.Bb3 (7.Nc3 8.Nf3 12.Qd3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_nb5_ne2",
        "n": "2.Bc4 3.exd5 4.Bb3 (8.Nb5 Qa5+ 10.Ne2)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nc3 Nf6 8.Nb5 Qa5+ 9.Nc3 Bb4 10.Ne2 Ne4",
        "i": "2.Bc4 3.exd5 4.Bb3 (8.Nb5 Qa5+ 10.Ne2)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_nb5_cxb3",
        "n": "2.Bc4 3.exd5 4.Bb3 (8.Nb5 10.Bd2 12.cxb3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nc3 Nf6 8.Nb5 Qa5+ 9.Nc3 Bb4 10.Bd2 Nxd4 11.a3 Nxb3 12.cxb3 Be7",
        "i": "2.Bc4 3.exd5 4.Bb3 (8.Nb5 10.Bd2 12.cxb3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_bf4_nb5_axb4",
        "n": "2.Bc4 3.exd5 4.Bb3 (8.Nb5 12.axb4? Qxa1)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nc3 Nf6 8.Nb5 Qa5+ 9.Nc3 Bb4 10.Bd2 Nxd4 11.a3 Nxb3 12.axb4 Qxa1 13.cxb3 Qxd1+",
        "i": "2.Bc4 3.exd5 4.Bb3 (8.Nb5 12.axb4? Qxa1)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_nf3_bg5",
        "n": "2.Bc4 3.exd5 4.Bb3 (6.Nf3 7.Bg5)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Nf3 Bd6 7.Bg5 Qb6 8.O-O h6 9.Be3 Qa6",
        "i": "2.Bc4 3.exd5 4.Bb3 (6.Nf3 7.Bg5)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_nf3_oo",
        "n": "2.Bc4 3.exd5 4.Bb3 (6.Nf3 7.O-O)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Nf3 Bd6 7.O-O h6 8.Nc3 Nc6 9.Re1 Nge7 10.Nb5 Bb8 11.Ne5 a6 12.Nxc6 Nxc6",
        "i": "2.Bc4 3.exd5 4.Bb3 (6.Nf3 7.O-O)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_c3_nf3",
        "n": "2.Bc4 3.exd5 4.Bb3 (6.c3 7.Nf3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.c3 Bd6 7.Nf3 h6 8.O-O Nc6 9.Re1 Nge7 10.Nbd2 b5 11.a3 O-O 12.Bc2 a5",
        "i": "2.Bc4 3.exd5 4.Bb3 (6.c3 7.Nf3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb3_c3_h3",
        "n": "2.Bc4 3.exd5 4.Bb3 (6.c3 7.h3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.c3 Bd6 7.h3 Nc6 8.Nf3 h6 9.O-O Nge7 10.Be3 O-O 11.Nbd2 b5 12.Re1 Na5",
        "i": "2.Bc4 3.exd5 4.Bb3 (6.c3 7.h3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_be2_b4",
        "n": "2.Bc4 3.exd5 4.Be2 (11.b4)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Be2 e5 5.d4 e4 6.f3 Nf6 7.fxe4 dxe4 8.Nc3 Bb4 9.Bd2 Nc6 10.a3 Ba5 11.b4 Bb6",
        "i": "2.Bc4 3.exd5 4.Be2 (11.b4)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_be2_bb5",
        "n": "2.Bc4 3.exd5 4.Be2 (11.Bb5)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Be2 e5 5.d4 e4 6.f3 Nf6 7.fxe4 dxe4 8.Nc3 Bb4 9.Bd2 Nc6 10.a3 Ba5 11.Bb5 O-O",
        "i": "2.Bc4 3.exd5 4.Be2 (11.Bb5)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bd3",
        "n": "2.Bc4 3.exd5 4.Bd3",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.Nf3 e5 6.Bb5 Bd6 7.O-O e4 8.Nd4 Qh4 9.g3 Qh3 10.Nxc6 a6 11.Ba4 Nf6",
        "i": "2.Bc4 3.exd5 4.Bd3",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bxd5_qf3",
        "n": "2.Bc4 3.exd5 4.Bxd5? (5.Qf3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bxd5 Qxd5 5.Qf3 Nf6",
        "i": "2.Bc4 3.exd5 4.Bxd5? (5.Qf3)",
        "k": "p",
        "t": "trap"
      },
      {
        "id": "ck_2bc4_bxd5_nc3",
        "n": "2.Bc4 3.exd5 4.Bxd5? (5.Nc3 Qxg2)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bxd5 Qxd5 5.Nc3 Qxg2 6.Qf3 Qxf3",
        "i": "2.Bc4 3.exd5 4.Bxd5? (5.Nc3 Qxg2)",
        "k": "p",
        "t": "trap"
      },
      {
        "id": "ck_2bc4_bb5_c3",
        "n": "2.Bc4 3.exd5 4.Bb5+ (7.d4 10.c3)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb5+ Bd7 5.Bxd7+ Nxd7 6.Nf3 e6 7.d4 Bd6 8.O-O Ne7 9.Bg5 b5 10.c3 O-O",
        "i": "2.Bc4 3.exd5 4.Bb5+ (7.d4 10.c3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb5_bxe7",
        "n": "2.Bc4 3.exd5 4.Bb5+ (7.d4 10.Bxe7)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb5+ Bd7 5.Bxd7+ Nxd7 6.Nf3 e6 7.d4 Bd6 8.O-O Ne7 9.Bg5 b5 10.Bxe7 Bxe7 11.Nc3 b4",
        "i": "2.Bc4 3.exd5 4.Bb5+ (7.d4 10.Bxe7)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2bc4_bb5_7oo_ngf6",
        "n": "2.Bc4 3.exd5 4.Bb5+ (7.O-O 8...Ngf6 alt)",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb5+ Bd7 5.Bxd7+ Nxd7 6.Nf3 e6 7.O-O Bd6 8.d4 Ngf6 9.Bg5 Qb6 10.b3 Rc8 11.Nbd2 Rc3 12.Re1 Qc7 13.h3 O-O",
        "i": "2.Bc4 3.exd5 4.Bb5+ (7.O-O 8...Ngf6 alt)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_bd3",
        "n": "Tartakower 4...Nf6 5.Nxf6+ exf6 (7.Bd3)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Bd3 O-O 8.O-O Bg4 9.h3 Bh5",
        "i": "Tartakower 4...Nf6 5.Nxf6+ exf6 (7.Bd3)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_be2_re8",
        "n": "Tartakower 7.Be2 (8...Re8)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Be2 O-O 8.O-O Re8 9.Be3 a5",
        "i": "Tartakower 7.Be2 (8...Re8)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_be2_bg4",
        "n": "Tartakower 7.Be2 (8...Bg4)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Be2 O-O 8.O-O Bg4 9.h3 Bf5 10.c3 Nd7 11.Bd3 Bxd3",
        "i": "Tartakower 7.Be2 (8...Bg4)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_7c3",
        "n": "Tartakower 7.c3 (8...Re8+)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.c3 O-O 8.Bd3 Re8+ 9.Be3 Bf4 10.Qd2 Qe7 11.O-O Bxe3 12.fxe3 Qxe3+ 13.Qxe3 Rxe3 14.Bc4 Nd7",
        "i": "Tartakower 7.c3 (8...Re8+)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_7bc4",
        "n": "Tartakower 7.Bc4 (8...c5!)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Nf3 Bd6 7.Bc4 O-O 8.O-O c5 9.dxc5 Bxc5 10.Bf4 Nc6 11.c3 Bg4 12.Qxd8 Raxd8 13.Nd2 Ne5",
        "i": "Tartakower 7.Bc4 (8...c5!)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_6c3",
        "n": "Tartakower 6.c3 (11...b5)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.c3 Bd6 7.Bd3 O-O 8.Qc2 h6 9.Ne2 Qc7 10.Be3 Re8 11.O-O-O b5 12.Kb1 Be6",
        "i": "Tartakower 6.c3 (11...b5)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_6bc4",
        "n": "Tartakower 6.Bc4 (7.Qe2+)",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ exf6 6.Bc4 Bd6 7.Qe2+ Be7 8.Nf3 O-O 9.O-O Re8 10.Re1 Nd7 11.Bf4 Nb6 12.Bb3 a5 13.a4 Nd5",
        "i": "Tartakower 6.Bc4 (7.Qe2+)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_5ng3",
        "n": "Tartakower 4...Nf6 5.Ng3 h5!",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Ng3 h5 6.h4 g6 7.Nf3 Bg7 8.Bd3 Bg4",
        "i": "Tartakower 4...Nf6 5.Ng3 h5!",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_tart_5nf3_blunder",
        "n": "Tartakower 4...Nf6 5.Nf3?? Nxe4",
        "m": "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nf3 Nxe4",
        "i": "Tartakower 4...Nf6 5.Nf3?? Nxe4",
        "k": "p",
        "t": "trap"
      },
      {
        "id": "ck_2nf3_exd5_4nc3",
        "n": "2.Nf3 3.exd5 – 4.Nc3 7.O-O (11.Nb5 Bb8)",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.Nc3 Nc6 5.d4 Bg4 6.Be2 e6 7.O-O Bd6 8.h3 Bh5 9.Be3 Nge7 10.a3 Nf5 11.Nb5 Bb8",
        "i": "2.Nf3 3.exd5 – 4.Nc3 7.O-O (11.Nb5 Bb8)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_4nc3_7h3",
        "n": "2.Nf3 3.exd5 – 4.Nc3 7.h3 (10...Nf5)",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.Nc3 Nc6 5.d4 Bg4 6.Be2 e6 7.h3 Bh5 8.O-O Bd6 9.Be3 Nge7 10.a3 Nf5",
        "i": "2.Nf3 3.exd5 – 4.Nc3 7.h3 (10...Nf5)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_bb5",
        "n": "2.Nf3 3.exd5 – 5.Bb5 Qa5+",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Bb5 Qa5+ 6.Nc3 Bg4 7.Bxc6+ bxc6 8.O-O e6 9.h3 Bh5 10.Qd3 Qc7 11.Ne5 f6",
        "i": "2.Nf3 3.exd5 – 5.Bb5 Qa5+",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_bd3_nbd2",
        "n": "2.Nf3 3.exd5 – 5.Bd3 7.Nbd2",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Bd3 Bg4 6.c3 Qc7 7.Nbd2 Nf6 8.O-O e6 9.Re1 Bd6 10.Nf1 O-O 11.Ng3 Rae8 12.Bg5 Nh5 13.Nxh5 Bxh5",
        "i": "2.Nf3 3.exd5 – 5.Bd3 7.Nbd2",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_bd3_oo",
        "n": "2.Nf3 3.exd5 – 5.Bd3 7.O-O (10...Bh2+)",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Bd3 Bg4 6.c3 Qc7 7.O-O e6 8.h3 Bh5 9.Re1 Bd6 10.Nbd2 Bh2+",
        "i": "2.Nf3 3.exd5 – 5.Bd3 7.O-O (10...Bh2+)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_nc3_bb5",
        "n": "2.Nf3 3.exd5 – 5.Nc3 6.Bb5",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bg4 6.Bb5 e6 7.h3 Bxf3 8.Qxf3 Nf6 9.Bg5 Be7 10.O-O h6",
        "i": "2.Nf3 3.exd5 – 5.Nc3 6.Bb5",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_be2_7h3",
        "n": "2.Nf3 3.exd5 – 6.Be2 7.h3 (9.Bg5 f6)",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bg4 6.Be2 e6 7.h3 Bh5 8.O-O Bd6 9.Bg5 f6 10.Bh4 Nge7 11.Bg3 Bxf3 12.Bxf3 Bxg3 13.fxg3 O-O",
        "i": "2.Nf3 3.exd5 – 6.Be2 7.h3 (9.Bg5 f6)",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_be2_bg5",
        "n": "2.Nf3 3.exd5 – 6.Be2 7.O-O 9.Bg5 f6",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bg4 6.Be2 e6 7.O-O Bd6 8.h3 Bh5 9.Bg5 f6 10.Bh4 Nge7 11.Bg3 Bxf3 12.Bxf3 Bxg3 13.fxg3 O-O",
        "i": "2.Nf3 3.exd5 – 6.Be2 7.O-O 9.Bg5 f6",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_be2_oo",
        "n": "2.Nf3 3.exd5 – 6.Be2 7.O-O 9.Be3 Nge7",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bg4 6.Be2 e6 7.O-O Bd6 8.h3 Bh5 9.Be3 Nge7 10.a3 Nf5 11.Nb5 Bb8",
        "i": "2.Nf3 3.exd5 – 6.Be2 7.O-O 9.Be3 Nge7",
        "k": "",
        "t": "core"
      },
      {
        "id": "ck_2nf3_exd5_be2_oo_rc8",
        "n": "2.Nf3 3.exd5 – 6.Be2 9.Be3 (9...Rc8 alt)",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bg4 6.Be2 e6 7.O-O Bd6 8.h3 Bh5 9.Be3 Rc8 10.a3 Nge7",
        "i": "2.Nf3 3.exd5 – 6.Be2 9.Be3 (9...Rc8 alt)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_2nf3_exd5_be2_oo_h6",
        "n": "2.Nf3 3.exd5 – 6.Be2 9.Be3 (9...h6 alt)",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bg4 6.Be2 e6 7.O-O Bd6 8.h3 Bh5 9.Be3 h6",
        "i": "2.Nf3 3.exd5 – 6.Be2 9.Be3 (9...h6 alt)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "ck_my_0",
        "n": "My lines: 8. Ne5 … 13... Bxg6",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nc3 Nc6 5.Bb5 Bf5 6.Nf3 a6 7.Bxc6+ bxc6 8.Ne5 h5 9.Nxc6 Qc7 10.Ne5 e6 11.Bf4 Bd6 12.O-O f6 13.Ng6 Bxg6",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_1",
        "n": "My lines: 8. O-O … 11... h5",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nc3 Nc6 5.Bb5 Bf5 6.Nf3 a6 7.Bxc6+ bxc6 8.O-O e6 9.Ne5 Bd6 10.Nxc6 Qc7 11.Ne5 h5",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_2",
        "n": "My lines: 7. Ba4 … 11... O-O",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nc3 Nc6 5.Bb5 Bf5 6.Nf3 a6 7.Ba4 b5 8.Bb3 e6 9.O-O Nf6 10.Bg5 Bd6 11.Re1 O-O",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_9",
        "n": "My lines: 11. Qd3 … 14... Rc4",
        "m": "1.e4 c6 2.Bc4 d5 3.exd5 cxd5 4.Bb3 Bf5 5.d4 e6 6.Bf4 Nc6 7.Nf3 Bg4 8.h3 Bxf3 9.Qxf3 Nxd4 10.Ba4+ b5 11.Qd3 Qa5+ 12.Nc3 bxa4 13.Qxd4 Rc8 14.O-O Rc4",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_10",
        "n": "My lines: 14. Qa3 … 15... Rc8",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 10.Bxd6 Qxd6 11.Qxb7 Rb8 12.Qa6 O-O 13.O-O Rb6 14.Qa3 Qxa3 15.bxa3 Rc8",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_11",
        "n": "My lines: 19. Bxb1 … 19... Nf5",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 10.Bxd6 Qxd6 11.Qxb7 Rb8 12.Qa6 O-O 13.O-O Rb6 14.Qa3 Qxa3 15.bxa3 Rc8 16.Rab1 Bxf3 17.Nxf3 Ne7 18.Rfc1 Rxb1 19.Bxb1 Nf5",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_12",
        "n": "My lines: 19. Rxb1 … 19... Rxc3",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 10.Bxd6 Qxd6 11.Qxb7 Rb8 12.Qa6 O-O 13.O-O Rb6 14.Qa3 Qxa3 15.bxa3 Rc8 16.Rab1 Bxf3 17.Nxf3 Ne7 18.Rfc1 Rxb1 19.Rxb1 Rxc3",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_13",
        "n": "My lines: 14. Qa4 … 15... Rfb8",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 10.Bxd6 Qxd6 11.Qxb7 Rb8 12.Qa6 O-O 13.O-O Rb6 14.Qa4 Rxb2 15.Rab1 Rfb8",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_14",
        "n": "My lines: 12. Rae1 … 18... Rab8",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 10.Bxd6 Qxd6 11.O-O O-O 12.Rae1 Ne7 13.Ne5 Bf5 14.Bxf5 Nxf5 15.g4 Ne7 16.f4 h5 17.h3 b5 18.Qxb5 Rab8",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_15",
        "n": "My lines: 12. Rfe1 … 17... cxd4",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6 10.Bxd6 Qxd6 11.O-O O-O 12.Rfe1 Bh5 13.Ne5 Qc7 14.Ndf3 Rfc8 15.Nxc6 bxc6 16.Ne5 c5 17.Qc2 cxd4",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_16",
        "n": "My lines: 12. Nxf6+ … 13... Bd6",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.Bd3 dxe4 8.Nxe4 Qxd4 9.O-O Nbd7 10.Be3 Qd5 11.Rfd1 Be7 12.Nxf6+ Nxf6 13.Qg3 Bd6",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_17",
        "n": "My lines: 12. c4 … 17... Qc7",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.Bd3 dxe4 8.Nxe4 Qxd4 9.O-O Nbd7 10.Be3 Qd5 11.Rfd1 Be7 12.c4 Qa5 13.a3 Ne5 14.Nxf6+ Bxf6 15.Qe4 Nxd3 16.Rxd3 O-O 17.b4 Qc7",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_18",
        "n": "My lines: 13. O-O-O … 14... Qa5",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.e5 Nfd7 8.Bd3 c5 9.Be3 Nc6 10.dxc5 Ndxe5 11.Qe2 Nxd3+ 12.Qxd3 d4 13.O-O-O dxe3 14.Qxe3 Qa5",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_19",
        "n": "My lines: 13. Bxd4 … 15... O-O-O",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.e5 Nfd7 8.Bd3 c5 9.Be3 Nc6 10.dxc5 Ndxe5 11.Qe2 Nxd3+ 12.Qxd3 d4 13.Bxd4 Qxd4 14.Qxd4 Nxd4 15.O-O-O O-O-O",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_20",
        "n": "My lines: 7. Bg5 … 13... Bd6",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.Bg5 h6 8.Bxf6 Qxf6 9.Qxf6 gxf6 10.exd5 cxd5 11.Bb5+ Kd8 12.O-O-O a6 13.Bd3 Bd6",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_21",
        "n": "My lines: 11. Qg3 … 12... Qb6",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.e5 Nfd7 8.Bf4 c5 9.dxc5 Nc6 10.Bb5 Bxc5 11.Qg3 Rg8 12.O-O-O Qb6",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_22",
        "n": "My lines: 11. O-O … 14... Rc8",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.e5 Nfd7 8.Bf4 c5 9.dxc5 Nc6 10.Bb5 Bxc5 11.O-O O-O 12.Rfe1 Nd4 13.Qd3 Nxb5 14.Qxb5 Rc8",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_my_23",
        "n": "My lines: 9. dxc5 … 14... O-O",
        "m": "1.e4 c6 2.Nc3 d5 3.Nf3 Bg4 4.h3 Bxf3 5.Qxf3 e6 6.d4 Nf6 7.e5 Nfd7 8.Bd3 c5 9.dxc5 Nc6 10.Bf4 Ndxe5 11.Bxe5 Nxe5 12.Bb5+ Nc6 13.O-O-O Be7 14.Rhe1 O-O",
        "i": "Added from my own study/games (Dec 22).",
        "t": "core"
      },
      {
        "id": "ck_adv_bd3_7c3",
        "n": "Advance 4.Bd3 – 7.c3",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 c5 7.c3 Nd7 8.O-O Ne7 9.Bg5 h6 10.Bh4 g5 11.Bg3 Nf5 12.Nbd2 h5 13.h3 g4 14.hxg4 hxg4",
        "i": "Against slow 7.c3, kick the bishop with ...h6 and ...g5, plant ...Nf5 on the light squares, and open the h-file with ...h5-h4/...g4.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Space Edge",
          "g": "Black seizes the kingside initiative on the open h-file after trapping White's g3 bishop out of play.",
          "b": "Push ...c4 later only if convenient; keep tension on d4 while storming the h-file.",
          "r": "Swing ...Qc7 or ...Qe7 and double or slide the rook along the h-file; ...Nf5 dominates g3 and d4.",
          "w": "White may try Nh2 or Ne1 to re-route — keep your center closed enough before committing the king.",
          "a": [
            "b:f5-g3",
            "g:g4-g3",
            "r:h1",
            "r:g3"
          ]
        }
      },
      {
        "id": "ck_adv_bd3_8qb5",
        "n": "Advance 4.Bd3 – 8.Qb5+",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 c5 7.dxc5 Bxc5 8.Qb5+ Nd7 9.Qxb7 Ne7 10.O-O O-O 11.Nc3 Bb6 12.Qa6 Ng6 13.Re1 Bc7",
        "i": "White grabs b7, so develop fast with ...Ne7, ...O-O, ...Bb6-c7, and pile straight onto the overextended e5 pawn.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "Full positional compensation for the b7 pawn: White's queen is misplaced and e5 falls under heavy fire.",
          "b": "Attack e5 with pieces first; consider ...Rb8 and ...f6 later to blow open the center.",
          "r": "Bring ...Ng6, ...Bc7, and ...Qb8/...Ndxe5 to round up e5 while swinging rooks to the b- and c-files.",
          "w": "Watch for Qa6-e2 defending e5 or Bg5 pinning ...Ne7; keep ...O-O safe.",
          "a": [
            "b:g6-e5",
            "b:c7-e5",
            "r:e5"
          ]
        }
      },
      {
        "id": "ck_adv_bd3_8oo_9qb5",
        "n": "Advance 4.Bd3 – 8.O-O 9.Qb5+",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 c5 7.dxc5 Bxc5 8.O-O Ne7 9.Qb5+ Nd7 10.Qxb7 O-O 11.Nc3 Bb6 12.Bg5 Rb8 13.Qa6 Qc7",
        "i": "Same b7 poison idea: tuck ...O-O, step ...Bb6 (matching 8.Qb5+), hit the queen with ...Rb8, and target e5 with ...Qc7.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Gambit Attack",
          "g": "Active piece play against White's exposed e5 pawn and awkward queen on a6.",
          "b": "Keep ...d4 in reserve after ...Rb8 if Nc3 retreats; otherwise hit e5 directly.",
          "r": "Hit b2 with ...Rb8, target e5 with ...Qc7 and ...Nf5/...Nxe5, and keep the bishop pair active.",
          "w": "Mind 13...Qc7 vs Bg5 — White wants Qe2 or Rfe1 to prop up e5.",
          "a": [
            "b:b8-b2",
            "b:c7-e5",
            "r:e5",
            "r:b2"
          ]
        }
      },
      {
        "id": "ck_adv_bd3_8oo_9be3_nfd4",
        "n": "Advance 4.Bd3 – 9.Be3 15.Nfd4",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 c5 7.dxc5 Bxc5 8.O-O Ne7 9.Be3 Bxe3 10.Qxe3 Nd7 11.Nc3 Qb6 12.Qxb6 Nxb6 13.Nb5 O-O 14.b3 Nc6 15.Nfd4 Nxe5",
        "i": "Trade into a comfortable endgame where ...Qb6 neutralizes White's queen; after 15.Nfd4, e5 simply drops to ...Nxe5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Clean extra pawn in a knight endgame after White leaves e5 hanging.",
          "b": "Consolidate with ...a6, ...Rac8, and centralize your king toward e7/f6.",
          "r": "Drop ...Nc6/e5 back safely if challenged by f4, and activate rooks on the c-file.",
          "w": "Watch for Nd6 or f4 trapping/pushing your knight — keep ...Nd7 or ...Nc6 ready.",
          "a": [
            "b:e5-c6",
            "b:f8-c8",
            "r:c2"
          ]
        }
      },
      {
        "id": "ck_adv_bd3_8oo_9be3_nbd4",
        "n": "Advance 4.Bd3 – 9.Be3 15.Nbd4",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 c5 7.dxc5 Bxc5 8.O-O Ne7 9.Be3 Bxe3 10.Qxe3 Nd7 11.Nc3 Qb6 12.Qxb6 Nxb6 13.Nb5 O-O 14.b3 Nc6 15.Nbd4 Rfc8",
        "i": "With 15.Nbd4 White protects e5 properly, so contest the c-file immediately with ...Rfc8 and pressure c2 and e5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Equalized endgame with active minor pieces and strong pressure down the c-file.",
          "b": "Use ...Nd7 to pressure e5 and ...a6 to kick intruders from b5.",
          "r": "Double or stack on the c-file with ...Rfc8 and ...Rc7/...Rac8; consider ...Nd7 attacking e5.",
          "w": "Watch for Nxc6 Rxc6 leaving c6 exposed; trade knights only on your terms.",
          "a": [
            "b:c8-c2",
            "b:b6-d7",
            "r:e5",
            "r:c2"
          ]
        }
      },
      {
        "id": "ck_exch_4nc3_5bb5_be3",
        "n": "Exchange 4.Nc3 5.Bb5 Bf5 6.Be3 (a6! + Qc7)",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nc3 Nc6 5.Bb5 Bf5 6.Be3 e6 7.Nf3 a6 8.Bxc6+ bxc6 9.Ne5 Qc7 10.O-O Bd6",
        "i": "Break the Bb5 pin right away with ...a6, guard c6 with ...Qc7, and challenge Ne5 with ...Bd6 + ...Ne7 + ...f6.",
        "k": "",
        "p": {
          "st": "Carlsbad",
          "g": "You neutralized the Bb5+Ne5 pin, got the bishop pair, and opened the b-file for counterplay.",
          "b": "Play ...c5 to dissolve the doubled c-pawns or ...f6 to kick the e5 knight out.",
          "r": "Develop ...Ne7, castle ...O-O, swing ...Rab8 onto the b-file, and trade off or kick Ne5.",
          "w": "Don't leave c6 undefended against Ne5, and watch out for Bf4 pinning your d6 bishop to c7.",
          "a": [
            "g:c6-c5",
            "g:f7-f6",
            "b:g8-e7",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_exch_4nc3_5bb5_bf4",
        "n": "Exchange 4.Nc3 5.Bb5 Bf5 6.Bf4 (a6! + Qc7)",
        "m": "1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Nc3 Nc6 5.Bb5 Bf5 6.Bf4 e6 7.Nf3 a6 8.Bxc6+ bxc6 9.Ne5 Qc7 10.O-O Bd6",
        "i": "Same anti-pin blueprint against 6.Bf4: kick with ...a6, cover c6 with ...Qc7, and hit e5 with ...Bd6.",
        "k": "",
        "p": {
          "st": "Carlsbad",
          "g": "With ...a6 and ...Qc7 you shut down Bb5+Ne5 pressure and claim the bishop pair plus the open b-file.",
          "b": "Prepare ...c5 to crack the center or ...f6 to drive the e5 knight back.",
          "r": "Play ...Ne7, ...O-O, and ...Rab8; watch for ...f6 winning space once the king is safe.",
          "w": "Avoid leaving c6 loose or walking into Ng6 forks before ...Ne7 and ...O-O are in.",
          "a": [
            "g:c6-c5",
            "g:f7-f6",
            "b:g8-e7",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ck_exch_bb5_ne5_trap",
        "n": "Exchange 6.Bb5 e6 7.Ne5? (Bxd1!)",
        "m": "1.e4 c6 2.Nf3 d5 3.exd5 cxd5 4.d4 Nc6 5.Nc3 Bg4 6.Bb5 e6 7.Ne5 Bxd1 8.Nxc6 bxc6 9.Bxc6+ Ke7 10.Bxa8 Qxa8",
        "i": "White rushes Bb5+Ne5 forgetting the d1 queen is pinned — take 7...Bxd1! and emerge up a Queen for Rook+Pawn.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You won White's queen for a rook and pawn after catching the greedy 7.Ne5? pin trick.",
          "b": "Keep the center closed enough for your king to tuck safely via ...Ke7–f6/g6 or ...f6.",
          "r": "Develop ...Nf6, ...Bd6, ...Rc8 and use your queen to pick off White's loose queenside pawns.",
          "w": "Don't let White's knights fork your e7 king — keep c6 and d5 covered while you consolidate.",
          "a": [
            "b:g8-f6",
            "b:f8-d6",
            "r:d1"
          ]
        },
        "t": "trap"
      }
    ]
  },
  {
    "id": "qg",
    "name": "QGD",
    "side": "b",
    "lines": [
      {
        "id": "qg_tart_bg5",
        "n": "Tartakower 4.Bg5",
        "m": "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bh4 b6 8.Be2 Bb7 9.Bxf6 Bxf6 10.cxd5 exd5",
        "i": "Classic Tartakower: ...b6 + ...Bb7 solves the light bishop cleanly.",
        "k": "",
        "leg": "qg0",
        "p": {
          "st": "Open Center",
          "g": "You have the bishop pair and a rock-solid center; your b7 bishop eyes the long diagonal.",
          "b": "Push ...c5 (after ...Nd7 or ...Qe7) to open the long diagonal for your b7 bishop and create active hanging pawns.",
          "r": "Develop ...Nd7, ...Qe7/...Re8, and ...Rad8/...Rac8 to back up the ...c5 break.",
          "w": "White wants b4 (to clamp down on c5) or O-O + Rc1—prepare ...c5 before White locks the queenside.",
          "a": [
            "g:c7-c5",
            "b:b8-d7",
            "r:d4",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_exch",
        "n": "Exchange 4.cxd5",
        "m": "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 c6 6.e3 Be7 7.Bd3 Nbd7 8.Qc2 O-O 9.Nge2 Re8 10.O-O Nf8",
        "i": "Classic Carlsbad regroup: ...Re8 + ...Nf8 protects h7 and clears the c8 bishop.",
        "k": "",
        "leg": "qg1",
        "p": {
          "st": "Carlsbad",
          "g": "Carlsbad pawn structure: White owns the queenside (minority attack), you own the kingside and e4.",
          "b": "Look for ...g6 + ...Ng7–f5 (trading off White's strong d3 bishop!) or ...c5 only when fully prepared.",
          "r": "Jump ...Ne4 to trade pieces, or route ...Nf8–g6/e6 and ...Be6/...Bd6 to build kingside counterplay.",
          "w": "White's main plan is Rab1 + b4–b5 to create a weak c6 pawn—meet b4 with ...a6 or counterattack on the kingside first!",
          "a": [
            "b:f6-e4",
            "b:f8-e6",
            "r:e4",
            "r:b4"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_5bf4",
        "n": "5.Bf4",
        "m": "1.d4 d5 2.c4 e6 3.Nf3 Nf6 4.Nc3 Be7 5.Bf4 O-O 6.e3 c5 7.dxc5 Bxc5 8.Qc2 Nc6 9.a3 Qa5",
        "i": "Strike immediately with ...c5 against 5.Bf4; ...Qa5 pins the a3 pawn and activates.",
        "k": "",
        "leg": "qg2",
        "p": {
          "st": "Open Center",
          "g": "Active, open middlegame where your pieces fly out and White's king is still uncastled.",
          "b": "Push ...dxc4 or ...Rd8 + ...e5 if White plays passively.",
          "r": "Put ...Be7/...Rd8 on the d-file, develop ...Bd7, and eye ...d4 or ...Nb4 tactics.",
          "w": "White wants Rd1 and Be2 + O-O—keep the pressure on a3/c3 so White doesn't consolidate easily.",
          "a": [
            "b:f8-d8",
            "b:c8-d7",
            "r:c3",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_catalan",
        "n": "Catalan 3.g3",
        "m": "1.d4 d5 2.c4 e6 3.g3 Nf6 4.Bg2 Be7 5.Nf3 O-O 6.O-O dxc4 7.Qc2 a6 8.Qxc4 b5 9.Qc2 Bb7",
        "i": "Gain tempo with ...a6 + ...b5 and neutralize White's g2 monster with ...Bb7.",
        "k": "",
        "leg": "qg3",
        "p": {
          "st": "Open Center",
          "g": "Your light-squared bishop is a monster on b7, directly challenging White's Catalan bishop.",
          "b": "Strike with ...c5 (after ...Nbd7 or ...Be4) to liquidate the center and equalize completely.",
          "r": "Develop ...Nbd7, ...Rc8 (lining up on the c-file against Qc2!), and ...c5.",
          "w": "White wants Bd2 + Ba5 or Bf4 + Rc1 targeting c7—get ...c5 in promptly.",
          "a": [
            "g:c7-c5",
            "b:a8-c8",
            "r:c2",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_london",
        "n": "vs London 2.Bf4",
        "m": "1.d4 d5 2.Bf4 c5 3.e3 Nc6 4.c3 Qb6 5.Qb3 c4 6.Qc2 Bf5 7.Qc1 e6 8.Nd2 Nf6 9.Ngf3 h6",
        "i": "Punish early Bf4 with ...c5 + ...Qb6 + ...c4 + ...Bf5; ...h6 gives Bf5 a retreat.",
        "k": "",
        "leg": "qg4",
        "p": {
          "st": "Space Edge",
          "g": "You grabbed huge queenside space with ...c4 and kicked White's queen all the way back to c1.",
          "b": "Push ...b5–b4 (backed by ...a5 and ...Be7 + ...O-O) to rip open White's queenside.",
          "r": "Develop ...Be7, ...O-O, ...Rfc8, and tuck ...Bh7 if White tries Nh4.",
          "w": "White wants e4 (central break) or b3 to undermine ...c4—keep e4 controlled and meet b3 with ...cxb3 or ...Qa5.",
          "a": [
            "g:b7-b5",
            "b:f8-e7",
            "r:b2",
            "r:c3"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_jobava",
        "n": "vs Jobava London 2.Nc3",
        "m": "1.d4 d5 2.Nc3 Nf6 3.Bf4 c5 4.e3 cxd4 5.exd4 a6 6.Nf3 Nc6",
        "i": "Hit the center with ...c5 and stop Nb5–c7 forks with ...a6 before ...Nc6.",
        "k": "",
        "leg": "qg5",
        "p": {
          "st": "Carlsbad",
          "g": "Reversed Carlsbad where White's knight on c3 blocks their own c-pawn, giving you easy play.",
          "b": "Push ...b5–b4 later, or play ...e6 + ...Bd6 to trade off White's prized f4 bishop.",
          "r": "Develop ...Bg4 (or ...Bf5), ...e6, ...Bd6, ...O-O, and put rooks on c8.",
          "w": "White wants Ne5 + g4 + h4 (kingside attack)—keep your center rock solid and counter on the c-file.",
          "a": [
            "b:c8-g4",
            "b:f8-d6",
            "r:f4",
            "r:c3"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_tart_bxf6",
        "n": "Tartakower 7.Bxf6",
        "m": "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bxf6 Bxf6 8.Rc1 c6 9.Bd3 Nd7 10.O-O dxc4 11.Bxc4 e5",
        "i": "Prepare and unleash ...e5 to wake up your bishop pair.",
        "k": "",
        "leg": "qg7",
        "p": {
          "st": "Open Center",
          "g": "You have the bishop pair and just opened the center with ...e5 to activate both bishops.",
          "b": "Trade on d4 (...exd4) or push ...c5 once your c8 bishop is developed.",
          "r": "Develop ...Qe7, ...Rd8, and ...Nb6/...Bg4 to pressure d4 and f3.",
          "w": "White wants d5 (grabbing space) or Ne4—meet d5 with ...Nb6 and keep your bishops alive.",
          "a": [
            "b:d8-e7",
            "b:f8-d8",
            "r:d4",
            "r:c4"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_tart_rc1",
        "n": "Tartakower 8.Rc1",
        "m": "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bh4 b6 8.Rc1 Bb7 9.Be2 Nbd7 10.cxd5 exd5 11.O-O c5",
        "i": "Classic Tartakower ...c5 break creating dynamic hanging pawns.",
        "k": "",
        "leg": "qg8",
        "p": {
          "st": "Open Center",
          "g": "Dynamic hanging pawns on c5/d5 give you active piece play and open diagonals for Bb7.",
          "b": "Push ...c4 (to gain space) or ...d4 (to blow open the long diagonal) when White's pieces drift.",
          "r": "Place rooks on c8 and e8, tuck ...Ne4 if allowed, and keep your bishop pair active.",
          "w": "White wants dxc5 bxc5 followed by blockading c5/d5—keep your pawns mobile and defended.",
          "a": [
            "b:a8-c8",
            "b:f8-e8",
            "r:c5",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_exch_qc2",
        "n": "Exchange 6.Qc2",
        "m": "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 c6 6.Qc2 Be7 7.e3 Nbd7 8.Bd3 O-O 9.Nf3 Re8 10.O-O Nf8",
        "i": "Same Carlsbad regroup (...Re8 + ...Nf8) against 6.Qc2.",
        "k": "",
        "leg": "qg9",
        "p": {
          "st": "Carlsbad",
          "g": "Carlsbad structure: your ...Nf8 guards h7 and frees c8 for your bishop.",
          "b": "Consider ...g6 + ...Ng7–f5 to trade off White's strong d3 bishop.",
          "r": "Play ...Ne4 (trading pieces), ...Be6, and ...Ng6/...Ne6 to build kingside play.",
          "w": "White wants Rab1 + b4–b5—meet b4 with ...a6 and counterattack in the center/kingside.",
          "a": [
            "b:f6-e4",
            "b:c8-e6",
            "r:e4",
            "r:c6"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_exch_bf4",
        "n": "Exchange 5.Bf4",
        "m": "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bf4 c6 6.e3 Bf5 7.Nge2 Nbd7 8.Ng3 Bg6",
        "i": "Bf4 lets your light bishop out to f5 for free; drop to g6 if attacked.",
        "k": "",
        "leg": "qg10",
        "p": {
          "st": "Carlsbad",
          "g": "Super comfortable Carlsbad where your \"problem\" light bishop is already active outside the chain.",
          "b": "Prepare ...c5 later once castled, or ...h5–h4 if White overcommits on the kingside.",
          "r": "Develop ...Be7, ...O-O, ...Re8, and ...Nf8–e6 to challenge White's f4 bishop.",
          "w": "White wants h4–h5 to trap your g6 bishop—always meet h4 with ...h6 or ...h5 immediately!",
          "a": [
            "b:f8-e7",
            "g:h7-h6",
            "r:f4",
            "r:g6"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_catalan_a4",
        "n": "Catalan 8.a4",
        "m": "1.d4 d5 2.c4 e6 3.g3 Nf6 4.Bg2 Be7 5.Nf3 O-O 6.O-O dxc4 7.Qc2 a6 8.a4 Bd7 9.Qxc4 Bc6 10.Bg5 a5",
        "i": "When a4 stops ...b5, route ...Bd7–c6 to contest the long diagonal and grab b4 with ...a5.",
        "k": "",
        "leg": "qg11",
        "p": {
          "st": "Open Center",
          "g": "Your c6 bishop neutralizes White's g2 bishop, and b4 is now a permanent outpost for your knight.",
          "b": "Prepare ...c5 (or ...Bd5) once your queenside knight reaches b4.",
          "r": "Route ...Na6–b4 (hitting Qc4 and dominating the queenside), then ...Bd5 and ...Rc8.",
          "w": "White wants Nc3 + e4 to build a big center—keep pressure on d4 and c3.",
          "a": [
            "b:b8-a6",
            "b:a6-b4",
            "r:b4",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_london_bg4",
        "n": "London 4.Nf3 Bg4",
        "m": "1.d4 d5 2.Bf4 c5 3.e3 Nc6 4.Nf3 Bg4 5.c3 cxd4 6.exd4 e6 7.Bd3 Bd6 8.Bxd6 Qxd6",
        "i": "Pin Nf3 with ...Bg4 and trade off White's key London bishop with ...Bd6. Stockfish: equal.",
        "k": "",
        "leg": "qg12",
        "p": {
          "st": "Carlsbad",
          "g": "White's signature London bishop is gone, leaving a super easy Carlsbad structure for Black.",
          "b": "Push ...b5–b4 (minority attack) after ...Nge7 + ...O-O + ...Rab8.",
          "r": "Develop ...Nge7, ...O-O, ...Rab8/...Rfc8, and watch for ...e5 breaks if White gets passive.",
          "w": "White wants Nbd2, O-O, Re1, and Ne5—keep your kingside solid and roll the queenside.",
          "a": [
            "g:b7-b5",
            "b:g8-e7",
            "r:c3"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_london_2nf3",
        "n": "London via 2.Nf3",
        "m": "1.d4 d5 2.Nf3 Nf6 3.Bf4 c5 4.e3 Nc6 5.c3 Qb6 6.Qb3 c4 7.Qc2 Bf5 8.Qc1 e6 9.Nbd2 h6",
        "i": "Same anti-London recipe with ...Nf6 already played.",
        "k": "",
        "leg": "qg13",
        "p": {
          "st": "Space Edge",
          "g": "Identical queenside space advantage with ...c4 and White's queen pushed back to c1.",
          "b": "Expand with ...b5–b4 supported by ...a5 and ...Be7 + ...O-O.",
          "r": "Develop ...Be7, ...O-O, ...Rfc8, and keep ...Bh7 ready if White plays Nh4.",
          "w": "Watch for White's b3 or e4 breaks—keep e4 controlled and meet b3 actively.",
          "a": [
            "g:b7-b5",
            "b:f8-e7",
            "r:b2"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_5cxd5_bf4",
        "n": "5.cxd5 + Bf4",
        "m": "1.d4 d5 2.c4 e6 3.Nf3 Nf6 4.Nc3 Be7 5.cxd5 exd5 6.Bf4 c6 7.Qc2 g6 8.e3 Bf5",
        "i": "Use ...g6 to enable ...Bf5 anyway, trading off your bad bishop.",
        "k": "",
        "leg": "qg14",
        "p": {
          "st": "Carlsbad",
          "g": "You solved your light bishop with ...Bf5 while keeping a rock-solid center.",
          "b": "Prepare ...c5 later or play ...Nbd7 + ...O-O + ...Re8.",
          "r": "Trade on d3 if White plays Bd3, then ...Nbd7, ...O-O, and ...Re8/...Rc8.",
          "w": "...g6 slightly softens the dark squares around your king—keep ...Kg7 or ...Re8 + ...Bf8 handy if White pushes h4.",
          "a": [
            "b:b8-d7",
            "b:e8-g8",
            "r:d3",
            "r:c2"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_bdg",
        "n": "Blackmar-Diemer 2.e4",
        "m": "1.d4 d5 2.e4 dxe4 3.Nc3 Nf6 4.f3 exf3 5.Nxf3 e6 6.Bd3 c5",
        "i": "Accept the gambit pawn, stay solid with ...e6, and counter-strike with ...c5.",
        "k": "",
        "leg": "qg15",
        "p": {
          "st": "Open Center",
          "g": "You are a clean pawn up and hitting White's center before their attack even starts.",
          "b": "Trade ...cxd4 (or push ...c4) to destroy White's central support and open lines.",
          "r": "Develop ...Nc6, ...Be7, ...O-O, and trade pieces—White has no real compensation.",
          "w": "White wants O-O, Qe1–h4, and Bg5—trade queens or minor pieces whenever offered.",
          "a": [
            "g:c5-d4",
            "b:b8-c6",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_blunder_elephant",
        "n": "Blunder 7.Nxd5?? (Elephant Trap)",
        "m": "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 Nbd7 6.cxd5 exd5 7.Nxd5 Nxd5 8.Bxe7 Qxe7",
        "i": "Punishes greedy 7.Nxd5?? (forgetting Be7 shields d5!) by winning a full knight.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You are a full knight up in a queenless middlegame—completely winning.",
          "b": "Open lines slowly with ...c5 only after your rooks are connected.",
          "r": "Bring ...Re8, ...N7f6, ...Be6, and ...Kd7/...Rc8 to trade down to a trivial endgame.",
          "w": "Don't hang your d5 knight to e4—just retreat ...N5f6 and simplify everything.",
          "a": [
            "b:h8-e8",
            "b:d5-f6",
            "r:d5"
          ]
        },
        "t": "trap"
      },
      {
        "id": "qg_blunder_london_nc3",
        "n": "Blunder London 4.Nc3? Qb6",
        "m": "1.d4 d5 2.Bf4 c5 3.e3 Nc6 4.Nc3 cxd4 5.exd4 Qb6",
        "i": "Punishes 4.Nc3? (forgetting c3!) by hitting b2 and d4 at the same time.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "White's d4 and b2 pawns are both hanging while Nb5 tactics can be met cleanly.",
          "b": "Push ...e6 and ...a6 (stopping Nb5!) after grabbing a pawn or forcing White into passive defense.",
          "r": "Take ...Qxd4 or ...Qxb2 (if 6.Nb5, play 6...e5! 7.dxe5 Bb4+ or 6...Rb8/a6). Keep developing ...Nf6 + ...Bf5.",
          "w": "Watch out for 6.Nb5 threatening Nc7+! Meet 6.Nb5 with 6...e5! or 6...a6.",
          "a": [
            "b:b6-d4",
            "b:b6-b2",
            "r:d4",
            "r:b2"
          ]
        },
        "t": "trap"
      },
      {
        "id": "qg_4nf3_bg5",
        "n": "4.Nf3 Be7 5.Bg5 (→ Tartakower)",
        "m": "1.d4 d5 2.c4 e6 3.Nf3 Nf6 4.Nc3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6 8.Be2 Bb7",
        "i": "Transposes straight into your Tartakower QGD setup.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Bishop pair and solid center with ...b6 + ...Bb7 solving the light bishop.",
          "b": "Push ...c5 after ...Nd7 or ...Qe7 to open the long diagonal.",
          "r": "Develop ...Nd7, ...Qe7/...Re8, and ...Rac8.",
          "w": "White wants cxd5 exd5 + Rc1—prepare ...c5 promptly.",
          "a": [
            "g:c7-c5",
            "b:b8-d7",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_4g3",
        "n": "3.Nf3 Nf6 4.g3 (→ Catalan)",
        "m": "1.d4 d5 2.c4 e6 3.Nf3 Nf6 4.g3 Be7 5.Bg2 O-O 6.O-O dxc4 7.Qc2 a6 8.Qxc4 b5 9.Qc2 Bb7",
        "i": "Transposes directly into your Catalan ...a6 + ...b5 + ...Bb7 setup.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Your b7 bishop neutralizes White's Catalan bishop on the long diagonal.",
          "b": "Strike with ...c5 after ...Nbd7 to equalize completely.",
          "r": "Develop ...Nbd7, ...Rc8, and ...c5.",
          "w": "White wants Bf4 + Rc1 hitting c7—get ...c5 in cleanly.",
          "a": [
            "g:c7-c5",
            "b:a8-c8",
            "r:c2"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_colle",
        "n": "Colle 3.e3",
        "m": "1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5 5.b3 Nc6 6.O-O Bd6",
        "i": "Against the Colle System, hit the center with ...c5 and develop ...Nc6 + ...Bd6.",
        "k": "",
        "p": {
          "st": "Symmetrical",
          "g": "Active pieces contesting e5 and d4 against White's passive Colle setup.",
          "b": "Play ...O-O, ...Qe7, and ...e5 (or ...cxd4 exd4) to seize central space.",
          "r": "Put ...Re8 and ...Rd8 in the center; meet dxc5 with ...Bxc5.",
          "w": "White wants Bb2, Nbd2, and Ne5 + f4—contest e5 with ...Qc7 or ...Bd6.",
          "a": [
            "g:e6-e5",
            "b:e8-g8",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "qg_london_3nf3",
        "n": "London 2.Bf4 c5 3.Nf3",
        "m": "1.d4 d5 2.Bf4 c5 3.Nf3 Nc6 4.e3 Bg4 5.c3 cxd4 6.exd4 e6 7.Bd3 Bd6 8.Bxd6 Qxd6",
        "i": "Against the 3.Nf3 London move order, develop ...Nc6, pin with ...Bg4 before ...e6, relieve tension with ...cxd4, and trade off Bf4 via ...Bd6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Carlsbad",
          "g": "Active Carlsbad-type structure where Black already traded off White's best bishop and freed c8.",
          "b": "Prepare ...Nge7, ...O-O, and the classic ...b5-b4 minority attack on the queenside.",
          "r": "Place ...Rae8/...Rfe8 or ...Rb8 behind ...b5; consider ...f6 and ...e5 if White stays passive.",
          "w": "Don't forget to castle early; watch out for Ne5 hitting g4/c6.",
          "a": [
            "g:b7-b5",
            "b:e8-g8",
            "r:e4"
          ]
        }
      },
      {
        "id": "qg_london_5qc2",
        "n": "London 5.Qc2 (avoiding Qb3)",
        "m": "1.d4 d5 2.Bf4 c5 3.e3 Nc6 4.c3 Qb6 5.Qc2 Nf6 6.Nd2 Bf5 7.Qc1 Rc8 8.Ngf3 e6",
        "i": "When White ducks Qb3 with 5.Qc2, seize the tempo with ...Bf5 (hitting the queen!) and bring ...Rc8 to X-ray c3 and c1.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Black gains free development tempos against the awkward c2/c1 queen and dominates the c-file.",
          "b": "Strike ...cxd4 or push ...c4 if useful; follow with ...Be7 and ...O-O.",
          "r": "Rooks belong on c8 (targeting c3) and e8; watch for ...Nb4 tactical shots if White ignores the c-file.",
          "w": "Check 5.Qb3 vs 5.Qc2: if White ever leaves c1 lined up with your rook, tactics with ...cxd4 and ...Nxd4 appear.",
          "a": [
            "b:c8-c3",
            "g:c5-d4",
            "r:c3",
            "r:c1"
          ]
        }
      }
    ]
  },
  {
    "id": "si",
    "name": "Sicilian (Alapin)",
    "side": "w",
    "lines": [
      {
        "id": "si_nf6",
        "n": "2...Nf6 (main line)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5",
        "i": "Kick with e5, build d4+e5, and pin c6 with Bb5 to pressure d6.",
        "k": "",
        "leg": "si0",
        "p": {
          "st": "Space Edge",
          "g": "Big central pawn duo (d4+e5) and active pieces; Black's b6 knight is slightly offside.",
          "b": "Look for d4–d5 (winning space or the pinned c6 knight) or e5xd6 followed by Nc3.",
          "r": "Castle O-O, play Nc3 (or Qe2), Re1, and Bf4/Bg5 to dominate the center.",
          "w": "Black wants ...dxe5 Nxe5 and ...Bd7 to break the pin—keep pressure on c6 and d5.",
          "a": [
            "g:d4-d5",
            "b:e1-g1",
            "r:c6",
            "r:d6"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_d5",
        "n": "2...d5 (immediate break)",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 Nf6 5.Nf3 e6 6.Be2 Nc6 7.O-O",
        "i": "Develop smoothly and kick Black's centralized queen later with Nc3.",
        "k": "",
        "leg": "si1",
        "p": {
          "st": "IQP",
          "g": "Usually leads to an IQP on d4 where you get effortless development and a strong initiative.",
          "b": "Push c4 (after ...cxd4 cxd4) or d4–d5 if Black leaves their king in the center.",
          "r": "Play Be3, Na3–c2 (or Nc3 kicking Qd5), and put rooks on c1 and d1.",
          "w": "Black wants ...cxd4 cxd4 and ...Be7 + ...O-O to blockade d4—use your lead in development before they castle.",
          "a": [
            "b:c1-e3",
            "b:b1-a3",
            "r:d5",
            "r:c5"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_e6",
        "n": "2...e6 (French setup)",
        "m": "1.e4 c5 2.c3 e6 3.d4 d5 4.e5 Nc6 5.Nf3 Qb6 6.a3 c4 7.Nbd2",
        "i": "Favorable Advance French; a3 prepares b4 and Nbd2 reroutes cleanly.",
        "k": "",
        "leg": "si2",
        "p": {
          "st": "French Chain",
          "g": "Closed queenside chain where you have more kingside space and a clear plan on both wings.",
          "b": "Push b3 (to undermine Black's c4 wedge) or f4–f5 on the kingside after castling.",
          "r": "Develop Be2, O-O, and route Nbd2–f1–g3 (or g3 + Bh3) to build a kingside attack.",
          "w": "Black wants ...Na5 + ...Bd7 + ...O-O-O—open the queenside with b3 if they castle long!",
          "a": [
            "g:b2-b3",
            "b:f1-e2",
            "r:c4",
            "r:f7"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_nc6_gambit",
        "n": "2...Nc6 3.d4 cxd4",
        "m": "1.e4 c5 2.c3 Nc6 3.d4 cxd4 4.cxd4 d5 5.exd5 Qxd5 6.Nf3 Bg4 7.Nc3 Bxf3 8.gxf3 Qxd4 9.Qxd4 Nxd4 10.Nb5",
        "i": "Sound endgame gambit: 10.Nb5 threatens Nc7+ with huge activity. Stockfish: ~+0.4.",
        "k": "g",
        "leg": "si3",
        "p": {
          "st": "Gambit Attack",
          "g": "Queens are off and you have doubled f-pawns, but your bishop pair and Nb5–c7+ threats dominate.",
          "b": "Use f4 later to activate your light bishop and restrict Black's knights.",
          "r": "Bring Be3 (hitting d4 and a7), O-O-O (or Rc1), and dominate the open c- and d-files.",
          "w": "Black wants ...Nxb5 Bxb5+ Kd8 and ...e6 to untangle—keep checking and hitting c7/a7.",
          "a": [
            "b:b5-c7",
            "b:c1-e3",
            "r:c7",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_g6",
        "n": "2...g6 (fianchetto)",
        "m": "1.e4 c5 2.c3 g6 3.d4 cxd4 4.cxd4 d5 5.exd5 Nf6 6.Nc3 Nxd5 7.Bc4 Nb6 8.Bb3 Bg7 9.Nf3 O-O 10.O-O",
        "i": "Active Bb3 pointing straight at f7 while Black's g7 bishop is blunted.",
        "k": "",
        "leg": "si4",
        "p": {
          "st": "IQP",
          "g": "Dynamic IQP on d4 where your pieces are super active and Black's b6 knight is passive.",
          "b": "Push d4–d5 when Black's pieces aren't watching, or h3 + Re1 to build central pressure.",
          "r": "Bring Re1, Bg5/Be3, and Qd2 + Bh6 to trade off Black's prized g7 bishop.",
          "w": "Black wants ...Nc6 + ...Bg4 to gang up on d4—play h3 to stop ...Bg4.",
          "a": [
            "g:h2-h3",
            "b:f1-e1",
            "r:f7",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_nf6_e6",
        "n": "2...Nf6 5...e6",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 e6 6.cxd4 d6 7.Bc4 Nc6 8.O-O Be7 9.Qe2 O-O 10.Nc3",
        "i": "Keep the d4+e5 center; Nc3 challenges Black's best piece on d5.",
        "k": "",
        "leg": "si5",
        "p": {
          "st": "Space Edge",
          "g": "Clean central space advantage with Qe2 overprotecting e5 and rooks ready for the center.",
          "b": "After ...Nxc3 bxc3, you have a monster center ready for c4 + d5 or a kingside attack with Bd3 + Qe4.",
          "r": "Bring Rd1, Bd3, and Qe4 (threatening Qxh7#!) if Black trades on c3.",
          "w": "Black wants ...dxe5 dxe5 and ...Nxc3 to simplify—keep your attacking pieces aimed at h7.",
          "a": [
            "b:c4-d3",
            "b:e2-e4",
            "r:d5",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_nf6_d6",
        "n": "2...Nf6 5...d6",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 d6 6.cxd4 Nc6 7.Bc4 Nb6 8.Bb5",
        "i": "Transposes directly into the Alapin main line.",
        "k": "",
        "leg": "si6",
        "p": {
          "st": "Space Edge",
          "g": "Big d4+e5 center with a strong pin on c6 and fast development.",
          "b": "Look for d4–d5 breaks or e5xd6 to open the e-file.",
          "r": "Castle O-O, develop Nc3, Re1, and Bf4/Bg5.",
          "w": "Black wants ...dxe5 and ...Bd7 to untangle—keep pressure on c6.",
          "a": [
            "g:d4-d5",
            "b:e1-g1",
            "r:c6",
            "r:d6"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_d5_nc6",
        "n": "2...d5 4...Nc6",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 Nc6 5.Nf3 Bg4 6.Be2 cxd4 7.cxd4 e6 8.h3 Bh5 9.Nc3 Qa5 10.O-O",
        "i": "Break the pin with Be2, kick the queen with Nc3, and enjoy an active IQP.",
        "k": "",
        "leg": "si7",
        "p": {
          "st": "IQP",
          "g": "Active IQP middlegame where your king is safely castled and Black is still uncastled.",
          "b": "Push d4–d5! Since Black's king is still on e8, opening the center is very strong.",
          "r": "Bring Be3, Qb3 (hitting b7!), and Rfd1/Rac1.",
          "w": "Black wants ...Nf6, ...Be7, and ...O-O to blockade d5—strike with Qb3 or d5 before they finish.",
          "a": [
            "g:d4-d5",
            "b:d1-b3",
            "r:b7",
            "r:e8"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_e5",
        "n": "2...e5 (Italian style)",
        "m": "1.e4 c5 2.c3 e5 3.Nf3 Nc6 4.Bc4 Be7 5.d3 Nf6 6.O-O O-O 7.Re1 d6 8.h3",
        "i": "...e5 creates a permanent hole on d5; play it like a dream Italian.",
        "k": "",
        "leg": "si8",
        "p": {
          "st": "Symmetrical",
          "g": "Black's ...c5 + ...e5 structure left a giant permanent hole on d5.",
          "b": "Prepare a4 or b4 on the queenside, or d4 when Black's pieces are passive.",
          "r": "Run Nbd2–f1–e3–d5 (planting a monster knight on d5!) and bring Be3.",
          "w": "Black wants ...Be6 to trade your c4 bishop and ...d5—keep control of d5.",
          "a": [
            "b:b1-d2",
            "b:d2-f1",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_d6",
        "n": "2...d6 (Bd3 setup)",
        "m": "1.e4 c5 2.c3 d6 3.d4 Nf6 4.Bd3 cxd4 5.cxd4 g6 6.Nc3 Bg7 7.h3 O-O 8.Nf3",
        "i": "Big d4+e4 pawn center with Bd3 shielding e4. Stockfish: ~+0.7 White.",
        "k": "",
        "leg": "si9",
        "p": {
          "st": "Space Edge",
          "g": "Full classical d4+e4 pawn center with easy development and zero weaknesses.",
          "b": "Push e5 (once castled and rooks are ready) to drive Black's f6 knight away and start a kingside attack.",
          "r": "Castle O-O, put Be3 + Qd2 (eyeing Bh6 to trade off g7), and bring Re1/Rc1.",
          "w": "Black wants ...Nc6 + ...e5 or ...Bg4—h3 already stopped ...Bg4, so castle and prepare e5.",
          "a": [
            "b:e1-g1",
            "b:c1-e3",
            "g:e4-e5",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_blunder_dxc3",
        "n": "Blunder 5...dxc3? 6.Qxd5!",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 dxc3 6.Qxd5",
        "i": "Super common blitz blunder: Black takes on c3 forgetting their d5 knight is hanging!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You just won a full knight on move 6—completely winning.",
          "b": "No fancy breaks needed; develop cleanly and trade pieces.",
          "r": "Recapture Nxc3 (or Bc4 hitting f7!), castle O-O, and trade down.",
          "w": "Watch for ...cxb2 Bxb2—don't panic, just recapture or develop Bc4 + O-O and stay a piece up.",
          "a": [
            "b:b1-c3",
            "b:f1-c4",
            "r:c3",
            "r:f7"
          ]
        },
        "t": "trap"
      },
      {
        "id": "si_2b6",
        "n": "2...b6?! (Full center)",
        "m": "1.e4 c5 2.c3 b6 3.d4 Bb7 4.Bd3 Nf6 5.Qe2 e6 6.Nf3",
        "i": "Claim the full center with d4, defend e4 with Bd3 + Qe2, and enjoy huge space.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a dream d4+e4 center while Black’s queenside is slow.",
          "b": "Push e5 (when Nf6 has no good square) or O-O + Nbd2.",
          "r": "Castle O-O, develop Nbd2, and bring Re1.",
          "w": "Black wants ...cxd4 cxd4 d5—meet ...d5 with e5!",
          "a": [
            "g:e4-e5",
            "b:e1-g1",
            "r:b7"
          ]
        },
        "t": "extra"
      },
      {
        "id": "si_2qa5",
        "n": "2...Qa5?! (Queen sortie)",
        "m": "1.e4 c5 2.c3 Qa5 3.Nf3 Nc6 4.Bc4 e6 5.O-O",
        "i": "Ignore the early ...Qa5 pin; develop Nf3, Bc4, and castle cleanly before pushing d4.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "You are ahead in development and ready to strike with d4.",
          "b": "Play d4 next (after O-O, c3+d4 is unstoppable!) and gain tempo on Qa5.",
          "r": "Develop d4, Re1, and Bd2/Nbd2.",
          "w": "Watch ...cxd4 cxd4 b5—drop Bc4 to b3 and keep d4 strong.",
          "a": [
            "g:d2-d4",
            "b:f1-e1",
            "r:a5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "si_nc6_d5",
        "n": "2...Nc6 3...d5 (→ 2...d5)",
        "m": "1.e4 c5 2.c3 Nc6 3.d4 d5 4.exd5 Qxd5 5.Nf3 Bg4 6.Be2 cxd4 7.cxd4 e6 8.h3 Bh5 9.Nc3",
        "i": "Transposes straight into your Alapin 2...d5 4...Nc6 IQP line.",
        "k": "",
        "p": {
          "st": "IQP",
          "g": "Active IQP on d4 where you kick Black's queen with tempo and castle first.",
          "b": "Push d4–d5 once castled if Black leaves their king on e8.",
          "r": "Play O-O, Be3, and Qb3/Rc1 to pressure b7 and c6.",
          "w": "Black wants ...Nf6, ...Be7, and ...O-O to blockade d5.",
          "a": [
            "g:d4-d5",
            "b:d1-b3",
            "r:b7"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_2a6",
        "n": "2...a6",
        "m": "1.e4 c5 2.c3 a6 3.d4 cxd4 4.cxd4 d5 5.e5 Bf5 6.Nc3 e6 7.Nf3",
        "i": "Against 2...a6, claim the full d4+e5 Advance French center with Nc3 already on its best square.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Dream Advance French structure where Nc3 is freely developed and ...a6 is mostly a wasted tempo.",
          "b": "Castle O-O and prepare f4–f5 or a3 + b4.",
          "r": "Develop Be2, O-O, Be3, and Rc1.",
          "w": "Black wants ...Nc6, ...Qb6, and ...Nge7–f5—protect d4 with Be3 and Qd2.",
          "a": [
            "b:f1-e2",
            "b:e1-g1",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "si_nf6_7e6",
        "n": "2...Nf6 7...e6 (Kingside Wedge)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 e6 8.O-O Be7 9.Qe2 O-O 10.Nc3 Nxc3 11.bxc3",
        "i": "2...Nf6 7...e6 (Kingside Wedge)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_nf6_7dxe5",
        "n": "2...Nf6 7...dxe5 (Early Capture)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 dxe5 8.dxe5 Be6 9.O-O",
        "i": "2...Nf6 7...dxe5 (Early Capture)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_nf6_8dxe5",
        "n": "2...Nf6 Main 8...dxe5 (Bishop Pair)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 10.Nxd7 Qxd7 11.Nc3 e6 12.O-O",
        "i": "2...Nf6 Main 8...dxe5 (Bishop Pair)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_nf6_5d3",
        "n": "2...Nf6 5...d3 (Free Development)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 d3 6.Bxd3 Nc6 7.O-O e6 8.Qe2 Be7 9.Rd1",
        "i": "2...Nf6 5...d3 (Free Development)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_nf6_e6_b6",
        "n": "2...Nf6 5...e6 6...b6 (Fianchetto)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 e6 6.cxd4 b6 7.Nc3 Nxc3 8.bxc3 Qc7 9.Bd2",
        "i": "2...Nf6 5...e6 6...b6 (Fianchetto)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_nf6_d6_e6_sac",
        "n": "2...Nf6 5...d6 6.Bc4 (8.e6! Gambit)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 d6 6.Bc4 Nb6 7.Bb5+ Bd7 8.e6 Bxb5 9.exf7+ Kxf7 10.Ng5+ Ke8 11.Qb3",
        "i": "2...Nf6 5...d6 6.Bc4 (8.e6! Gambit)",
        "k": "g",
        "t": "alt"
      },
      {
        "id": "si_d5_iqp_main",
        "n": "2...d5 Main IQP (7...cxd4)",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 Nf6 5.Nf3 e6 6.Be2 Nc6 7.O-O cxd4 8.cxd4 Be7 9.Nc3 Qd6 10.Nb5 Qd8 11.Bf4 Nd5 12.Bg3",
        "i": "2...d5 Main IQP (7...cxd4)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_d5_5bg4",
        "n": "2...d5 4...Nf6 5...Bg4 (12.Qb3)",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 Nf6 5.Nf3 Bg4 6.Be2 e6 7.h3 Bh5 8.O-O Nc6 9.Be3 cxd4 10.cxd4 Be7 11.Nc3 Qd6 12.Qb3",
        "i": "2...d5 4...Nf6 5...Bg4 (12.Qb3)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_d5_qa5_d5",
        "n": "2...d5 5...cxd4 7...Qa5 (8.d5!)",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 Nf6 5.Nf3 cxd4 6.cxd4 Nc6 7.Nc3 Qa5 8.d5 Nb4 9.Bb5+ Bd7 10.Bxd7+ Nxd7 11.O-O",
        "i": "2...d5 5...cxd4 7...Qa5 (8.d5!)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_d5_bxf3_trap",
        "n": "2...d5 Trap 7...Bxf3?? (8.Nxd5!)",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 cxd4 5.cxd4 Nc6 6.Nf3 Bg4 7.Nc3 Bxf3 8.Nxd5 Bxd1 9.Nc7+ Kd7 10.Nxa8 Bh5 11.Bf4",
        "i": "2...d5 Trap 7...Bxf3?? (8.Nxd5!)",
        "k": "p",
        "t": "trap"
      },
      {
        "id": "si_d5_5e5",
        "n": "2...d5 4...cxd4 5...e5 (Bishop Pair)",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 cxd4 5.cxd4 e5 6.Nc3 Bb4 7.Bd2 Bxc3 8.Bxc3 exd4 9.Qxd4 Qxd4 10.Bxd4",
        "i": "2...d5 4...cxd4 5...e5 (Bishop Pair)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_d5_3nf6",
        "n": "2...d5 3...Nf6 (4.Qa4+ Hold Pawn)",
        "m": "1.e4 c5 2.c3 d5 3.exd5 Nf6 4.Qa4+ Nbd7 5.c4 g6 6.Nc3 Bg7 7.Nf3 O-O 8.Be2",
        "i": "2...d5 3...Nf6 (4.Qa4+ Hold Pawn)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_e6_cxd4",
        "n": "2...e6 3...cxd4 (IQP Pressure)",
        "m": "1.e4 c5 2.c3 e6 3.d4 cxd4 4.cxd4 d5 5.exd5 exd5 6.Nf3 Nc6 7.Bb5 Bd6 8.O-O",
        "i": "2...e6 3...cxd4 (IQP Pressure)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_d6_qa4_trap",
        "n": "2...d6 Trap 4.dxc5 Nxe4?? (5.Qa4+)",
        "m": "1.e4 c5 2.c3 d6 3.d4 Nf6 4.dxc5 Nxe4 5.Qa4+",
        "i": "2...d6 Trap 4.dxc5 Nxe4?? (5.Qa4+)",
        "k": "p",
        "t": "trap"
      },
      {
        "id": "si_d6_cxd4",
        "n": "2...d6 3...cxd4 (Dream Center)",
        "m": "1.e4 c5 2.c3 d6 3.d4 cxd4 4.cxd4 Nf6 5.Nc3 g6 6.Nf3 Bg7 7.h3 O-O 8.Be3",
        "i": "2...d6 3...cxd4 (Dream Center)",
        "k": "",
        "t": "core"
      },
      {
        "id": "si_g6_bg7",
        "n": "2...g6 4...Bg7 (French Chain)",
        "m": "1.e4 c5 2.c3 g6 3.d4 cxd4 4.cxd4 Bg7 5.Nf3 d5 6.e5 Nc6 7.Nc3 Bg4 8.Be2",
        "i": "2...g6 4...Bg7 (French Chain)",
        "k": "",
        "t": "core"
      }
    ]
  },
  {
    "id": "dr",
    "name": "Sicilian Dragon",
    "side": "b",
    "lines": [
      {
        "id": "dr_yug_bc4_14a3_16nd5",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (14.a3 b4 16.Nd5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.h4 a5 14.a3 b4 15.axb4 axb4 16.Nd5 Nxd5 17.Bxg7 Kxg7 18.exd5 Kg8",
        "i": "Main Topalov-style Yugoslav line: trade on d4, storm with ...b5/...a5/...b4, simplify knights on d5, and tuck ...Kg8 safely.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Generate fast queenside counterplay with ...b5-b4 and ...a5 before White breaks through on the h-file.",
          "b": "...b5-b4 opening the a-file and undermining c3; ...h5 if White pushes h5.",
          "r": "Rc8 down the c-file, Bd7 eyeing a4/b5, and ...Kg8 tucking the king.",
          "w": "White wants h4-h5 plus Bxg7 and Qd4-h8 mating threats.",
          "a": [
            "g:b7-b5",
            "g:a7-a5",
            "b:f6-d5",
            "r:h5"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_14a3_16na2",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (16.Na2 Be6!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.h4 a5 14.a3 b4 15.axb4 axb4 16.Na2 Be6 17.Bxe6 fxe6 18.Qxb4 Ra8 19.Qb3 Qa5 20.Bxf6 Bxf6 21.Nb4 Kf7",
        "i": "When 16.Na2 hits b4, counter with 16...Be6! offering the b4 pawn to seize the a-file with ...Ra8 and ...Qa5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Trade off the dangerous Bb3 bishop and invade on the open a-file after ...Ra8 and ...Qa5.",
          "b": "...b4 already opened the a-file; follow with ...Ra8 and ...Qa5 hitting a2.",
          "r": "Be6 clearing Bb3, Ra8-Qa5 battery, and ...Kf7 securing the king.",
          "w": "White takes on b4 hoping to hold the queenside with Nb4 and Bxf6.",
          "a": [
            "b:d7-e6",
            "g:c8-a8",
            "g:d8-a5",
            "r:b4"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_14h5_15bd5",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (14.h5 a4 15.Bd5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.h4 a5 14.h5 a4 15.Bd5 e5 16.Be3 b4 17.Ne2 Qc7 18.hxg6 Nxd5 19.exd5 Bf5 20.gxh7+ Kh8 21.c3 bxc3 22.Nxc3 e4",
        "i": "Against 14.h5, push 14...a4! kicking Bb3; after 15.Bd5 hit back with ...e5, ...b4, ...Qc7, and ...Bf5 tearing open c2.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Ignore the h-pawn sacrifice and slam open White's castled king along the c-file with ...Qc7 and ...bxc3.",
          "b": "...a4 driving Bb3 back, ...e5 kicking Bd4, and ...b4/...bxc3 cracking c3.",
          "r": "Qc7 lining up on c2, Bf5 joining the attack, and ...e4 smashing the center.",
          "w": "White pushes hxg6/gxh7+ trying to clear the h-file for mate.",
          "a": [
            "g:a5-a4",
            "b:d8-c7",
            "b:d7-f5",
            "r:h7"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_14h5_15bxf6",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (14.h5 a4 15.Bxf6)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.h4 a5 14.h5 a4 15.Bxf6 Bxf6",
        "i": "If White grabs 15.Bxf6 before retreating Bb3, recapture 15...Bxf6 keeping Bb3 trapped; meet 16.hxg6 with 16...e6! shutting the diagonal.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Keep the Bb3 bishop trapped on b3 while retaining the dark-squared bishop on the long diagonal.",
          "b": "Meet 16.hxg6 with 16...e6! keeping f7 guarded, then ...axb3 wins material.",
          "r": "Bxf6 controlling d4 and g7, Rc8 ready on c3, and ...axb3.",
          "w": "Watch for hxg6 sacrifices opening the h-file before you play ...e6.",
          "a": [
            "g:g7-f6",
            "g:a4-b3",
            "r:b3",
            "r:h7"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4.",
          "29": "Keeps Bb3 trapped; meet 16.hxg6 with 16...e6!"
        }
      },
      {
        "id": "dr_yug_bc4_14a4",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (14.a4 bxa4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.h4 a5 14.a4 bxa4 15.Nxa4 Bxa4 16.Bxa4 Rc4 17.Bb3 Nxe4 18.fxe4 Rxd4 19.Qe3 Qb6 20.Rxd4 Bxd4",
        "i": "Meet 14.a4 with 14...bxa4, trade on a4, invade with ...Rc4, and answer 17.Bb3 with the tactic 17...Nxe4! winning the d4 bishop.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Punish White's attempt to freeze the queenside using the pin and deflection tactic 17...Nxe4!.",
          "b": "...bxa4 opening the a-file and undermining d4 via ...Rc4.",
          "r": "Rc4 hitting d4 and a4, then ...Nxe4 and ...Qb6 pin/skewering the board.",
          "w": "White tries Nxa4/Bxa4 to stall the pawn storm and trade queenside attackers.",
          "a": [
            "b:c8-c4",
            "g:f6-e4",
            "b:d8-b6",
            "r:d4"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_13kb1",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (13.Kb1 b4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.Kb1 b4 14.Nd5 Nxd5 15.Bxg7 Kxg7 16.Bxd5 Qb6",
        "i": "Against slow 13.Kb1, push 13...b4 immediately; after 14.Nd5 Nxd5 15.Bxg7 Kxg7 16.Bxd5, swing 16...Qb6 pressuring the center and queenside.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Seize queenside space immediately with ...b4 and activate the queen via ...Qb6 targeting b2 and d4.",
          "b": "...b4 kicking Nc3 away, followed by ...a5-a4 against Kb1.",
          "r": "Queen to b6 eyeing f2/b2 while Rc8 stays on the c-file.",
          "w": "White hopes Bxg7 and Bxd5 slows your attack after Kb1.",
          "a": [
            "g:b5-b4",
            "b:d8-b6",
            "g:a7-a5",
            "r:b2"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_13nd5",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (13.Nd5 Nxd5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.Nd5 Nxd5 14.Bxg7 Kxg7 15.exd5 a5 16.a3 Qb6 17.h4 h5",
        "i": "After 13.Nd5 Nxd5 14.Bxg7 Kxg7 15.exd5, clamp down with 15...a5, 16...Qb6, and 17...h5 stopping White's h-file attack cold.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Neutralize White's kingside play with ...h5 while keeping a raging queenside attack with ...a5-a4 and ...Qb6.",
          "b": "...a5-a4 pushing back Bb3 and ...h5 locking the kingside.",
          "r": "Qb6 eyeing d4/b2 with Rc8 dominating the c-file.",
          "w": "White wants h4-h5 opening lines toward your exposed king on g7.",
          "a": [
            "g:a7-a5",
            "b:d8-b6",
            "g:h7-h5",
            "r:h5"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_13g4",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (13.g4 a5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.g4 a5 14.g5 Nh5 15.Bxg7 Kxg7 16.a3 b4 17.axb4 axb4",
        "i": "When White rushes 13.g4, hit back immediately with 13...a5! and retreat 14...Nh5; once the bishops trade, ...b4 opens the a-file.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Race ...a5 and ...b4 straight down the queenside while ...Nh5 takes the sting out of White's g-pawn push.",
          "b": "...a5-a4 and ...b4 smashing through on the a- and c-files.",
          "r": "Nh5 blocking h4-h5/f4 ideas while Rc8 supports queenside breaks.",
          "w": "White plans g5, h4, and Bxg7 trying to pull your king forward.",
          "a": [
            "g:a7-a5",
            "b:f6-h5",
            "g:b5-b4",
            "r:g5"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_13bxa7_b3",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (13.Bxa7 b4 19.b3)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.Bxa7 b4 14.Ne2 Qa5 15.Bd4 e5 16.Be3 d5 17.exd5 Ba4 18.Bxa4 Qxa4 19.b3 Qxa2 20.c3 Qxb3 21.Qc2 Qa3+ 22.Qb2 Nxd5",
        "i": "If White grabs the poisoned pawn 13.Bxa7, trap the attack with ...b4, ...Qa5, ...e5, ...d5, and ...Ba4; meet 19.b3 with ...Qxa2! crashing in.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Punish greedy 13.Bxa7 by ripping open the center (...e5, ...d5) and sacrificing around White's king.",
          "b": "...b4 kicking Ne2, ...e5 and ...d5 blasting open the position.",
          "r": "Qa5-a4 battery, Ba4 deflecting Bb3, and ...Qxa2 mate threats.",
          "w": "White tries to survive a pawn up by playing b3 and c3.",
          "a": [
            "g:b5-b4",
            "b:d8-a5",
            "b:a5-a2",
            "r:a2"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_13bxa7_kb1",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (13.Bxa7 b4 19.Kb1)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.Bxa7 b4 14.Ne2 Qa5 15.Bd4 e5 16.Be3 d5 17.exd5 Ba4 18.Bxa4 Qxa4 19.Kb1 Nxd5",
        "i": "Against 13.Bxa7 and 19.Kb1 (avoiding b3), snatch back the d5 pawn with 19...Nxd5 keeping crushing pressure against White's king.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Regain the pawn with 19...Nxd5 while maintaining total control over the light squares and White's king.",
          "b": "...b4, ...e5, and ...d5 already tore apart White's center.",
          "r": "Nxd5 centralized with Qa4 attacking b2/c2/a2 and Rc8 behind.",
          "w": "White hopes Kb1 steps away from checks on the a-file.",
          "a": [
            "b:f6-d5",
            "g:d8-a4",
            "r:b2",
            "r:c2"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4."
        }
      },
      {
        "id": "dr_yug_bc4_12qxd4_fxg4",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (12.Qxd4 Ng4! 13.fxg4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Qxd4 Ng4 13.fxg4 Bxd4",
        "i": "Meet 12.Qxd4? with the classic Dragon discovery 12...Ng4!: 13.fxg4 walks straight into 13...Bxd4 winning the queen.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Tactical Trap",
          "g": "Exploit the unprotected d4 queen along the h8-a1 diagonal with 12...Ng4! hitting Be3 simultaneously.",
          "b": "No pawn breaks needed; the discovered attack wins material directly.",
          "r": "Ng4 clears Bg7 onto Qd4 while double-attacking Be3.",
          "w": "13.fxg4 loses the queen to 13...Bxd4.",
          "a": [
            "b:f6-g4",
            "g:g7-d4",
            "r:d4"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4.",
          "23": "Discovers Bg7 on Qd4 while attacking Be3."
        }
      },
      {
        "id": "dr_yug_bc4_12qxd4_qxa7",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (12.Qxd4 Ng4! 13.Qxa7)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Qxd4 Ng4 13.Qxa7 Nxe3 14.Qxe3 Bxc3 15.bxc3 Qa5 16.Rd3 Bb5",
        "i": "If White tries 13.Qxa7 saving the queen, grab 13...Nxe3 14.Qxe3 Bxc3 15.bxc3 Qa5 hitting c3 and bringing ...Bb5 into the attack.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Shatter White's queenside pawn shelter with ...Bxc3 and hunt the exposed king down the c- and a-files.",
          "b": "...Qa5 and ...Bb5 hitting c3 and cutting off the king.",
          "r": "Nxe3 eliminates the bishop pair; ...Bxc3 wrecks c2/c3.",
          "w": "White grabbed a7 hoping the extra pawn outweighs the ruined king.",
          "a": [
            "b:f6-g4",
            "g:g7-c3",
            "b:d8-a5",
            "r:c3"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4.",
          "23": "Discovers Bg7 on Qd4 while attacking Be3."
        }
      },
      {
        "id": "dr_yug_bc4_12qxd4_qd2",
        "n": "Yugoslav 9.Bc4 11...Nxd4 (12.Qxd4 Ng4! 13.Qd2)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Nxd4 12.Qxd4 Ng4 13.Qd2 Nxe3 14.Qxe3 Bxc3 15.bxc3 Qa5",
        "i": "After 13.Qd2 Nxe3 14.Qxe3, smash White's king shelter with 14...Bxc3 15.bxc3 Qa5 attacking c3 and threatening ...Rxc3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Ruined White queenside pawns give Black lasting attacking play with ...Qa5 targeting c3.",
          "b": "...Rxc3 or ...b5-b4 further tearing open White's king.",
          "r": "Qa5 hitting c3/a2 backed up by Rc8 on the half-open c-file.",
          "w": "White tries to defend c3 passively with Rd3 or Kb1.",
          "a": [
            "b:f6-g4",
            "g:g7-c3",
            "b:d8-a5",
            "r:c3"
          ]
        },
        "c": {
          "21": "Practical counterattacking choice over 11...Ne5, preparing ...b5 and ...a5-a4.",
          "23": "Discovers Bg7 on Qd4 while attacking Be3."
        }
      },
      {
        "id": "dr_yug_bc4_10h4_rc8",
        "n": "Yugoslav 9.Bc4 10.h4 Rc8 (11.Bb3 Nxd4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.h4 Rc8 11.Bb3 Nxd4 12.Bxd4 b5 13.h5 a5 14.hxg6 hxg6 15.a3 b4 16.axb4 axb4 17.Nd5 e5",
        "i": "Keep the same 10...Rc8 and 11...Nxd4 setup against 10.h4; after 13.h5 a5 14.hxg6 hxg6 15.a3 b4, strike back centrally with 17...e5!",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Answer White's early h4 push with rapid ...Rc8, ...b5, ...a5, and ...b4 before hitting d5/d4 with ...e5.",
          "b": "...b5/...a5/...b4 opening lines on the queenside; ...e5 kicking the bishop.",
          "r": "Rc8 targeting c2/c3 with ...e5 activating Bd7.",
          "w": "White plays h4-h5 early to rip open the h-file before you finish attacking.",
          "a": [
            "g:c8-c3",
            "g:b5-b4",
            "b:e7-e5",
            "r:h7"
          ]
        }
      },
      {
        "id": "dr_yug_9ooo",
        "n": "Yugoslav 9.O-O-O d5! (12.Bd4 e5 13.Bc5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Bd4 e5 13.Bc5 Be6 14.Ne4 Re8 15.h4 h6 16.g4 Qc7 17.g5 h5",
        "i": "When White omits 9.Bc4 and castles long, strike immediately with 9...d5! After 12.Bd4 e5 13.Bc5, play ...Be6, ...Re8, ...h6, and lock the kingside with ...h5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Seize the initiative in the center with ...d5! and ...e5 while keeping White's kingside pawn storm contained with ...h5.",
          "b": "...d5 central counterstrike followed by ...e5 and ...h5.",
          "r": "Be6 guarding d5, Qc7 eyeing c2/h2, Re8 protecting e5.",
          "w": "White pushes h4 and g4-g5 trying to drive your knight and pry open the h-file.",
          "a": [
            "g:d6-d5",
            "b:e7-e5",
            "g:h6-h5",
            "r:g5"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_12nxd5_qc5_bd4",
        "n": "Yugoslav 9.O-O-O d5 (12.Nxd5 14.Qc5 15.Bd4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Nxd5 cxd5 13.Qxd5 Qc7 14.Qc5 Qb7 15.Bd4 Bf5 16.Bxg7 Rac8 17.Qxf5 gxf5 18.Bxf8 Kxf8",
        "i": "Meeting 12.Nxd5 cxd5 13.Qxd5 Qc7, if White trades via 14.Qc5 Qb7 15.Bd4, activate 15...Bf5! and 16...Rac8 forcing a winning counterattack.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Sacrifice pawns temporarily to trap White's king and exploit the unguarded c2 square via ...Qc7 and ...Bf5.",
          "b": "...cxd5 opens the c-file and creates tactical threats along b2/c2.",
          "r": "Qc7-b7, Bf5 pinning c2, and Rac8 swarming the c-file.",
          "w": "White grabbed d5 and hopes to swap queens cleanly into an endgame.",
          "a": [
            "b:d8-c7",
            "b:c8-f5",
            "g:a8-c8",
            "r:c2"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_12nxd5_qc5_qa3",
        "n": "Yugoslav 9.O-O-O d5 (12.Nxd5 14.Qc5 15.Qa3)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Nxd5 cxd5 13.Qxd5 Qc7 14.Qc5 Qb7 15.Qa3 Bf5 16.Bd3 Rab8 17.b3 Qc6",
        "i": "After 14.Qc5 Qb7 15.Qa3, develop with tempo via 15...Bf5 hitting c2, then double on the b- and c-files with ...Rab8 and ...Qc6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Generate crushing pressure against c2 and b2 after White's queen wanders to a3.",
          "b": "...cxd5 leaves open b- and c-files aimed straight at Kb1/Kc1.",
          "r": "Bf5 hammering c2, Rab8 pinning b2, and Qc6 renewing threats.",
          "w": "White plays b3 hoping to stabilize the queenside.",
          "a": [
            "b:c8-f5",
            "g:a8-b8",
            "b:b7-c6",
            "r:c2"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_12nxd5_qxa8_bd3",
        "n": "Yugoslav 9.O-O-O d5 (14.Qxa8 Bf5! 16.Bd3)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Nxd5 cxd5 13.Qxd5 Qc7 14.Qxa8 Bf5 15.Qxf8+ Kxf8 16.Bd3 Qe5 17.Bxf5 Qxe3+ 18.Kb1 Qb6 19.b3 gxf5",
        "i": "White grabbing the rook with 14.Qxa8? runs into 14...Bf5! threatening mate on c2; after 15.Qxf8+ Kxf8 16.Bd3, play 16...Qe5! and 18...Qb6 winning.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Tactical Trap",
          "g": "Force mate threats on c2 and b2 after White gets greedy on a8.",
          "b": "Direct piece threats along the h8-a1 and h7-b1 diagonals.",
          "r": "Bf5 threatening ...Qxc2#, then Qe5-Qb6 hitting b2 and e3.",
          "w": "White returns the queen to escape mate, leaving an exposed king.",
          "a": [
            "b:c8-f5",
            "b:c7-e5",
            "g:e5-b6",
            "r:c2"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_12nxd5_qxa8_rd2",
        "n": "Yugoslav 9.O-O-O d5 (14.Qxa8 Bf5! 16.Rd2)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Nxd5 cxd5 13.Qxd5 Qc7 14.Qxa8 Bf5 15.Qxf8+ Kxf8 16.Rd2 Qb8",
        "i": "If White defends c2 with 16.Rd2 after 14.Qxa8 Bf5!, slide 16...Qb8 hitting b2 and trapping White's king and queen-side pieces under a decisive attack.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Tactical Trap",
          "g": "Keep maximum attacking heat on b2 and the open dark squares after winning White's queen for two rooks.",
          "b": "Direct queen invasion down the b-file via ...Qb8.",
          "r": "Bf5 slicing c2, Bg7 firing down the long diagonal, Qb8 hitting b2.",
          "w": "White tries Rd2 to guard c2 laterally.",
          "a": [
            "b:c8-f5",
            "b:c7-b8",
            "r:b2"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_12nxd5_qc4",
        "n": "Yugoslav 9.O-O-O d5 (12.Nxd5 14.Qc4 Qe5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Nxd5 cxd5 13.Qxd5 Qc7 14.Qc4 Qe5",
        "i": "When White retreats 14.Qc4 instead of Qc5, centralize 14...Qe5! hitting b2 and threatening ...Qxb2+ / ...Be6 with overwhelming initiative.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Dominate the long diagonal and seize immediate mate/material threats against b2.",
          "b": "...Be6 coming with tempo on the c4 queen.",
          "r": "Qe5 aiming at b2 and e3 alongside Bg7.",
          "w": "White must defend b2 accurately or drop the game on the spot.",
          "a": [
            "b:c7-e5",
            "g:g7-b2",
            "r:b2"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_10nxc6_qg5",
        "n": "Yugoslav 9.O-O-O d5 (10.Nxc6 13.Qg5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.Nxc6 bxc6 11.Bh6 Bxh6 12.Qxh6 e5 13.Qg5 Qd6 14.exd5 cxd5",
        "i": "Against 10.Nxc6 bxc6 11.Bh6 Bxh6 12.Qxh6, plant 12...e5; meet 13.Qg5 with 13...Qd6! defending d5 and keeping a solid central pawn mass.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Hold the strong ...d5/...e5 pawn center cleanly after trading dark-squared bishops.",
          "b": "...Rb8 and ...Qb6 targeting b2 once the center stabilizes.",
          "r": "Qd6 shielding d5 and f6 while preparing ...Rb8.",
          "w": "White tries Qg5 and exd5 to disrupt your central duo.",
          "a": [
            "b:e7-e5",
            "b:d8-d6",
            "g:a8-b8",
            "r:d5"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_10nxc6_h4",
        "n": "Yugoslav 9.O-O-O d5 (10.Nxc6 13.h4 d4!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.Nxc6 bxc6 11.Bh6 Bxh6 12.Qxh6 e5 13.h4 d4 14.h5 Be6 15.hxg6 fxg6 16.g4 Qa5 17.g5 dxc3 18.gxf6 cxb2+ 19.Kxb2 Rab8+ 20.Kc1 Rf7",
        "i": "When White pushes 13.h4 instead of Qg5, shove 13...d4! right into the face of Nc3, launch ...Qa5 and ...dxc3, and rip open White's king.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Win the pawn race with the decisive central wedge 13...d4! followed by ...Qa5 and ...Rab8+.",
          "b": "...d4 cracking c3 and ...dxc3 opening the b-file directly to Kb2.",
          "r": "Be6 guarding g4/c4, Qa5 attacking a2, Rab8+ blasting open White's king.",
          "w": "White tries hxg6 and gxf6 mating ideas on the kingside.",
          "a": [
            "g:d5-d4",
            "b:d8-a5",
            "g:a8-b8",
            "r:c1"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_10nxc6_exd5",
        "n": "Yugoslav 9.O-O-O d5 (10.Nxc6 11.exd5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.Nxc6 bxc6 11.exd5 cxd5",
        "i": "If White avoids Bh6 and takes 11.exd5, recapture 11...cxd5 transposing straight into the 10.exd5 Nxd5 11.Nxc6 bxc6 12.Nxd5 cxd5 complex.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Gain a strong central pawn duo and open the b- and c-files by transposing into the main ...cxd5 lines.",
          "b": "...d4 or ...Rb8 pressing b2.",
          "r": "Queen to c7/b6 and rook to b8 aiming at White's castled king.",
          "w": "Watch for Nxd5 tactics on the isolated/hanging d5 pawn.",
          "a": [
            "g:c6-d5",
            "b:a8-b8",
            "r:d5"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4.",
          "21": "Transposes to 10.exd5 Nxd5 11.Nxc6 bxc6 12.Nxd5 cxd5."
        }
      },
      {
        "id": "dr_yug_9ooo_10kb1_nxd4",
        "n": "Yugoslav 9.O-O-O d5 (10.Kb1 Nxd4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.Kb1 Nxd4 11.Bxd4 dxe4 12.fxe4 Be6 13.Be2 Qa5 14.a3 Rfd8 15.Qe3 Rac8 16.h3 a6 17.g4 b5",
        "i": "Against prophylactic 10.Kb1, liquidate with 10...Nxd4 11.Bxd4 dxe4 12.fxe4 Be6 and launch ...Qa5, ...Rfd8, ...Rac8, and ...b5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Develop smoothly with central pressure on d4/e4 and a direct queenside pawn march ...a6/...b5.",
          "b": "...dxe4 opening the d-file; ...b5 attacking queenside cover.",
          "r": "Qa5 putting pressure on a2, Rfd8 opposing the queen, Rac8 down the c-file.",
          "w": "White pushes h3 and g4 to build a slower kingside storm.",
          "a": [
            "b:d8-a5",
            "g:f8-d8",
            "g:b7-b5",
            "r:g4"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9ooo_10qe1_e5",
        "n": "Yugoslav 9.O-O-O d5 (10.Qe1 e5!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.Qe1 e5 11.Nxc6 bxc6 12.exd5 Nxd5 13.Bc4 Be6 14.Ne4 Qc7 15.Bc5 Rfd8 16.g4 Nf4 17.Bxe6 Nxe6",
        "i": "Meet 10.Qe1 with 10...e5! forcing d4 away; after 11.Nxc6 bxc6 12.exd5 Nxd5, plant the knight actively via ...Qc7 and ...Nf4-e6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Control d4 and f4 while putting pressure on White's Bc5 and c2.",
          "b": "...e5 gaining central space and ...Be6 defending d5.",
          "r": "Nd5-f4-e6 hitting g2 and c5, Qc7 eyeing h2/c2.",
          "w": "White tries Bc4 and Ne4 targeting d6/c5.",
          "a": [
            "g:e7-e5",
            "b:d5-f4",
            "b:f4-e6",
            "r:c5"
          ]
        },
        "c": {
          "17": "Immediate central counterstrike when White omits 9.Bc4."
        }
      },
      {
        "id": "dr_yug_9g4_13h4_qa5",
        "n": "Yugoslav 9.g4 Be6 (10.Nxe6 13.h4 Qa5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.g4 Be6 10.Nxe6 fxe6 11.O-O-O Ne5 12.Be2 Rc8 13.h4 Qa5 14.Kb1 Nfd7 15.Bd4 Nxf3 16.Bxf3 Rxf3 17.Bxg7 Kxg7",
        "i": "Against 9.g4, plant 9...Be6! accepting doubled e-pawns for the open f-file, c-file, e5 outpost, and the tactical shot 15...Nxf3!.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Exploit the f-file and dark squares via ...Ne5, ...Rc8, ...Qa5, and ...Nfd7-f3.",
          "b": "Direct piece pressure along f- and c-files (plus ...Rxc3 sacrifices).",
          "r": "Ne5-c4/f3, Rc8, Qa5, and Rf3 seizing the kingside.",
          "w": "White plays h4-h5 and Bd4 trying to liquidate Bg7.",
          "a": [
            "b:c6-e5",
            "g:a8-c8",
            "b:d8-a5",
            "r:f3"
          ]
        }
      },
      {
        "id": "dr_class_be2_rc8_16kh1",
        "n": "Classical 6.Be2 (10.f4 Rc8 16.Kh1)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Be3 Nc6 9.Nb3 Be6 10.f4 Rc8 11.Bf3 Bc4 12.Rf2 e5 13.Rd2 Qc7 14.Rxd6 exf4 15.Bxf4 Ne8 16.Kh1 Nxd6",
        "i": "In the Classical 6.Be2, coordinate 10...Rc8 and 11...Bc4; punish 13.Rd2 Qc7 14.Rxd6? with 14...exf4 15.Bxf4 Ne8! winning back the exchange.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Exploit the active g7 bishop and c-file pressure, punishing premature central grabs like Rxd6 with forks/pins.",
          "b": "...e5 cracking the center and freeing Ne8/Bc4.",
          "r": "Rc8, Bc4 seizing the dark squares, Qc7/Ne8 winning d6 back.",
          "w": "White wants f4-f5 or Rxd6 disrupting your d6 pawn.",
          "a": [
            "g:e7-e5",
            "b:e6-c4",
            "b:f6-e8",
            "r:d6"
          ]
        }
      },
      {
        "id": "dr_class_be2_rc8_16bg3",
        "n": "Classical 6.Be2 (10.f4 Rc8 16.Bg3 Nxd6)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Be3 Nc6 9.Nb3 Be6 10.f4 Rc8 11.Bf3 Bc4 12.Rf2 e5 13.Rd2 Qc7 14.Rxd6 exf4 15.Bxf4 Ne8 16.Bg3 Nxd6 17.Bxd6 Bd4+ 18.Nxd4 Qxd6 19.Nxc6 Qxc6",
        "i": "If White avoids Kh1 and drops 16.Bg3 after 15...Ne8!, take 16...Nxd6 17.Bxd6 and hit the intermediate check 17...Bd4+! keeping a clean win.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Use the Bg7-d4+ intermediate check to secure the d6 rook grab while simplifying safely.",
          "b": "Direct central tactics on the long diagonal.",
          "r": "Ne8 captures d6; Bd4+ disrupts White's coordination before taking d6.",
          "w": "Watch for Nxc6 tricks; recapturing 19...Qxc6 holds the extra material.",
          "a": [
            "b:e8-d6",
            "g:g7-d4",
            "r:d6"
          ]
        }
      },
      {
        "id": "dr_class_be2_10f3_d5",
        "n": "Classical 6.Be2 (10.f3 d5!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Be3 Nc6 9.Nb3 Be6 10.f3 d5 11.exd5 Nxd5 12.Nxd5 Bxd5 13.c3 Qd6 14.Qe1 Qe6 15.Bd1 Ne5 16.Bd4 Rad8",
        "i": "Against solid 10.f3, strike cleanly in the center with 10...d5!, swap on d5, centralize ...Qd6-e6, and put ...Ne5 and ...Rad8 into play.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Equalize comfortably with active piece play on the d- and e-files once ...d5 dissolves White's center.",
          "b": "...d5 central break immediately activating Bg7 and Q/R.",
          "r": "Qd6-e6 hitting e2/a2, Ne5 eyes c4/d3, Rad8 on the d-file.",
          "w": "White aims to clamp c5 with c3 and Bd4.",
          "a": [
            "g:d6-d5",
            "b:c6-e5",
            "g:a8-d8",
            "r:d5"
          ]
        }
      },
      {
        "id": "dr_class_be2_8nb3_trans",
        "n": "Classical 6.Be2 8.Nb3 (transposes)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Nb3 Nc6 9.Be3 Be6",
        "i": "If White plays 8.Nb3 before 9.Be3, respond 8...Nc6 9.Be3 Be6 transposing directly into the main 8.Be3 Nc6 9.Nb3 Be6 setup.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Keep flexible piece development aiming for ...Rc8, ...Be6, and ...d5 or ...Na5 counterplay.",
          "b": "...d5 break once White commits to f3/Qd2.",
          "r": "Nc6, Be6, and Rc8 contesting the center and c-file.",
          "w": "Be prepared for f4 or f3 setups after transposition.",
          "a": [
            "b:c8-e6",
            "g:d6-d5"
          ]
        },
        "c": {
          "17": "Transposes to 8.Be3 Nc6 9.Nb3 Be6."
        }
      },
      {
        "id": "dr_class_be2_8bg5",
        "n": "Classical 6.Be2 8.Bg5 (10.f4 Na5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Bg5 Nc6 9.Nb3 Be6 10.f4 Na5 11.Kh1 Bc4 12.Bd3 Rc8 13.Qe2 h6 14.Bh4 Nxb3 15.axb3 Bxd3 16.Qxd3 a6 17.Rae1 Re8",
        "i": "Against 8.Bg5, jump 10...Na5 eyeing c4, swap off White's key bishop on d3 with ...Bc4/...Bxd3, then regroup via ...Rc8, ...a6, and ...Re8.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Trade White's light-squared bishop on d3 and build smooth pressure along the c- and e-files.",
          "b": "...b5 or ...e5 after trading dark-squared/light-squared pieces.",
          "r": "Na5-c4/b3, Bc4 trading Bd3, Rc8, and Re8.",
          "w": "White keeps kingside attacking ideas with f4-f5 and Qh4.",
          "a": [
            "b:c6-a5",
            "b:e6-c4",
            "g:a8-c8",
            "r:f5"
          ]
        }
      },
      {
        "id": "dr_leven_f4_11qd2",
        "n": "Levenfish 6.f4 Nc6! (11.Qd2 14.Be2 Ng4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Nxc6 bxc6 8.e5 Nd7 9.exd6 exd6 10.Be3 Be7 11.Qd2 O-O 12.O-O-O d5 13.h4 Nf6 14.Be2 Ng4",
        "i": "Sidestep 6...Bg7 7.e5! with 6...Nc6! challenging d4 right away; after 7.Nxc6 bxc6 8.e5 Nd7, castle, play ...d5, and leap 14...Ng4 hitting Be3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Refute White's aggressive e5 thrust by liquidating the center cleanly with ...Nd7, ...d5, and ...Nf6-g4.",
          "b": "...d5 staking out a big central presence and shielding Bg7/Be7.",
          "r": "Nd7-f6-g4 harassing Be3 and winning bishop-pair concessions.",
          "w": "White tries e5 and h4 to keep your king stuck before castling.",
          "a": [
            "b:b8-c6",
            "g:d6-d5",
            "b:f6-g4",
            "r:e3"
          ]
        },
        "c": {
          "11": "Sidesteps 6...Bg7 7.e5! and immediately challenges d4."
        }
      },
      {
        "id": "dr_leven_f4_11bd3",
        "n": "Levenfish 6.f4 Nc6! (11.Bd3 Bh4+!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Nxc6 bxc6 8.e5 Nd7 9.exd6 exd6 10.Be3 Be7 11.Bd3 Bh4+ 12.g3 Bf6 13.Ne4 O-O 14.Nxf6+ Nxf6 15.Qd2 d5",
        "i": "If White develops 11.Bd3, toss in 11...Bh4+! provoking g3 before tucking ...Bf6, castling, trading on f6, and anchoring the center with ...d5.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Provoke weakening g3 light-square holes with ...Bh4+ before rolling ...d5 in the center.",
          "b": "...d5 consolidating central control and opening the bishop pair.",
          "r": "Be7-h4+-f6 attacking e5/d4; Nf6 eyeing d5/e4.",
          "w": "White wants Ne4-xf6+ clearing lines against your king.",
          "a": [
            "b:e7-h4",
            "g:d6-d5",
            "r:g3"
          ]
        },
        "c": {
          "11": "Sidesteps 6...Bg7 7.e5! and immediately challenges d4."
        }
      },
      {
        "id": "dr_leven_7bb5_11qe1",
        "n": "Levenfish 6.f4 Nc6 7.Bb5 (11.Qe1 Rb8)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Bb5 Bd7 8.Nxc6 bxc6 9.Bc4 Bg7 10.O-O O-O 11.Qe1 Rb8 12.Bb3 c5 13.e5 Ng4 14.h3 Nh6 15.Be3 Nf5 16.Bf2 Bc6 17.Rd1 Qc7",
        "i": "Against 7.Bb5, neutralize the pin with 7...Bd7 and ...Bg7; meet 11.Qe1 with ...Rb8, ...c5, and the maneuver ...Ng4-h6-f5 eyeing d4 and c6.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Gain active dark-square control by kicking Bb3 with ...c5 and parking the knight solidly on f5 via ...Ng4-h6-f5.",
          "b": "...c5 grabbing space and opening the d4/c6 diagonals.",
          "r": "Rb8 hitting b2, Bc6 controlling the long diagonal, Nf5 pressuring e3/d4.",
          "w": "White wants e5 pushing your knight back and launching an attack.",
          "a": [
            "g:c6-c5",
            "b:f6-g4",
            "b:h6-f5",
            "r:e5"
          ]
        },
        "c": {
          "11": "Sidesteps 6...Bg7 7.e5! and immediately challenges d4."
        }
      },
      {
        "id": "dr_leven_7bb5_11bd3",
        "n": "Levenfish 6.f4 Nc6 7.Bb5 (11.Bd3 c5 14.f5)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Bb5 Bd7 8.Nxc6 bxc6 9.Bc4 Bg7 10.O-O O-O 11.Bd3 c5 12.Qe2 Bc6 13.Rb1 Nd7 14.f5 e6 15.fxe6 fxe6 16.Rxf8+ Qxf8 17.Be3 Rb8 18.Bb5 Qc8 19.Bxc6 Qxc6 20.Qc4 Re8 21.Qb5 Qc8",
        "i": "When White pushes 14.f5 after 11.Bd3 c5 12.Qe2 Bc6, block the kingside with 14...e6!, swap rooks on f8, and defend firmly on the b- and e-files.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Blunt White's f5 attack with 14...e6! and trade down attackers while keeping the active c6 bishop.",
          "b": "...c5 clamping d4 and ...e6 dismantling f5.",
          "r": "Bc6 targeting e4, Rb8/Re8 contesting open files, Qc8 holding b7.",
          "w": "White tries f5-f6 and Qb5 invading your queenside.",
          "a": [
            "g:e7-e6",
            "g:a8-b8",
            "b:d7-c6",
            "r:f5"
          ]
        },
        "c": {
          "11": "Sidesteps 6...Bg7 7.e5! and immediately challenges d4."
        }
      },
      {
        "id": "dr_leven_7bb5_8be3_9h3",
        "n": "Levenfish 6.f4 Nc6 7.Bb5 (8.Be3 Bg7 9.h3)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Bb5 Bd7 8.Be3 Bg7 9.h3 O-O",
        "i": "If White answers 6...Nc6 7.Bb5 Bd7 with 8.Be3 Bg7 9.h3, simply castle 9...O-O into a safe Dragon where ...Nxd4 and ...e5 await.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Reach a comfortable castled Dragon setup with zero e5 danger.",
          "b": "...Nxd4/...Rc8/...e5 counterplay in the center.",
          "r": "Bg7, O-O, and Rc8 ready to expand.",
          "w": "Watch for Nxc6 tactical exchanges on c6.",
          "a": [
            "g:g7-d4",
            "r:c6"
          ]
        },
        "c": {
          "11": "Sidesteps 6...Bg7 7.e5! and immediately challenges d4."
        }
      },
      {
        "id": "dr_leven_7bb5_8be3_9oo",
        "n": "Levenfish 6.f4 Nc6 7.Bb5 (8.Be3 Bg7 9.O-O Ng4!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Bb5 Bd7 8.Be3 Bg7 9.O-O Ng4 10.Nxc6 bxc6 11.Bxc6 Nxe3 12.Bxd7+ Qxd7 13.Qd3 Nxf1 14.Rxf1 Qb7 15.b3 O-O",
        "i": "Punish careless 9.O-O? with 9...Ng4! hitting Be3; after 10.Nxc6 bxc6 11.Bxc6 Nxe3 12.Bxd7+ Qxd7, you win the f1 rook and emerge ahead.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Tactical Trap",
          "g": "Exploit the undefended e3 bishop and f1 rook via 9...Ng4! winning the exchange.",
          "b": "Direct piece tactics rather than pawn breaks.",
          "r": "Ng4 forks e3 and forces ...Nxe3-xf1 winning material.",
          "w": "White tries Bxc6 winning a pawn back, leaving Black cleanly up the exchange.",
          "a": [
            "b:f6-g4",
            "b:g4-e3",
            "r:e3"
          ]
        },
        "c": {
          "11": "Sidesteps 6...Bg7 7.e5! and immediately challenges d4."
        }
      },
      {
        "id": "dr_6bc4_8h3_nxd4",
        "n": "6.Bc4 7.O-O 8.h3 (9.Be3 Nxd4)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Bc4 Bg7 7.O-O O-O 8.h3 Nc6 9.Be3 Nxd4 10.Bxd4 Be6 11.Bb3 Qa5 12.Re1 Rfd8 13.Nd5 Bxd5 14.exd5 Rd7 15.c4 a6 16.Bc3 Qc7 17.Rc1 Rc8",
        "i": "Against solid 6.Bc4 O-O 8.h3, trade off 9...Nxd4 10.Bxd4 Be6, activate ...Qa5 and ...Rfd8, then lock down with ...a6, ...Qc7, and ...Rc8.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Neutralize White's light-squared bishop via ...Be6 and build smooth pressure along the c-file.",
          "b": "...a6/...b5 queenside expansion once the rooks connect.",
          "r": "Qa5 eyeing c3/a2, Rd7-Qc7 doubling on the c-file with Rc8.",
          "w": "White gets a protected d5 pawn if allowed to trade on e6/d5 carelessly.",
          "a": [
            "b:c8-e6",
            "b:d8-a5",
            "g:a8-c8",
            "r:d5"
          ]
        }
      },
      {
        "id": "dr_6g3_6nc6_nde2",
        "n": "Fianchetto 6.g3 Nc6 (7.Nde2 Bg7 9...Bd7)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.g3 Nc6 7.Nde2 Bg7 8.Bg2 O-O 9.O-O Bd7 10.h3 Rc8 11.Be3 Ne5 12.b3 Qa5 13.f4 Nc6 14.g4 Rfd8 15.Qd2 b5 16.a3 Be8 17.Rad1 e6",
        "i": "In the Fianchetto Dragon, play 6...Nc6! forcing a knight choice; against 7.Nde2, coordinate ...Bg7, ...Bd7, ...Rc8, ...Qa5, and launch ...b5!.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Expand actively on the queenside with ...Rc8, ...Ne5, ...Qa5, and ...b5.",
          "b": "...b5 kicking into White's queenside pawn structure.",
          "r": "Rc8, Qa5 hitting c3/a2, Ne5-c6 rerouting, Rfd8.",
          "w": "White plays f4 and g4 aiming for a kingside pawn clamp.",
          "a": [
            "g:a8-c8",
            "b:c6-e5",
            "g:b7-b5",
            "r:g4"
          ]
        }
      },
      {
        "id": "dr_6bg5_7qd2_nc6",
        "n": "6.Bg5 7.Qd2 Nc6 (15...Qb6!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Bg5 Bg7 7.Qd2 Nc6 8.O-O-O O-O 9.Nb3 Be6 10.f3 a5 11.Bb5 Ne5 12.Nd4 Bc4 13.Bxc4 Nxc4 14.Qe2 Rc8 15.Kb1 Qb6 16.Ndb5 Rc5 17.a4 Rfc8",
        "i": "Against the Richter-Rauzer style 6.Bg5, jump ...Ne5, trade on c4 via ...Bc4, then slam down 15...Qb6! targeting b2 and White's queenside castling.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Seize queenside initiative with ...a5, ...Rc8, ...Qb6, and ...Rc5/...Rfc8 crushing b2 and b5.",
          "b": "...a5 disrupting Bb5/Nb3 and opening routes to c5/b6.",
          "r": "Bc4 eliminating White's light-squared bishop, Qb6 hitting b2, doubled rooks on the c-file.",
          "w": "White wants Ndb5-a4 trying to stall the c-file attack.",
          "a": [
            "b:e5-c4",
            "b:d8-b6",
            "g:c8-c5",
            "r:b2"
          ]
        },
        "c": {
          "29": "Targets b2 and pressures White's queenside castling."
        }
      },
      {
        "id": "dr_4qxd4_nf6_5e5",
        "n": "4.Qxd4 Nf6! (5.e5 Nc6 6.Bb5 Qa5+!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Qxd4 Nf6 5.e5 Nc6 6.Bb5 Qa5+ 7.Nc3 Qxb5 8.Nxb5 Nxd4 9.Nfxd4 dxe5 10.Nc7+ Kd7 11.Nxa8 exd4 12.Bf4 e5 13.Bxe5 Bd6 14.Bxd6 Re8+ 15.Kf1 Kxd6",
        "i": "Sidestep 4...Nc6 tricks with 4...Nf6!; meet 5.e5 with 5...Nc6 6.Bb5 Qa5+! sacrificing the a8 rook for a central pawn avalanche and exposed king.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Open Center",
          "g": "Refute White's premature 5.e5 push by winning huge central compensation and stranding White's king.",
          "b": "...dxe5 and ...exd4 smashing the center while opening the e-file.",
          "r": "Qa5+ picking up b5, Bd6 harassing d6, Re8+ driving the king to f1.",
          "w": "White grabs a8 with Nc7+/Nxa8, leaving the knight trapped and king uncastled.",
          "a": [
            "b:d8-a5",
            "g:e5-d4",
            "g:h8-e8",
            "r:a8"
          ]
        }
      },
      {
        "id": "dr_4qxd4_nf6_8bg5",
        "n": "4.Qxd4 Nf6! (5.Nc3 8.Bg5 16...Bxb2+!)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Qxd4 Nf6 5.Nc3 Nc6 6.Bb5 Bd7 7.Qd3 g6 8.Bg5 Bg7 9.O-O-O h6 10.Bh4 g5 11.Bg3 Nh5 12.Nd5 a6 13.Bxc6 bxc6 14.Nxe7 Nxg3 15.Nxc6 Qb6 16.fxg3 Bxb2+",
        "i": "Against 5.Nc3 Nc6 6.Bb5 Bd7 7.Qd3 g6 8.Bg5, expand boldly with ...h6, ...g5, and ...Nh5; after 15.Nxc6 Qb6 16.fxg3, cash in with 16...Bxb2+!.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Opposite Castling",
          "g": "Gain the bishop pair and tear open White's queenside king along the b-file and long diagonal.",
          "b": "...g5 pushing Bg5 away and opening the h5 outpost.",
          "r": "Nh5 capturing g3, Qb6 targeting b2/f2, and Bxb2+ cracking the king.",
          "w": "White tries Nd5 and Nxe7 to complicate before you castle.",
          "a": [
            "g:h6-g5",
            "b:f6-h5",
            "b:g7-b2",
            "r:b2"
          ]
        }
      },
      {
        "id": "dr_4qxd4_nf6_8h3",
        "n": "4.Qxd4 Nf6! (5.Nc3 8.h3 Bg7)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Qxd4 Nf6 5.Nc3 Nc6 6.Bb5 Bd7 7.Qd3 g6 8.h3 Bg7",
        "i": "When White plays the quiet 8.h3 against 4.Qxd4 Nf6!, simply fianchetto 8...Bg7 into a harmonious Dragon where White's queen is already misplaced on d3.",
        "k": "",
        "t": "core",
        "p": {
          "st": "Dragon Center",
          "g": "Develop harmoniously with ...Bg7, ...O-O, and ...Rac8/Qa5 exploiting White's slow h3 and awkward Qd3.",
          "b": "...d5 or ...a6/...b5 queenside expansion once castled.",
          "r": "Bg7 firing down the long diagonal, Rc8 down the c-file.",
          "w": "Watch for Qd3 central battery moves or Be3/Rd1.",
          "a": [
            "g:g7-b2",
            "g:a8-c8"
          ]
        }
      },
      {
        "id": "dr_yug_9bc4_11h4",
        "n": "Yugoslav 9.Bc4 10.O-O-O Rc8 11.h4",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.h4 Nxd4 12.Qxd4 Ng4 13.Qd3 Nxe3",
        "i": "If White skips 11.Bb3 and pushes 11.h4 too fast, 11...Nxd4! wins the c4 bishop or wrecks White’s structure.",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack White’s castled king down the c-file and Bg7 diagonal.",
          "b": "...b7-b5 and ...d6-d5.",
          "r": "Nc6-e5-c4; Rc8; Qa5.",
          "w": "White’s h4-h5 + Bh6 attack.",
          "a": [
            "b:e5-c4",
            "g:b7-b5",
            "r:c2"
          ]
        },
        "t": "core",
        "c": {
          "21": "Tactical refutation of skipping Bb3—discovers an attack on the undefended c4 bishop!",
          "23": "Forks White’s queen on d4 and bishop on e3!",
          "25": "Captures the bishop and secures the bishop pair."
        }
      },
      {
        "id": "dr_yug_9bc4_11kb1",
        "n": "Yugoslav 9.Bc4 10.O-O-O Rc8 11.Kb1",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Kb1 Nxd4 12.Bxd4 Rxc4",
        "i": "Move-order tactic: 11.Kb1 leaves Bc4 hanging, so 11...Nxd4! wins a clean piece.",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack White’s castled king down the c-file and Bg7 diagonal.",
          "b": "...b7-b5 and ...d6-d5.",
          "r": "Nc6-e5-c4; Rc8; Qa5.",
          "w": "White’s h4-h5 + Bh6 attack.",
          "a": [
            "b:e5-c4",
            "g:b7-b5",
            "r:c2"
          ]
        },
        "t": "core",
        "c": {
          "21": "Punishes leaving Bc4 unguarded—12.Qxd4?? runs into 12...Ng4.",
          "23": "Wins the bishop on c4 outright."
        }
      },
      {
        "id": "dr_yug_9bc4_10g4",
        "n": "Yugoslav 9.Bc4 10.g4",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.g4 Rc8 11.Bb3 Ne5 12.O-O-O Nc4 13.Bxc4 Rxc4",
        "i": "Against early 10.g4, ignore the flank push and play the standard ...Rc8 + ...Ne5-c4 plan.",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack White’s castled king down the c-file and Bg7 diagonal.",
          "b": "...b7-b5 and ...d6-d5.",
          "r": "Nc6-e5-c4; Rc8; Qa5.",
          "w": "White’s h4-h5 + Bh6 attack.",
          "a": [
            "b:e5-c4",
            "g:b7-b5",
            "r:c2"
          ]
        },
        "t": "core",
        "c": {
          "19": "Develops with tempo threatening ...Nxd4 and ...Rxc4."
        }
      },
      {
        "id": "dr_yug_9ooo_10bh6",
        "n": "Yugoslav 9.O-O-O d5 10.Bh6",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.Bh6 Bxh6 11.Qxh6 Nxd4 12.Rxd4 Qb6 13.Rd2 dxe4",
        "i": "Against 10.Bh6 before trading, swap bishops, grab d4, and hit back with ...Qb6!.",
        "p": {
          "st": "Opposite Castling",
          "g": "Strike the center early with ...d5! and open files against White’s king.",
          "b": "...d6-d5 and ...e7-e5.",
          "r": "Rc8/Qa5 after queenside pressure; Bg7 stays active.",
          "w": "White’s Bh6 trade and h4-h5 attack.",
          "a": [
            "g:d6-d5",
            "g:e7-e5",
            "r:d2"
          ]
        },
        "t": "core",
        "c": {
          "21": "Eliminates White’s knight so the rook is dragged to d4.",
          "23": "Hits Rd4 and eyes b2.",
          "25": "Breaks open the center cleanly."
        }
      },
      {
        "id": "dr_yug_9g4",
        "n": "Yugoslav 9.g4 Be6 10.Nxe6",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.g4 Be6 10.Nxe6 fxe6 11.O-O-O Ne5 12.Be2 Rc8 13.Kb1 Nfd7 14.f4 Nc4 15.Bxc4 Rxc4",
        "i": "Against 9.g4, play 9...Be6; after 10.Nxe6 fxe6, open the f-file, swing ...Ne5-c4, and pressure c3/e5 with ...Qc7.",
        "p": {
          "st": "Sharp Attack",
          "g": "Hit the center with ...d5 or ...Ne5 while controlling g4/f4 squares.",
          "b": "...d6-d5 or ...f7-f5 after Nxe6.",
          "r": "Qa5/Rc8; press e4 and c2.",
          "w": "g4-g5 kicking the Nf6 defender.",
          "a": [
            "g:d6-d5",
            "b:d8-a5",
            "r:c3"
          ]
        },
        "t": "core",
        "c": {
          "11": "Always play 6...Bg7 first! Avoid 6...Ng4?? — 7.Bb5+! wins a piece (7...Bd7 8.Qxg4; 7...Nc6 8.Nxc6 bxc6 9.Bxc6+ wins the rook).",
          "17": "Solid reply challenging d5 and preparing ...Ne5.",
          "19": "Opens the f-file and reinforces d5!",
          "21": "Hits f3 right away.",
          "25": "Uncovers the g7 dragon bishop and defends e5!",
          "29": "Recaptures actively on the c-file—ready to meet 16.e5 with ...Qa5 or ...Qc7!"
        }
      },
      {
        "id": "dr_yug_9g4_10ooo",
        "n": "Yugoslav 9.g4 Be6 10.O-O-O",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.g4 Be6 10.O-O-O Nxd4 11.Bxd4 Qa5 12.a3 Rfc8",
        "i": "If White castles instead of Nxe6, trade on d4, swing ...Qa5, and pile both rooks onto the queenside.",
        "p": {
          "st": "Sharp Attack",
          "g": "Hit the center with ...d5 or ...Ne5 while controlling g4/f4 squares.",
          "b": "...d6-d5 or ...f7-f5 after Nxe6.",
          "r": "Qa5/Rc8; press e4 and c2.",
          "w": "g4-g5 kicking the Nf6 defender.",
          "a": [
            "g:d6-d5",
            "b:d8-a5",
            "r:c3"
          ]
        },
        "t": "core",
        "c": {
          "21": "Direct attack down the a5-e1 diagonal eyeing a2.",
          "23": "Prepares ...Rc7/...Rxc3 or ...Rab8 storming White’s king."
        }
      },
      {
        "id": "dr_yug_9h4",
        "n": "Yugoslav 9.h4 (9...h5 clamp)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.h4 h5 10.Bc4 Bd7 11.O-O-O Rc8 12.Bb3 Ne5 13.Kb1 Nc4 14.Bxc4 Rxc4",
        "i": "Stop early 9.h4 immediately with the Soltis 9...h5 clamp, then proceed with ...Rc8 and ...Ne5-c4.",
        "p": {
          "st": "Opposite Castling",
          "g": "Clamp h4-h5 with ...h5 so White must sacrifice to open the h-file.",
          "b": "...b7-b5 and ...e7-e6/...d6-d5 counterplay.",
          "r": "Nc6-e5-c4; Rc8; Qa5.",
          "w": "g4 break sacrificing the h-file.",
          "a": [
            "b:e5-c4",
            "g:b7-b5",
            "r:h5"
          ]
        },
        "t": "core",
        "c": {
          "11": "Always play 6...Bg7 first! Avoid 6...Ng4?? — 7.Bb5+! wins a piece (7...Bd7 8.Qxg4; 7...Nc6 8.Nxc6 bxc6 9.Bxc6+ wins the rook).",
          "17": "Clamps h5 before White can smash the h-file open."
        }
      },
      {
        "id": "dr_yug_7h4",
        "n": "7.h4 (no f3) → 9...d5!",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.h4 Nc6 8.Qd2 O-O 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Bd4 Bxd4 13.Qxd4 Qb6",
        "i": "When White rushes 7.h4 without f3, castle and punch straight through the center with 9...d5!.",
        "p": {
          "st": "Opposite Castling",
          "g": "Strike the center early with ...d5! and open files against White’s king.",
          "b": "...d6-d5 and ...e7-e5.",
          "r": "Rc8/Qa5 after queenside pressure; Bg7 stays active.",
          "w": "White’s Bh6 trade and h4-h5 attack.",
          "a": [
            "g:d6-d5",
            "g:e7-e5",
            "r:d2"
          ]
        },
        "t": "core",
        "c": {
          "11": "Always play 6...Bg7 first! Avoid 6...Ng4?? — 7.Bb5+! wins a piece (7...Bd7 8.Qxg4; 7...Nc6 8.Nxc6 bxc6 9.Bxc6+ wins the rook).",
          "17": "Central counterblow punishes White’s slow flank pawn move."
        }
      },
      {
        "id": "dr_yug_7qd2",
        "n": "Punish 7.Qd2? (no f3) → 7...Ng4!",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.Qd2 Ng4 8.Bb5+ Bd7 9.Bxd7+ Qxd7 10.Bg5 h6 11.Bh4 Nc6",
        "i": "Without f3 covering g4, 7...Ng4! immediately harasses White’s dark-squared bishop.",
        "p": {
          "st": "Opposite Castling",
          "g": "Strike the center early with ...d5! and open files against White’s king.",
          "b": "...d6-d5 and ...e7-e5.",
          "r": "Rc8/Qa5 after queenside pressure; Bg7 stays active.",
          "w": "White’s Bh6 trade and h4-h5 attack.",
          "a": [
            "g:d6-d5",
            "g:e7-e5",
            "r:d2"
          ]
        },
        "t": "core",
        "c": {
          "11": "Always play 6...Bg7 first! Avoid 6...Ng4?? — 7.Bb5+! wins a piece (7...Bd7 8.Qxg4; 7...Nc6 8.Nxc6 bxc6 9.Bxc6+ wins the rook).",
          "13": "Hits the unprotected bishop on e3 because White skipped 7.f3!"
        }
      },
      {
        "id": "dr_trap_ng4",
        "n": "Trap 7.Bc4 O-O 8.Qd2? Ng4!",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.Bc4 O-O 8.Qd2 Ng4",
        "i": "Skipping f3 lets ...Ng4! hunt down Be3 or wreck White’s structure. (Remember: on move 6, always play 6...Bg7 before ...Ng4!)",
        "p": {
          "st": "Opposite Castling",
          "g": "Strike the center early with ...d5! and open files against White’s king.",
          "b": "...d6-d5 and ...e7-e5.",
          "r": "Rc8/Qa5 after queenside pressure; Bg7 stays active.",
          "w": "White’s Bh6 trade and h4-h5 attack.",
          "a": [
            "g:d6-d5",
            "g:e7-e5",
            "r:d2"
          ]
        },
        "t": "trap",
        "k": "p",
        "c": {
          "11": "Always play 6...Bg7 first! Avoid 6...Ng4?? — 7.Bb5+! wins a piece (7...Bd7 8.Qxg4; 7...Nc6 8.Nxc6 bxc6 9.Bxc6+ wins the rook).",
          "15": "Attacks the unguarded Be3 bishop—White must concede the bishop pair or castle into trouble."
        }
      },
      {
        "id": "dr_class_9qd2",
        "n": "Classical 6.Be2 8.Be3 Nc6 9.Qd2 d5!",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Be3 Nc6 9.Qd2 d5 10.exd5 Nxd5 11.Nxd5 Qxd5 12.Bf3 Qd6",
        "i": "When White plays 9.Qd2 without Nb3, hit the center immediately with 9...d5!.",
        "p": {
          "st": "Classic Dragon",
          "g": "Equalize actively with ...d5! or queenside ...b5-b4 / ...Rc8 pressure.",
          "b": "...d6-d5 and ...b7-b5.",
          "r": "Be6, Rc8, Na5-c4 or Ne5.",
          "w": "White’s f4-f5 kingside expansion.",
          "a": [
            "g:d6-d5",
            "b:c6-a5",
            "r:c4"
          ]
        },
        "t": "core",
        "c": {
          "17": "Classic equalizing central break against Qd2."
        }
      },
      {
        "id": "dr_class_9f4",
        "n": "Classical 6.Be2 8.Be3 Nc6 9.f4",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Be3 Nc6 9.f4 Qb6 10.Qd3 Qxb2 11.Rab1 Qa3",
        "i": "9.f4 runs into ...Qb6! hitting both b2 and the pinned knight on d4.",
        "p": {
          "st": "Classic Dragon",
          "g": "Equalize actively with ...d5! or queenside ...b5-b4 / ...Rc8 pressure.",
          "b": "...d6-d5 and ...b7-b5.",
          "r": "Be6, Rc8, Na5-c4 or Ne5.",
          "w": "White’s f4-f5 kingside expansion.",
          "a": [
            "g:d6-d5",
            "b:c6-a5",
            "r:c4"
          ]
        },
        "t": "core",
        "c": {
          "17": "Clever fork: threatens ...Nxe4 and hits b2 while pinning d4!"
        }
      },
      {
        "id": "dr_class_7be3",
        "n": "Classical 6.Be2 7.Be3 O-O 8.Qd2 Nc6",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.Be3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Bd4 e5",
        "i": "If White turns Classical into a delayed Yugoslav with Qd2 + O-O-O, hit back with 9...d5!.",
        "p": {
          "st": "Opposite Castling",
          "g": "Strike the center early with ...d5! and open files against White’s king.",
          "b": "...d6-d5 and ...e7-e5.",
          "r": "Rc8/Qa5 after queenside pressure; Bg7 stays active.",
          "w": "White’s Bh6 trade and h4-h5 attack.",
          "a": [
            "g:d6-d5",
            "g:e7-e5",
            "r:d2"
          ]
        },
        "t": "core",
        "c": {
          "17": "Same winning theme as 9.O-O-O: smash the center while White lacks Bc4."
        }
      },
      {
        "id": "dr_6nxc6",
        "n": "Classical 6.Be2 9.Nxc6 bxc6",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Be3 Nc6 9.Nxc6 bxc6 10.f4 Qc7 11.Qd2 Rb8",
        "i": "When White trades knights on c6, recapture ...bxc6 to strengthen the center and open the b-file for ...Rb8.",
        "p": {
          "st": "Classic Dragon",
          "g": "Equalize actively with ...d5! or queenside ...b5-b4 / ...Rc8 pressure.",
          "b": "...d6-d5 and ...b7-b5.",
          "r": "Be6, Rc8, Na5-c4 or Ne5.",
          "w": "White’s f4-f5 kingside expansion.",
          "a": [
            "g:d6-d5",
            "b:c6-a5",
            "r:c4"
          ]
        },
        "t": "core",
        "c": {
          "17": "Recaptures toward the center and opens the b-file immediately.",
          "21": "Targets b2 directly down the b-file."
        }
      },
      {
        "id": "dr_leven_7bb5",
        "n": "Levenfish 6.f4 Nc6 7.Bb5",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Bb5 Bd7 8.e5 dxe5 9.fxe5 Nxe5",
        "i": "If White pins with 7.Bb5, break the pin with 7...Bd7 and scoop up the overextended e5 pawn.",
        "p": {
          "st": "Sharp Open",
          "g": "Exploit White’s loosened e4/e5 center and active Bg7 diagonal.",
          "b": "...d6-d5 or ...e7-e6 and ...dxe5.",
          "r": "Nd7-b6 or Qb6; castling safely.",
          "w": "White’s e5-e6 wedge or f5 attack.",
          "a": [
            "g:d6-d5",
            "b:f6-d7",
            "r:e5"
          ]
        },
        "t": "core",
        "c": {
          "13": "Unpins comfortably and defends c6.",
          "17": "Takes the e5 pawn safely."
        }
      },
      {
        "id": "dr_leven_7nf3",
        "n": "Levenfish 6.f4 Nc6 7.Nf3",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.f4 Nc6 7.Nf3 Bg7 8.Bd3 O-O 9.O-O Bg4 10.h3 Bxf3 11.Qxf3 Nd7",
        "i": "When White retreats 7.Nf3, bring out ...Bg7 and ...O-O safely, then trade off Nf3.",
        "p": {
          "st": "Sharp Open",
          "g": "Exploit White’s loosened e4/e5 center and active Bg7 diagonal.",
          "b": "...d6-d5 or ...e7-e6 and ...dxe5.",
          "r": "Nd7-b6 or Qb6; castling safely.",
          "w": "White’s e5-e6 wedge or f5 attack.",
          "a": [
            "g:d6-d5",
            "b:f6-d7",
            "r:e5"
          ]
        },
        "t": "core",
        "c": {
          "13": "Now e5 is harmless, so ...Bg7 and castling are safe."
        }
      },
      {
        "id": "dr_6bc4",
        "n": "6.Bc4 (Early Bishop / O-O Setup)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Bc4 Bg7 7.O-O O-O 8.Bb3 Nc6 9.Be3 Bd7 10.f3 Rc8 11.Qd2 Ne5 12.Rad1 Nc4 13.Bxc4 Rxc4 14.Nde2 Qa5 15.b3 Rc7 16.Bd4 Rfc8",
        "i": "Against early 6.Bc4, meet it with the classic ...Rc8 and ...Ne5-c4 plan to grab complete control of the c-file.",
        "p": {
          "st": "Positional Dragon",
          "g": "Meet the quiet 3.Bc4 setup with a comfortable Dragon fianchetto and ...d5/...e5 break.",
          "b": "...d6-d5 or ...b7-b5.",
          "r": "Nc6, Bg7, O-O, Rb8.",
          "w": "White’s quiet d4/Be3 regroup.",
          "a": [
            "g:b7-b5",
            "b:c6-a5",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "23": "Eliminates White’s strong light-squared bishop!",
          "31": "Complete control of the c-file with doubled rooks."
        }
      },
      {
        "id": "dr_6h3",
        "n": "6.h3 (slow Dragon)",
        "m": "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.h3 Bg7 7.Be3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Bd4 e5",
        "i": "Against the slow 6.h3, complete development quickly and hit the center with ...d5!.",
        "p": {
          "st": "Opposite Castling",
          "g": "Strike the center early with ...d5! and open files against White’s king.",
          "b": "...d6-d5 and ...e7-e5.",
          "r": "Rc8/Qa5 after queenside pressure; Bg7 stays active.",
          "w": "White’s Bh6 trade and h4-h5 attack.",
          "a": [
            "g:d6-d5",
            "g:e7-e5",
            "r:d2"
          ]
        },
        "t": "core",
        "c": {
          "17": "White skipped Bc4/f3 tempo, so ...d5! equalizes on the spot."
        }
      },
      {
        "id": "dr_alapin",
        "n": "vs Alapin 2.c3 (Mainline IQP)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 10.Nxd7 Qxd7 11.Nc3 e6 12.O-O Be7 13.Be3 O-O 14.Qf3 Rfd8 15.Rfd1 Nd5 16.Rac1 Rac8 17.Ne4 a6",
        "i": "Mainline Alapin: break down e5 with 6...d6!, blockade the isolated d4 pawn with ...Nd5, and prepare ...b5/...Na5.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "3": "Attacks e4 immediately, forcing White’s pawn forward to e5.",
          "11": "CRITICAL: Always play 6...d6! first—6...e6? locks your c8 bishop inside the chain while leaving e5 unchallenged.",
          "15": "Kicks Bc4 with tempo and eyes d5/c4.",
          "19": "Solves the pin cleanly.",
          "29": "Blockades the isolated d4 pawn firmly.",
          "33": "Prepares ...b5 and ...Na5 to trade off White’s light-squared bishop."
        }
      },
      {
        "id": "dr_alapin_5cxd4",
        "n": "vs Alapin 2.c3 5.cxd4 (main)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.cxd4 d6 6.Nf3 Nc6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 10.Nxd7 Qxd7 11.O-O e6",
        "i": "Same IQP blueprint via 5.cxd4: trade down calmly and blockade d4 with ...e6, ...Be7, and ...Nd5.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "21": "Solid structure preparing ...Be7, ...O-O, and ...Rad8 against d4."
        }
      },
      {
        "id": "dr_alapin_5qxd4",
        "n": "vs Alapin 2.c3 5.Qxd4 (...f5!)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Qxd4 e6 6.Nf3 Nc6 7.Qe4 f5 8.exf6 Nxf6 9.Qh4 Be7 10.Bd3 d5 11.O-O e5",
        "i": "Against 5.Qxd4, protect d5 with ...e6, kick the queen with ...Nc6, then strike 7...f5! to develop with tempo.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "13": "Forces en passant, developing the knight with tempo on White’s queen!"
        }
      },
      {
        "id": "dr_alapin_4bc4",
        "n": "vs Alapin 2.c3 4.Bc4 (...c4!)",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.Bc4 Nb6 5.Bb3 c4 6.Bc2 Nc6 7.Nf3 d6 8.exd6 Qxd6 9.O-O Bg4",
        "i": "If White hits Nd5 with 4.Bc4, retreat to b6 and lock the bishop out immediately with 5...c4!.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "9": "Locks out White’s bishop and stops White’s d4 break."
        }
      },
      {
        "id": "dr_alapin_3d3",
        "n": "vs Alapin 2.c3 3.d3 (passive)",
        "m": "1.e4 c5 2.c3 Nf6 3.d3 Nc6 4.Nf3 d5 5.e5 Nd7 6.d4 e6 7.Bd3 Be7 8.O-O O-O",
        "i": "Against passive 3.d3, seize the center immediately with 4...d5! and plan ...f6 or ...cxd4/...Qb6.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "7": "Immediately grabs central space."
        }
      },
      {
        "id": "dr_alapin_3d4",
        "n": "Trap vs Alapin 2.c3 3.d4? Nxe4!",
        "m": "1.e4 c5 2.c3 Nf6 3.d4 Nxe4 4.dxc5 Nxc5",
        "i": "3.d4? blunders the e4 pawn cleanly—scoop it up with 3...Nxe4! and recapture ...Nxc5.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "trap",
        "k": "p",
        "c": {
          "5": "Wins a clean central pawn—no Qa4+ tactic exists here!"
        }
      },
      {
        "id": "dr_alapin_7exd6",
        "n": "vs Alapin 2.c3 7.exd6 Qxd6",
        "m": "1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.cxd4 d6 6.Nf3 Nc6 7.exd6 Qxd6 8.Nc3 g6 9.Bc4 Be6 10.Qb3 Rd8",
        "i": "Against 7.exd6, recapture with the queen and fianchetto smoothly to pressure the isolated d4 pawn.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "13": "Recaptures actively keeping diagonals open and eyeing d4."
        }
      },
      {
        "id": "dr_delayed_alapin",
        "n": "vs Delayed Alapin 2.Nf3 d6 3.c3",
        "m": "1.e4 c5 2.Nf3 d6 3.c3 Nf6 4.Be2 Nc6 5.d4 cxd4 6.cxd4 d5 7.e5 Ne4 8.O-O e6 9.Nc3 Nxc3 10.bxc3 Be7 11.Bd3 O-O 12.Qc2 h6 13.Be3 Bd7 14.Qd2 Na5 15.Rab1 Nc4",
        "i": "Delayed Alapin: NEVER play 4...Nxe4?? (5.Qa4+ forks!). Develop 4...Nc6, clamp e4, and target c4/c3.",
        "p": {
          "st": "Isolated/Open Center",
          "g": "Target White’s d4 pawn and keep smooth piece development.",
          "b": "...d6-d5 or ...dxe5 followed by ...e6.",
          "r": "Nb6/Be7/O-O/Bg4 pressuring d4.",
          "w": "White’s e5-e6 push or Bc4 tactics on f7.",
          "a": [
            "g:d6-d5",
            "b:c8-g4",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "7": "TRAP: Do NOT play 4...Nxe4?? — 5.Qa4+! forks king and knight!",
          "13": "Strong active outpost eyeing c3.",
          "27": "Heads for the juicy c4 outpost.",
          "29": "Jumps onto c4 attacking Qd2 and Be3—stops White’s Bxh6 sac cold!"
        }
      },
      {
        "id": "dr_closed",
        "n": "vs Closed Sicilian 2.Nc3 (6.Be3 e5)",
        "m": "1.e4 c5 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.d3 d6 6.Be3 e5 7.Qd2 Nge7 8.Bh6 O-O 9.h4 Nd4 10.O-O-O f6",
        "i": "Meet the Closed Sicilian 6.Be3 setup with ...e5, ...Nge7, ...O-O, and central ...Nd4.",
        "p": {
          "st": "Closed Sicilian",
          "g": "Build a kingside ...f5 attack or expand on the queenside with ...Rb8-...b5.",
          "b": "...f7-f5 or ...b7-b5.",
          "r": "Nge7/O-O/Be6/Qd7.",
          "w": "White’s f4-f5 or Bh6 trade.",
          "a": [
            "g:f7-f5",
            "b:g8-e7",
            "r:h6"
          ]
        },
        "t": "core",
        "c": {
          "11": "Clamps d4 and frees g8 knight to develop to e7.",
          "17": "Centralizes powerfully eyeing c2."
        }
      },
      {
        "id": "dr_closed_6f4",
        "n": "vs Closed Sicilian 2.Nc3 (6.f4 e6)",
        "m": "1.e4 c5 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.d3 d6 6.f4 e6 7.Nf3 Nge7 8.O-O O-O 9.Be3 Nd4 10.Rb1 Nec6 11.Ne2 Nxf3+ 12.Bxf3 Rb8 13.c3 b5 14.d4 cxd4 15.cxd4 d5 16.e5 b4 17.Qd2 Ba6",
        "i": "Against Closed 6.f4, play ...e6 and ...Nge7 (keeping the g7 diagonal open), then expand queenside with ...Rb8, ...b5-b4, and ...Ba6.",
        "p": {
          "st": "Closed Sicilian",
          "g": "Build a kingside ...f5 attack or expand on the queenside with ...Rb8-...b5.",
          "b": "...f7-f5 or ...b7-b5.",
          "r": "Nge7/O-O/Be6/Qd7.",
          "w": "White’s f4-f5 or Bh6 trade.",
          "a": [
            "g:f7-f5",
            "b:g8-e7",
            "r:h6"
          ]
        },
        "t": "core",
        "c": {
          "13": "Keeps the g7 diagonal open and blunts f4-f5 (better than ...Nf6? inviting e5/f5 tempo).",
          "33": "Plan: ...Na5-c4!"
        }
      },
      {
        "id": "dr_closed_3nf3",
        "n": "vs 2.Nc3 Nc6 3.Nf3 (human order)",
        "m": "1.e4 c5 2.Nc3 Nc6 3.Nf3 g6 4.d4 cxd4 5.Nxd4 Bg7 6.Be3 Nf6 7.Bc4 O-O 8.Bb3 d6 9.f3 Bd7",
        "i": "When 2.Nc3 turns Open with 4.d4, ...g6 and ...Bg7 steer smoothly right into your Dragon setup.",
        "p": {
          "st": "Opposite Castling",
          "g": "Attack White’s castled king down the c-file and Bg7 diagonal.",
          "b": "...b7-b5 and ...d6-d5.",
          "r": "Nc6-e5-c4; Rc8; Qa5.",
          "w": "White’s h4-h5 + Bh6 attack.",
          "a": [
            "b:e5-c4",
            "g:b7-b5",
            "r:c2"
          ]
        },
        "t": "core",
        "c": {
          "11": "Develops actively targeting d4."
        }
      },
      {
        "id": "dr_closed_3bb5",
        "n": "vs 2.Nc3 Nc6 3.Bb5 (Nd4!)",
        "m": "1.e4 c5 2.Nc3 Nc6 3.Bb5 Nd4 4.Bc4 e6 5.Nge2 Nf6 6.O-O a6 7.a4 d5 8.exd5 exd5 9.Ba2 Nxe2+",
        "i": "Against 3.Bb5, jump immediately into d4! with tempo, then seize the center with ...e6 and ...d5!.",
        "p": {
          "st": "Light-Square Control",
          "g": "Neutralize Bb5+ via ...Bd7, trade light-squared bishops, and play active central chess.",
          "b": "...e7-e5 or ...d6-d5.",
          "r": "Nc6/g6/Bg7/O-O.",
          "w": "White’s Maróczy c4 clamp.",
          "a": [
            "g:d6-d5",
            "b:f8-g7",
            "r:d5"
          ]
        },
        "t": "core",
        "c": {
          "5": "Chases Bb5 immediately and grabs a dominant outpost."
        }
      },
      {
        "id": "dr_grand_prix",
        "n": "vs Grand Prix 3.f4 (5.Bc4 e6)",
        "m": "1.e4 c5 2.Nc3 Nc6 3.f4 g6 4.Nf3 Bg7 5.Bc4 e6 6.O-O Nge7 7.d3 d5 8.Bb3 O-O 9.Qe1 Nd4",
        "i": "Against Grand Prix 5.Bc4, play ...e6 and ...Nge7 (never blocking f7 or inviting e5/f5!), then smash with ...d5!.",
        "p": {
          "st": "Grand Prix Defense",
          "g": "Blunt White’s Bc4 diagonal with ...e6 and ...d5 while challenging f4.",
          "b": "...d7-d5! and ...b7-b5.",
          "r": "Nge7/O-O/a6/Rb8.",
          "w": "White’s Qh5/f5-f6 kingside storm.",
          "a": [
            "g:d7-d5",
            "b:g8-e7",
            "r:h5"
          ]
        },
        "t": "core",
        "c": {
          "9": "Blunts White’s Bc4 diagonal and prepares ...d5!.",
          "11": "Play ...Nge7 instead of ...Nf6? so e5/f5 never hits your knight with tempo!"
        }
      },
      {
        "id": "dr_gp_5bb5",
        "n": "vs Grand Prix 3.f4 (5.Bb5 Nd4!)",
        "m": "1.e4 c5 2.Nc3 Nc6 3.f4 g6 4.Nf3 Bg7 5.Bb5 Nd4 6.O-O Nxb5 7.Nxb5 d5 8.exd5 a6 9.Nc3 Nf6 10.d4 Nxd5 11.Nxd5 Qxd5 12.dxc5 Qxc5+ 13.Kh1 O-O 14.Qe2 Bf5 15.c3 Rfd8",
        "i": "Against mainline Grand Prix 5.Bb5, force trade with 5...Nd4!, then strike 7...d5! while White is uncoordinated.",
        "p": {
          "st": "Grand Prix Defense",
          "g": "Blunt White’s Bc4 diagonal with ...e6 and ...d5 while challenging f4.",
          "b": "...d7-d5! and ...b7-b5.",
          "r": "Nge7/O-O/a6/Rb8.",
          "w": "White’s Qh5/f5-f6 kingside storm.",
          "a": [
            "g:d7-d5",
            "b:g8-e7",
            "r:h5"
          ]
        },
        "t": "core",
        "c": {
          "9": "Forces Bb5 to retreat or trade off!",
          "13": "Strikes the center immediately while White’s pieces are tangled.",
          "29": "Bishop pair and active rooks give Black a dream game."
        }
      },
      {
        "id": "dr_2f4",
        "n": "vs McDonnell Attack 2.f4 (...d5!)",
        "m": "1.e4 c5 2.f4 d5 3.exd5 Nf6 4.Bb5+ Bd7 5.Bxd7+ Qxd7 6.c4 e6 7.Qe2 Be7 8.dxe6 fxe6 9.Nf3 Nc6 10.d3 O-O 11.O-O Rad8 12.Rd1 Bd6 13.Nc3 Rfe8 14.Ne4 e5 15.Nxf6+ gxf6 16.fxe5 Nxe5",
        "i": "Immediate central counterstrike 2...d5! gets huge dynamic piece play and open files against White’s king.",
        "p": {
          "st": "Grand Prix Defense",
          "g": "Blunt White’s Bc4 diagonal with ...e6 and ...d5 while challenging f4.",
          "b": "...d7-d5! and ...b7-b5.",
          "r": "Nge7/O-O/a6/Rb8.",
          "w": "White’s Qh5/f5-f6 kingside storm.",
          "a": [
            "g:d7-d5",
            "b:g8-e7",
            "r:h5"
          ]
        },
        "t": "core",
        "c": {
          "3": "Classic counterstrike punishing early weakening of e1-h4.",
          "11": "Undermines White’s overextended c4+d5 pawns immediately.",
          "31": "Open files and active pieces leave Black thriving."
        }
      },
      {
        "id": "dr_wing_2b4",
        "n": "vs Wing Gambit 2.b4 (...d5!)",
        "m": "1.e4 c5 2.b4 cxb4 3.a3 d5 4.exd5 Qxd5 5.Nf3 e5 6.axb4 Bxb4 7.c3 Be7 8.Na3 Nf6 9.Nb5 Qd8 10.Nxe5 O-O 11.Be2 Nc6 12.Nxc6 bxc6 13.Nd4 Qc7 14.O-O c5 15.Nb5 Qb6",
        "i": "Take the first pawn (2...cxb4), refuse the second (3...bxa3?), and counterstrike the center immediately with 3...d5!.",
        "p": {
          "st": "Gambit Counterstrike",
          "g": "Take the first pawn, refuse the second (...bxa3?), and smash the center with ...d5!.",
          "b": "...d7-d5! and ...c6-c5.",
          "r": "Qd5-d8, Nf6, Nc6, Qb6.",
          "w": "White’s Nb5 hitting c7 and open a/b files.",
          "a": [
            "g:d7-d5",
            "b:d8-a5",
            "r:c7"
          ]
        },
        "t": "core",
        "c": {
          "5": "Never grab 3...bxa3? (gives White two open files + huge lead)! Strike 3...d5! in the center instead.",
          "17": "Drops back calmly to cover the c7 fork."
        }
      },
      {
        "id": "dr_kia",
        "n": "vs King’s Indian Attack (2.Nf3 d6 3.d3)",
        "m": "1.e4 c5 2.Nf3 d6 3.d3 Nc6 4.g3 g6 5.Bg2 Bg7 6.O-O e6 7.Nbd2 Nge7 8.Re1 O-O 9.c3 b5 10.Nf1 b4 11.Bd2 Rb8 12.Ne3 Ba6 13.Qc2 bxc3 14.bxc3 Qa5 15.Rab1 Rb6",
        "i": "Same ...e6/...Nge7 setup as Closed Sicilian; your queenside ...b5-b4 storm lands long before White’s kingside play.",
        "p": {
          "st": "Closed/KIA Setup",
          "g": "Mirror the Closed Sicilian setup and strike first on the queenside with ...b5-b4.",
          "b": "...b7-b5-b4.",
          "r": "Nge7, Rb8, Ba6, Qa5.",
          "w": "White’s slow Nf1-e3-g4 kingside build.",
          "a": [
            "g:b7-b5",
            "b:a8-b8",
            "r:c3"
          ]
        },
        "t": "core",
        "c": {
          "13": "Same smooth setup as against the Closed Sicilian.",
          "19": "Races straight at White’s queenside pawn chain."
        }
      },
      {
        "id": "dr_moscow",
        "n": "vs Moscow 3.Bb5+ (5.O-O Nc6)",
        "m": "1.e4 c5 2.Nf3 d6 3.Bb5+ Bd7 4.Bxd7+ Qxd7 5.O-O Nc6 6.c3 Nf6 7.Re1 e6 8.d4 cxd4 9.cxd4 d5 10.e5 Ne4 11.Nbd2 Nxd2 12.Bxd2 Be7 13.Rc1 O-O 14.Rc3 Rfc8 15.h4 Nb4 16.Rxc8+ Rxc8 17.Bxb4 Bxb4",
        "i": "Favorable French-like structure without the bad light-squared bishop! Plant ...Ne4 and contest the c-file.",
        "p": {
          "st": "Light-Square Control",
          "g": "Neutralize Bb5+ via ...Bd7, trade light-squared bishops, and play active central chess.",
          "b": "...e7-e5 or ...d6-d5.",
          "r": "Nc6/g6/Bg7/O-O.",
          "w": "White’s Maróczy c4 clamp.",
          "a": [
            "g:d6-d5",
            "b:f8-g7",
            "r:d5"
          ]
        },
        "t": "core",
        "c": {
          "5": "Cleanest reply—trades light-squared bishops without weakening your structure.",
          "17": "Reaches a favorable French structure without Black’s usual bad bishop.",
          "19": "Strong outpost on e4."
        }
      },
      {
        "id": "dr_moscow_5c4",
        "n": "vs Moscow 3.Bb5+ 5.c4 (Maróczy)",
        "m": "1.e4 c5 2.Nf3 d6 3.Bb5+ Bd7 4.Bxd7+ Qxd7 5.c4 Nf6 6.Nc3 Nc6 7.d4 cxd4 8.Nxd4 g6 9.f3 Bg7 10.Be3 O-O",
        "i": "When White clamps with 5.c4 (Maróczy Bind), still fianchetto ...g6 and ...Bg7 to pressure d4.",
        "p": {
          "st": "Light-Square Control",
          "g": "Neutralize Bb5+ via ...Bd7, trade light-squared bishops, and play active central chess.",
          "b": "...e7-e5 or ...d6-d5.",
          "r": "Nc6/g6/Bg7/O-O.",
          "w": "White’s Maróczy c4 clamp.",
          "a": [
            "g:d6-d5",
            "b:f8-g7",
            "r:d5"
          ]
        },
        "t": "core",
        "c": {
          "15": "Develops smoothly aiming directly at White’s d4 square."
        }
      },
      {
        "id": "dr_morra",
        "n": "vs Smith-Morra 3.c3 (7...Nge7!)",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 e6 6.Bc4 a6 7.O-O Nge7 8.Bg5 h6 9.Be3 b5 10.Bb3 Ng6 11.Nd4 Bb7 12.Nxc6 Bxc6 13.f4 Be7 14.f5 Ne5 15.Bd4 Bf6 16.Kh1 O-O 17.Qe2 Rc8",
        "i": "Accept the pawn, play ...e6 and ...a6, and put the knight on e7 (NEVER ...Nf6? allowing Qe2 + e5 tempo!).",
        "p": {
          "st": "Gambit Defense",
          "g": "Stay solid up a pawn, blunt Bc4 with ...e6/...a6, and trade down.",
          "b": "...d6-d5 once developed.",
          "r": "Nge7, a6, b5, Bb7, O-O.",
          "w": "White’s Nd5/Bxf7+ sacrifices and e5 tempo hits.",
          "a": [
            "g:a7-a6",
            "b:g8-e7",
            "r:f7"
          ]
        },
        "t": "core",
        "c": {
          "9": "Shuts down the Bc4-f7 diagonal immediately.",
          "13": "Crucial! Play 7...Nge7 instead of 7...Nf6? so White can’t kick you with Qe2 and e5!.",
          "27": "Drops cleanly into the dream e5 outpost."
        }
      },
      {
        "id": "dr_bowdler",
        "n": "vs Bowdler 2.Bc4 (3.Nc3 Nc6)",
        "m": "1.e4 c5 2.Bc4 e6 3.Nc3 Nc6 4.Nf3 Nf6 5.O-O d5 6.exd5 exd5 7.Bb5 Be7 8.d4 O-O 9.dxc5 Bxc5 10.Bg5 Be6 11.Re1 h6 12.Bh4 a6 13.Ba4 Be7 14.Bb3 Qd7 15.Qd2 Rad8",
        "i": "Blunt Bc4 immediately with 2...e6, then smash the center with ...d5! and gain easy active development.",
        "p": {
          "st": "Anti-Bc4 Clamp",
          "g": "Shut down Bc4 immediately with ...e6 and smash the center with ...d5!.",
          "b": "...d7-d5 and ...c5-c4.",
          "r": "Nf6, Nc6, Be7, O-O.",
          "w": "Don’t let White castle and push e5 unchecked.",
          "a": [
            "g:d7-d5",
            "b:f8-e7",
            "r:f7"
          ]
        },
        "t": "core",
        "c": {
          "3": "Blunts the c4 bishop and prepares ...d5 with tempo!",
          "9": "Grabs the center cleanly while kicking the bishop.",
          "29": "Easy development and full central control."
        }
      },
      {
        "id": "dr_bowdler_3nf3",
        "n": "vs Bowdler 2.Bc4 3.Nf3 (...d5!)",
        "m": "1.e4 c5 2.Bc4 e6 3.Nf3 d5 4.exd5 exd5 5.Bb5+ Bd7 6.Bxd7+ Nxd7 7.O-O Ngf6 8.Re1+ Be7 9.d4 O-O",
        "i": "If White allows it with 3.Nf3, smash the center on move 3 with 3...d5!.",
        "p": {
          "st": "Anti-Bc4 Clamp",
          "g": "Shut down Bc4 immediately with ...e6 and smash the center with ...d5!.",
          "b": "...d7-d5 and ...c5-c4.",
          "r": "Nf6, Nc6, Be7, O-O.",
          "w": "Don’t let White castle and push e5 unchecked.",
          "a": [
            "g:d7-d5",
            "b:f8-e7",
            "r:f7"
          ]
        },
        "t": "core",
        "c": {
          "5": "Instant central equalizer—gains tempo against Bc4."
        }
      },
      {
        "id": "dr_bowdler_3d3",
        "n": "vs Bowdler 2.Bc4 3.d3 (...d5!)",
        "m": "1.e4 c5 2.Bc4 e6 3.d3 d5 4.exd5 exd5 5.Bb3 Nc6 6.Nf3 Nf6 7.O-O Be7 8.Re1 O-O 9.h3 h6",
        "i": "Against quiet 3.d3, ...d5! still hits the center immediately and gives Black a full pawn duo.",
        "p": {
          "st": "Anti-Bc4 Clamp",
          "g": "Shut down Bc4 immediately with ...e6 and smash the center with ...d5!.",
          "b": "...d7-d5 and ...c5-c4.",
          "r": "Nf6, Nc6, Be7, O-O.",
          "w": "Don’t let White castle and push e5 unchecked.",
          "a": [
            "g:d7-d5",
            "b:f8-e7",
            "r:f7"
          ]
        },
        "t": "core",
        "c": {
          "5": "Takes over the center cleanly with tempo on Bc4."
        }
      },
      {
        "id": "dr_bowdler_3qe2",
        "n": "vs Bowdler 2.Bc4 3.Qe2",
        "m": "1.e4 c5 2.Bc4 e6 3.Qe2 Nc6 4.Nf3 a6 5.a4 Nge7 6.O-O Ng6 7.d3 Be7 8.Be3 O-O",
        "i": "Against 3.Qe2 (which pins e6 temporarily stopping 3...d5), build solidly with ...Nc6, ...Nge7-g6, ...Be7, and ...O-O.",
        "p": {
          "st": "Anti-Bc4 Clamp",
          "g": "Shut down Bc4 immediately with ...e6 and smash the center with ...d5!.",
          "b": "...d7-d5 and ...c5-c4.",
          "r": "Nf6, Nc6, Be7, O-O.",
          "w": "Don’t let White castle and push e5 unchecked.",
          "a": [
            "g:d7-d5",
            "b:f8-e7",
            "r:f7"
          ]
        },
        "t": "core",
        "c": {
          "5": "Wait before ...d5 because White’s queen pins the e6 pawn to your king!",
          "11": "Safe maneuver preparing ...Be7 and ...O-O (followed by ...d5)."
        }
      },
      {
        "id": "dr_3qxd4",
        "n": "vs 2.d4 cxd4 3.Qxd4",
        "m": "1.e4 c5 2.d4 cxd4 3.Qxd4 Nc6 4.Qe3 Nf6 5.Nc3 g6 6.Nf3 Bg7 7.Bc4 O-O 8.O-O d6 9.Rd1 Qa5",
        "i": "Against immediate 2.d4 and 3.Qxd4, win tempo with ...Nc6 and build a comfortable Dragon setup.",
        "p": {
          "st": "Tempo Gain",
          "g": "Win tempi off White’s early queen and build a strong Dragon setup.",
          "b": "...d6-d5 or ...b7-b5.",
          "r": "Nc6, Nf6, g6, Bg7, O-O.",
          "w": "Avoid hanging e5/d6 tactics.",
          "a": [
            "g:b7-b5",
            "b:f8-g7",
            "r:d5"
          ]
        },
        "t": "core",
        "c": {
          "5": "Chases the queen immediately for free development."
        }
      },
      {
        "id": "dr_3bc4",
        "n": "vs 2.Nf3 d6 3.Bc4",
        "m": "1.e4 c5 2.Nf3 d6 3.Bc4 Nf6 4.d3 Nc6 5.O-O g6 6.c3 Bg7 7.Re1 O-O 8.Nbd2 e5 9.Nf1 h6",
        "i": "Against the calm 3.Bc4 system, transition into a solid kingside fianchetto with ...g6, ...Bg7, and ...O-O.",
        "p": {
          "st": "Positional Dragon",
          "g": "Meet the quiet 3.Bc4 setup with a comfortable Dragon fianchetto and ...d5/...e5 break.",
          "b": "...d6-d5 or ...b7-b5.",
          "r": "Nc6, Bg7, O-O, Rb8.",
          "w": "White’s quiet d4/Be3 regroup.",
          "a": [
            "g:b7-b5",
            "b:c6-a5",
            "r:d4"
          ]
        },
        "t": "core",
        "c": {
          "15": "Clamps d4 and frees Black to prepare ...d5 or ...Be6."
        }
      }
    ]
  },
  {
    "id": "fr",
    "name": "French (Advance)",
    "side": "w",
    "lines": [
      {
        "id": "fr_main_a3",
        "n": "Main 5...Qb6 6.a3",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3 c4 7.Nbd2 Na5 8.Be2 Bd7 9.O-O",
        "i": "Solid d4 chain; 6.a3 stops ...Bb4 and prepares b3 or f4.",
        "k": "",
        "leg": "fr0",
        "p": {
          "st": "French Chain",
          "g": "Closed queenside where you own kingside space and Black's pieces are tied to b3/a5.",
          "b": "Push b3 (if Black castles queenside) or f4–f5 (if Black castles kingside) to open lines.",
          "r": "Bring Re1, Nf1–g3 (or g3 + Bh3), and keep d4 rock solid.",
          "w": "Black wants ...O-O-O, ...f6, or ...Nb3—meet ...Nb3 with Nxb3 cxb3 and attack their weak b3 pawn.",
          "a": [
            "g:b2-b3",
            "g:f2-f4",
            "r:c4",
            "r:f7"
          ]
        },
        "t": "core"
      },
      {
        "id": "fr_bd7",
        "n": "5...Bd7 (flexible)",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Bd7 6.Be2 Nge7 7.O-O Nf5 8.dxc5 Bxc5 9.Bd3",
        "i": "Take dxc5 once Black commits ...Nf5, then aim Bd3 straight at f5 and h7.",
        "k": "",
        "leg": "fr1",
        "p": {
          "st": "Space Edge",
          "g": "Open d-file and active Bd3; you gave up d4 to win space on the queenside and kingside.",
          "b": "Push b4 (kicking Bc5 and grabbing queenside space) or c4 to open lines.",
          "r": "Develop Nbd2–b3, Bf4, and Re1 to control the e-file and d4 square.",
          "w": "Black wants ...O-O, ...f6, and ...Qc7 to hit e5—keep e5 backed up with Bf4 and Re1.",
          "a": [
            "g:b2-b4",
            "b:b1-d2",
            "r:f5",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "fr_nh6",
        "n": "5...Nh6 (knight tour)",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Nh6 6.Bd3 cxd4 7.cxd4 Nf5 8.Bxf5 exf5 9.Nc3 Be6 10.O-O",
        "i": "Trade Bd3 for the f5 knight, saddling Black with doubled f-pawns and a bad light bishop.",
        "k": "",
        "leg": "fr2",
        "p": {
          "st": "French Chain",
          "g": "Black has doubled f-pawns and a trapped light bishop on e6; your knights have great outposts.",
          "b": "Push b4–b5 (or a3+b4) on the queenside, or play Ne2–f4 to target d5 and e6.",
          "r": "Route Nc3–e2–f4 (dominating d5 and harassing Be6!), put Rc1 on the open c-file.",
          "w": "Black wants ...Be7, ...O-O, and ...g5–g4 on the kingside—keep the c-file and d5 under tight control.",
          "a": [
            "b:c3-e2",
            "b:e2-f4",
            "r:d5",
            "r:e6"
          ]
        },
        "t": "core"
      },
      {
        "id": "fr_4cxd4",
        "n": "4...cxd4 5.cxd4 Nc6",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 cxd4 5.cxd4 Nc6 6.Nf3 Nge7 7.Nc3 Nf5 8.Be3 Be7 9.Bd3",
        "i": "Early ...cxd4 gifts you the c3 square for free; build a huge space bind.",
        "k": "",
        "leg": "fr3",
        "p": {
          "st": "French Chain",
          "g": "Dream Advance French where your b1 knight reached c3 freely and your pieces point at Black's king.",
          "b": "Castle O-O and look for f4–f5 or a3 + b4 depending on where Black castles.",
          "r": "Castle O-O, bring Rc1 on the open c-file, and trade Bxf5 only if it damages Black's structure.",
          "w": "Black wants ...Nxe3 fxe3 (don't fear it—it opens your f-file and strengthens d4!) and ...f6.",
          "a": [
            "b:e1-g1",
            "b:a1-c1",
            "r:f5",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "fr_3b6",
        "n": "3...b6 (bad-bishop trade)",
        "m": "1.e4 e6 2.d4 d5 3.e5 b6 4.c3 Qd7 5.Nf3 Ba6 6.Bxa6 Nxa6 7.O-O c5 8.Qe2",
        "i": "Let Black spend two moves trading bishops; Qe2 hits a6 and you keep kingside space.",
        "k": "",
        "leg": "fr4",
        "p": {
          "st": "French Chain",
          "g": "You have a big lead in development and kingside space while Black's knight is stranded on a6.",
          "b": "Push c4 (once developed) or f4–f5 to launch a kingside attack.",
          "r": "Develop Nbd2, Re1, Nf1–g3, and h4–h5 if Black castles kingside.",
          "w": "Black wants ...Nc7, ...Ne7–f5, and ...cxd4—keep attacking before Black untangles.",
          "a": [
            "b:b1-d2",
            "g:f2-f4",
            "r:a6",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "fr_a3_b4",
        "n": "6.a3 Nh6 7.b4",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3 Nh6 7.b4 cxd4 8.cxd4 Nf5 9.Bb2 Be7 10.Bd3",
        "i": "b4 grabs queenside space and frees b2 to guard d4. Stockfish: ~+0.2 White.",
        "k": "",
        "leg": "fr5",
        "p": {
          "st": "French Chain",
          "g": "Big queenside space with b4 and a solid d4 chain protected by Bb2.",
          "b": "Push b5 (kicking Nc6) or g4 if Black gets greedy on d4.",
          "r": "Castle O-O, develop Nbd2–b3–c5 (monster outpost on c5!), and put Rc1 on the c-file.",
          "w": "Watch for ...a5 undermining b4—meet ...a5 with b5 or Nc3 cleanly.",
          "a": [
            "b:b1-d2",
            "g:b4-b5",
            "r:c5",
            "r:f5"
          ]
        },
        "t": "core"
      },
      {
        "id": "fr_blunder_nxd4",
        "n": "Blunder 8...Nxd4?? 9.Nxd4!",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3 Nh6 7.b4 cxd4 8.cxd4 Nxd4 9.Nxd4 Qxd4 10.Bb5+",
        "i": "Famous Milner-Barry / French Advance trap! 10.Bb5+ is a discovered attack winning Black's queen!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You win Black's queen on d4 with a discovered check—completely winning.",
          "b": "No pawn breaks needed—just simplify and convert the extra queen.",
          "r": "Capture Qxd4 on the next move, castle O-O, and trade every piece in sight.",
          "w": "Keep your king safe with O-O so Black gets zero cheap counter-checks.",
          "a": [
            "b:d1-d4",
            "r:d4",
            "r:e8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "fr_3nc6",
        "n": "3...Nc6?! (blocked c-pawn)",
        "m": "1.e4 e6 2.d4 d5 3.e5 Nc6 4.Nf3 f6 5.Bb5 Bd7 6.O-O",
        "i": "Off-engine 3...Nc6?! blocks Black’s ...c5 break; pin it with Bb5 and castle.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Black cannot challenge d4 with ...c5, leaving you a dream Advance French.",
          "b": "Meet ...fxe5 with Nxe5 or dxe5, keeping a grip on e5.",
          "r": "Develop c3, Re1, and Nbd2–f1–g3.",
          "w": "Watch ...Nxe5 Nxe5 Bxb5—keep an eye on Bb5 if ...a6 comes.",
          "a": [
            "b:f1-e1",
            "b:b1-d2",
            "r:e5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "fr_3f6_trap",
        "n": "Blunder 3...f6? Bd3 + Qh5+!",
        "m": "1.e4 e6 2.d4 d5 3.e5 f6 4.Bd3 c5 5.Qh5+ g6 6.Bxg6+ hxg6 7.Qxh8",
        "i": "Punishes premature 3...f6? with 4.Bd3! threatening Qh5+ winning the h8 rook.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You won the h8 rook and shattered Black’s kingside.",
          "b": "Develop Nf3, O-O, and dxc5 to simplify.",
          "r": "Pull Qh4/Qg7 back safely, develop Nf3 + Nc3, and castle.",
          "w": "Don’t get your queen trapped on h8—retreat it promptly.",
          "a": [
            "b:g1-f3",
            "b:e1-g1",
            "r:e8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "fr_4qb6",
        "n": "4...Qb6 5...Nc6 (→ main)",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Qb6 5.Nf3 Nc6 6.a3 c4 7.Nbd2 Na5 8.Be2 Bd7 9.O-O",
        "i": "Transposes straight into your main 6.a3 Advance French line.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Closed queenside where you own kingside space and Black's pieces are tied down.",
          "b": "Push b3 (if Black castles long) or f4–f5 (if Black castles short).",
          "r": "Bring Re1, Nf1–g3, and keep d4 rock solid.",
          "w": "Black wants ...O-O-O or ...f6—keep d4 defended and counter-strike on time.",
          "a": [
            "g:b2-b3",
            "g:f2-f4",
            "r:c4"
          ]
        },
        "t": "core"
      },
      {
        "id": "fr_a3_bd7",
        "n": "6.a3 Bd7 7.b4",
        "m": "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3 Bd7 7.b4 cxd4 8.cxd4 Rc8 9.Bb2",
        "i": "Punish 6...Bd7 (leaving c5 undefended) with 7.b4! grabbing queenside space and fianchettoing Bb2.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Big queenside space with b4 and a rock-solid d4 chain backed by Bb2.",
          "b": "Push b5 (kicking Nc6) or prepare Bd3 + O-O and f4.",
          "r": "Develop Bd3, O-O, Nbd2–b3–c5.",
          "w": "Watch for ...a5 undermining b4—meet ...a5 with b5 or Nc3.",
          "a": [
            "b:f1-d3",
            "g:b4-b5",
            "r:c5"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "sd",
    "name": "Scandinavian",
    "side": "w",
    "lines": [
      {
        "id": "sp_scandi_qa5",
        "n": "Scandi 3...Qa5 (main)",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 c6 6.Bc4 Bf5 7.Bd2 e6 8.Nd5 Qd8 9.Nxf6+ Qxf6 10.Qe2",
        "i": "Nd5 discovers the Bd2 threat on Qa5 and forces Black's queen back.",
        "k": "",
        "leg": "sp0",
        "p": {
          "st": "Space Edge",
          "g": "Lead in development, safer king options, and easy central control.",
          "b": "Push c3 + O-O-O (or O-O) and d4–d5 if Black stays uncastled.",
          "r": "Castle queenside (O-O-O) or kingside, bring Rhe1/Rad1, and harass the f6 queen with Bg5.",
          "w": "Watch out for ...Bxc2 (after Qe2, c2 is defended? No—watch c2 if you play O-O-O, or play c3/Bb3 first!).",
          "a": [
            "b:c1-g5",
            "b:e1-c1",
            "r:f6",
            "r:c2"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_scandi_qd6",
        "n": "Scandi 3...Qd6",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qd6 4.d4 Nf6 5.Nf3 a6 6.g3 Bg4 7.Bg2 Nc6 8.O-O O-O-O 9.Bf4",
        "i": "Fianchetto Bg2 staring down the long diagonal and kick Qd6 with Bf4.",
        "k": "",
        "leg": "sp1",
        "p": {
          "st": "Opposite Castling",
          "g": "Opposite-side castling where your g2 bishop slices directly toward Black's c8 king.",
          "b": "Push d5 (or b4–b5) to rip open the long diagonal and attack Black's queenside.",
          "r": "Put Re1 on the e-file, jump Ne5 (unleashing Bg2!), and bring Qd2/Qe2.",
          "w": "Black wants ...e5 or ...h5–h4—strike on the queenside and center first!",
          "a": [
            "g:d4-d5",
            "b:f3-e5",
            "r:b7",
            "r:c8"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_scandi_qd8",
        "n": "Scandi 3...Qd8 (retreat)",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qd8 4.d4 Nf6 5.Nf3 Bg4 6.h3 Bxf3 7.Qxf3 c6 8.Be3 e6 9.O-O-O",
        "i": "Black lost two tempi; keep the bishop pair, castle long, and storm the kingside.",
        "k": "",
        "leg": "sp2",
        "p": {
          "st": "Opposite Castling",
          "g": "Bishop pair + massive lead in development + kingside pawn storm ready to roll.",
          "b": "Launch g4–g5 (and h4) to blow open Black's kingside before they can counterattack.",
          "r": "Develop Bd3 (aiming at h7), bring Rhe1/Kb1, and keep queens on the board.",
          "w": "Black wants ...Bb4 and ...Nd5 to trade pieces—meet ...Bb4 with Ne4/Bd2 and keep attacking.",
          "a": [
            "g:g2-g4",
            "b:f1-d3",
            "r:h7",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_scandi_nf6",
        "n": "Scandi 2...Nf6 (modern)",
        "m": "1.e4 d5 2.exd5 Nf6 3.d4 Nxd5 4.Nf3 Bg4 5.Be2 e6 6.O-O Be7 7.c4 Nb6 8.Nc3",
        "i": "Develop first, castle, then seize a huge center with c4 and Nc3.",
        "k": "",
        "leg": "sp3",
        "p": {
          "st": "Space Edge",
          "g": "Big central space advantage (c4+d4) and active pieces; Black's b6 knight is passive.",
          "b": "Push d4–d5 (once rooks are ready) or b3 + Bb2 to dominate the center.",
          "r": "Play Be3, h3 (asking Bg4), b3, and put Rc1 + Qd2 on the central files.",
          "w": "Black wants ...c5 or ...Bf6 to pressure d4—keep d4 solidly backed by Be3 and Qd2.",
          "a": [
            "b:c1-e3",
            "g:h2-h3",
            "r:d5",
            "r:b6"
          ]
        },
        "t": "core",
        "c": {
          "12": "Kick the centralized d5 knight back to b6 right away with 7.c4 (don’t play passive h3!) to claim huge space.",
          "14": "Develop Nc3 cleanly backing up d4 and preparing Be3/Rc1."
        }
      },
      {
        "id": "sp_portuguese",
        "n": "Portuguese 3...Bg4",
        "m": "1.e4 d5 2.exd5 Nf6 3.d4 Bg4 4.f3 Bf5 5.Bb5+ Nbd7 6.c4 e6 7.dxe6 Bxe6 8.d5 Bf5 9.Nc3",
        "i": "Kick with f3, check with Bb5+, and hold the extra pawn cleanly. Stockfish: ~+0.6.",
        "k": "",
        "leg": "sp5",
        "p": {
          "st": "Space Edge",
          "g": "You are a clean pawn up with a strong d5 wedge cramping Black's pieces.",
          "b": "Keep the center solid; push g4 later only if your king is safe.",
          "r": "Develop Nge2, O-O (or Be3 + Qd2), and trade off Black's active bishops.",
          "w": "Black wants ...Bc5 + ...O-O to keep your king from castling—use Be3 or Nge2–d4 to block the diagonal.",
          "a": [
            "b:g1-e2",
            "b:c1-e3",
            "r:d5",
            "r:c5"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_scandi_qa5_bf5",
        "n": "Scandi 3...Qa5 5...Bf5",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 Bf5 6.Bc4 e6 7.Bd2 c6 8.Nd5 Qd8 9.Nxf6+",
        "i": "Same Nd5 discovered attack in a slightly different move order.",
        "k": "",
        "leg": "sp6",
        "p": {
          "st": "Space Edge",
          "g": "You forced Black's queen back and damaged their structure (if ...gxf6) or won tempi (if ...Qxf6).",
          "b": "Push c3 (to secure d4) and prepare d4–d5 if Black stays uncastled.",
          "r": "Play Qe2, O-O-O (or O-O), and Rhe1 to dominate the open central files.",
          "w": "Always check if Black's f5 bishop is eyeing c2 before castling long.",
          "a": [
            "b:d1-e2",
            "b:e1-c1",
            "r:f6",
            "r:c2"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_scandi_qa5_bg4",
        "n": "Scandi 3...Qa5 5...Bg4",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 Bg4 6.h3 Bh5 7.g4 Bg6 8.Ne5 e6 9.h4",
        "i": "Chase Bg4 with h3+g4+Ne5 and threaten h5 trapping the bishop! Stockfish: ~+1.",
        "k": "",
        "leg": "sp7",
        "p": {
          "st": "Space Edge",
          "g": "Black's g6 bishop is nearly trapped and you have massive kingside space.",
          "b": "Push h5 (winning the bishop or forcing ...Be4) and f4 if Black retreats.",
          "r": "Develop Bg2 (or Bd2), Qe2, and O-O-O (never O-O after g4+h4!).",
          "w": "Black will try ...Bb4 or ...Nbd7 to counterattack your center—stay sharp and castle queenside.",
          "a": [
            "g:h4-h5",
            "b:c1-d2",
            "r:g6"
          ]
        },
        "t": "core"
      },
      {
        "id": "sd_qe5",
        "n": "3...Qe5+ (Be2 tempo)",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qe5+ 4.Be2 c6 5.Nf3 Qc7 6.d4 Bf5 7.O-O e6 8.Re1",
        "i": "Block the check calmly with Be2, then gain tempo on the queen with Nf3 and d4.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a clean development lead and central control while Black spent extra queen moves.",
          "b": "Push c4 or Ne5 + f4 to claim more space in the center.",
          "r": "Develop Bd2/Bg5, Re1, and Qd2/Qe2 to connect rooks.",
          "w": "Black wants ...Nf6, ...Bd6, and ...Nbd7 to catch up—keep your pieces active.",
          "a": [
            "g:c2-c4",
            "b:f3-e5",
            "r:e5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "sd_qe6_trap",
        "n": "Blunder 3...Qe6+? Qxg2?",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qe6+ 4.Be2 Qg6 5.Nf3 Qxg2 6.Rg1 Qh3 7.d4",
        "i": "Greedy ...Qe6+ and ...Qxg2? walks into Rg1 and a crushing development lead.",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You are miles ahead in development with an open g-file aimed straight at Black.",
          "b": "Push d5 to drive Black back and open diagonals for Bc1 and Qd1.",
          "r": "Bring Bf4, Rg3, and Qd2 + O-O-O to trap or bully the stranded queen.",
          "w": "Watch for ...Bg4 pinning Nf3—keep Rg3 and Bf4 ready.",
          "a": [
            "b:g1-g3",
            "b:c1-f4",
            "r:h3"
          ]
        },
        "t": "trap"
      },
      {
        "id": "sd_2nf6_nc6",
        "n": "2...Nf6 4...Nc6?! (kick)",
        "m": "1.e4 d5 2.exd5 Nf6 3.d4 Nxd5 4.Nf3 Nc6 5.c4 Nb6 6.d5 Nb8 7.Nc3",
        "i": "Off-engine 4...Nc6?! gets driven all the way back by c4 and d5.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Huge central space advantage; Black already wasted moves retreating both knights.",
          "b": "Push c5 (once supported) or f4 to suffocate Black.",
          "r": "Develop Be3, Be2/Bd3, O-O, and Rc1 to dominate the board.",
          "w": "Black wants ...e6 or ...Bg4 to chip at d5—protect d5 with Nc3 and Be2.",
          "a": [
            "g:c4-c5",
            "b:c1-e3",
            "r:d5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "sd_2c6",
        "n": "Blackburne-Kloosterboer 2...c6",
        "m": "1.e4 d5 2.exd5 c6 3.dxc6 Nxc6 4.Nf3 e5 5.Bb5 Bd6 6.O-O",
        "i": "Black gambits a pawn for nothing; take on c6, pin with Bb5, and castle.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You are a clean pawn up with zero weaknesses and a safe king.",
          "b": "Strike with d4 (after Re1) to challenge Black’s e5 pawn.",
          "r": "Play Re1, Nc3, and d4 to open the center and trade down.",
          "w": "Black wants ...Nge7, ...O-O, and ...Bg4—trade pieces whenever possible.",
          "a": [
            "b:f1-e1",
            "g:d2-d4",
            "r:e5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "sd_4c6",
        "n": "3...Qa5 4...c6 (→ main)",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 c6 5.Nf3 Nf6 6.Bc4 Bf5 7.Bd2 e6 8.Nd5 Qd8 9.Nxf6+",
        "i": "Transposes straight into your main 3...Qa5 Scandinavian line with Nd5.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Lead in development and central control after forcing Black's queen back.",
          "b": "Push c3 and prepare d4–d5 if Black stays uncastled.",
          "r": "Play Qe2, O-O-O (or O-O), and Rhe1.",
          "w": "Watch c2 against ...Bf5 before playing O-O-O.",
          "a": [
            "b:d1-e2",
            "b:e1-c1",
            "r:f6"
          ]
        },
        "t": "core"
      },
      {
        "id": "sd_2nf6_g6",
        "n": "2...Nf6 3...g6",
        "m": "1.e4 d5 2.exd5 Nf6 3.d4 g6 4.c4 Bg7 5.Nc3 O-O 6.Nf3",
        "i": "Against the fianchetto Modern Scandi, build a big c4+d4 center and develop smoothly.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Full classical c4+d4 center with easy development and extra space.",
          "b": "Push h3 (stopping ...Bg4) and Be2 + O-O.",
          "r": "Develop Be2, O-O, Re1, and Be3/Qd2.",
          "w": "Black wants ...c6 and ...Bg4—play h3 to stop ...Bg4.",
          "a": [
            "b:f1-e2",
            "g:h2-h3",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "sd_my_3",
        "n": "My lines: 9... h5 … 10. Nc4",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 Nf6 5.d4 Bg4 6.h3 Bh5 7.g4 Bg6 8.Nd2 c6 9.h4 h5 10.Nc4",
        "i": "Added from my own study/games (Dec 22).",
        "t": "alt"
      },
      {
        "id": "sd_my_4",
        "n": "My lines: 9... h6 … 12. Bf4",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 Nf6 5.d4 Bg4 6.h3 Bh5 7.g4 Bg6 8.Nd2 c6 9.h4 h6 10.Nc4 Qc7 11.Qf3 e6 12.Bf4",
        "i": "Added from my own study/games (Dec 22).",
        "t": "alt"
      },
      {
        "id": "sd_my_5",
        "n": "My lines: 6... Qh5 … 13. Qh5",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 Nf6 5.d4 Bg4 6.h3 Qh5 7.hxg4 Qxh1 8.Ne2 Nxg4 9.Ng3 Qxf1+ 10.Kxf1 Nc6 11.c3 O-O-O 12.Ng5 Nh6 13.Qh5",
        "i": "Added from my own study/games (Dec 22).",
        "t": "alt"
      },
      {
        "id": "sd_my_6",
        "n": "My lines: 5... Bg4 … 10. Nxg6",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 c6 5.d4 Bg4 6.h3 Bh5 7.g4 Bg6 8.h4 h6 9.Ne5 Nd7 10.Nxg6",
        "i": "Added from my own study/games (Dec 22).",
        "t": "alt"
      },
      {
        "id": "sd_my_7",
        "n": "My lines: 5... Nf6 … 13. O-O-O",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 c6 5.d4 Nf6 6.Bc4 Bg4 7.h3 Bh5 8.Bd2 e6 9.g4 Bg6 10.h4 Nxg4 11.h5 Bf5 12.Qe2 Nd7 13.O-O-O",
        "i": "Added from my own study/games (Dec 22).",
        "t": "alt"
      },
      {
        "id": "sd_my_8",
        "n": "My lines: 5... Bf5 … 11. O-O-O",
        "m": "1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.Nf3 c6 5.d4 Bf5 6.Bd2 e6 7.Bc4 Qc7 8.Nh4 Bg6 9.Nxg6 hxg6 10.Qf3 Nf6 11.O-O-O",
        "i": "Added from my own study/games (Dec 22).",
        "t": "alt"
      }
    ]
  },
  {
    "id": "pi",
    "name": "Pirc / Modern",
    "side": "w",
    "lines": [
      {
        "id": "sp_pirc_150",
        "n": "Pirc / Modern (150 Attack)",
        "m": "1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Be3 Bg7 5.Qd2 c6 6.f3 b5 7.O-O-O Nbd7 8.Bh6",
        "i": "Universal 150 Attack: castle long, trade off Black's g7 bishop with Bh6, and push h4–h5.",
        "k": "",
        "leg": "sp4",
        "p": {
          "st": "Opposite Castling",
          "g": "Classic opposite-side castling race—trading g7 strips Black's king of its best defender.",
          "b": "Push h4–h5 (and g4) to crack open the h-file straight to Black's king.",
          "r": "Bring Nge2–g3 (or Kb1 + Bd3), double rooks on the h-file, and deliver mate on h7/h8.",
          "w": "Black is pushing ...b5–b4 + ...Qa5 on your king—play Kb1 if needed, but never slow down h4–h5!",
          "a": [
            "g:h2-h4",
            "b:h6-g7",
            "r:g7",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_pirc_e5",
        "n": "Pirc 3...e5 (queen trade)",
        "m": "1.e4 d6 2.d4 Nf6 3.Nc3 e5 4.dxe5 dxe5 5.Qxd8+ Kxd8 6.Bc4",
        "i": "Trade queens to strip Black's castling rights and hit f7 immediately.",
        "k": "",
        "leg": "sp8",
        "p": {
          "st": "Open Center",
          "g": "Favorable queenless middlegame: Black's king is stuck in the center and f7 is under fire.",
          "b": "Push f3 (to blunt ...Ng4/...Bg4) and a4/h3 to control space.",
          "r": "Develop Be3, O-O-O+ (with check!), Nf3, and bring Rhe1 onto the open files.",
          "w": "Black wants ...Be6 to trade off your strong c4 bishop—accept the trade only if it doubles their e-pawns!",
          "a": [
            "b:c1-e3",
            "b:e1-c1",
            "r:f7",
            "r:d8"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_1d6_2e5",
        "n": "1...d6 2...e5 (queen trade)",
        "m": "1.e4 d6 2.d4 e5 3.dxe5 dxe5 4.Qxd8+ Kxd8 5.Bc4",
        "i": "Same queenless edge: Black loses castling rights and f7 is immediately weak.",
        "k": "",
        "leg": "sp9",
        "p": {
          "st": "Open Center",
          "g": "Clean endgame-style advantage with faster development and open d-file.",
          "b": "Play f3 or Be3 + Nc3 + O-O-O+ to seize the d-file with tempo.",
          "r": "Develop Nf3, Nc3, Be3, and O-O-O+ to pressure e5 and d8.",
          "w": "Black wants ...Be6 and ...c6 + ...Kc7 to tuck the king away—use your lead in development immediately.",
          "a": [
            "b:g1-f3",
            "b:b1-c3",
            "r:f7",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_modern_1g6",
        "n": "Modern 1...g6 (150 Attack)",
        "m": "1.e4 g6 2.d4 Bg7 3.Nc3 d6 4.Be3 a6 5.Qd2 b5 6.f3 Nd7 7.h4",
        "i": "Same 150 Attack recipe against the Modern; h4–h5 rips open the h-file. Stockfish: ~+0.7.",
        "k": "",
        "leg": "sp10",
        "p": {
          "st": "Opposite Castling",
          "g": "Direct kingside attack against Black's fianchetto while Black tries to expand on the queenside.",
          "b": "Push h5 (and g4) to crack open g6/h7; play Bh6 to eliminate Black's g7 defender.",
          "r": "Castle O-O-O, develop Nge2–f4 (or Nh3), and double rooks on the h-file.",
          "w": "Black wants ...Bb7, ...c5, and ...b4 to attack your king—keep your attack faster on the h-file.",
          "a": [
            "g:h4-h5",
            "b:e3-h6",
            "r:g7",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "pi_ng4",
        "n": "150 Attack 5...Ng4?!",
        "m": "1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Be3 Bg7 5.Qd2 Ng4 6.Bg5 h6 7.Bh4 g5 8.Bg3",
        "i": "Premature ...Ng4?! only forces Black to overextend ...h6 and ...g5.",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Black shattered their own kingside pawn cover before castling.",
          "b": "Push h4! to rip open the weakened g5/h6 pawns immediately.",
          "r": "Castle O-O-O, bring f3, and target g5 with h4 and Bf2/Nh3.",
          "w": "Black may try ...Nc6 + ...e5 in the center—keep d4 solid with O-O-O.",
          "a": [
            "g:h2-h4",
            "b:e1-c1",
            "r:g5",
            "r:h6"
          ]
        },
        "t": "extra"
      },
      {
        "id": "pi_3c5",
        "n": "Pirc 3...c5?!",
        "m": "1.e4 d6 2.d4 Nf6 3.Nc3 c5 4.dxc5 Qa5 5.Bd3 Qxc5 6.Nf3",
        "i": "Off-engine 3...c5?! opens the center early; recapture development with Bd3 and Nf3.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "You have an easy development lead and Black’s queen is exposed on c5.",
          "b": "Play e5 or Be3 + O-O and c4 to gain central space.",
          "r": "Develop Be3 (kicking the queen), O-O, and Qe2 + Rad1.",
          "w": "Watch for ...Bg4 pinning Nf3—meet ...Nc6 with h3 and O-O.",
          "a": [
            "b:c1-e3",
            "b:e1-g1",
            "r:c5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "pi_hippo",
        "n": "Modern Hippo 3...b6",
        "m": "1.e4 g6 2.d4 Bg7 3.Nc3 b6 4.Be3 Bb7 5.Qd2 d6 6.O-O-O Nd7 7.f3",
        "i": "Against the double-fianchetto Hippo, build the 150 Attack and castle long.",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "You control the center and have a ready-made kingside pawn storm.",
          "b": "Push h4–h5 and Bh6 to trade off Black’s dark-squared bishop.",
          "r": "Develop Nge2/Nh3, Bh6, and Kb1 before launching g4.",
          "w": "Black wants ...e6, ...Ne7, and ...c5—keep the center closed or meet ...c5 with d5.",
          "a": [
            "g:h2-h4",
            "b:e3-h6",
            "r:g7"
          ]
        },
        "t": "extra"
      },
      {
        "id": "pi_nbd7",
        "n": "1...d6 3...Nbd7 (Rat)",
        "m": "1.e4 d6 2.d4 Nf6 3.Nc3 Nbd7 4.f4 e5 5.Nf3 Be7 6.Bc4 O-O 7.O-O",
        "i": "Punish passive ...Nbd7 with 4.f4!, claiming space and targeting f7.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a big central and kingside space edge with active pieces.",
          "b": "Keep tension or push fxe5 dxe5 and a4 to control the board.",
          "r": "Develop Qe1–g3 or Be3 + Rad1, aiming at e5 and f7.",
          "w": "Black wants ...exd4 Nxd4 Nc5—defend e4 cleanly and keep Bc4 active.",
          "a": [
            "b:d1-e1",
            "b:c1-e3",
            "r:f7"
          ]
        },
        "t": "extra"
      },
      {
        "id": "pi_1d6_2g6",
        "n": "1...d6 2...g6 (→ Modern)",
        "m": "1.e4 d6 2.d4 g6 3.Nc3 Bg7 4.Be3 a6 5.Qd2 b5 6.f3 Nd7 7.h4",
        "i": "Same position as your 1...g6 Modern line; same 150 Attack plan with h4–h5.",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Direct kingside attack against Black's fianchetto while Black pushes on the queenside.",
          "b": "Push h5 and g4 to crack open g6/h7; play Bh6 to trade off Bg7.",
          "r": "Castle O-O-O, develop Nge2–f4, and double rooks on the h-file.",
          "w": "Black wants ...Bb7, ...c5, and ...b4—keep your h-file attack faster.",
          "a": [
            "g:h4-h5",
            "b:e3-h6",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "pi_mod_3c5",
        "n": "Modern 3...c5",
        "m": "1.e4 g6 2.d4 Bg7 3.Nc3 c5 4.dxc5 Qa5 5.Bd3 Qxc5 6.Nf3",
        "i": "Take on c5, protect e4 with Bd3, and enjoy a big lead in development.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Easy development lead while Black's queen is exposed on c5.",
          "b": "Play O-O, Be3 (kicking the queen), and e5 or c4.",
          "r": "Develop O-O, Be3, and Qe2 + Rad1.",
          "w": "Watch for ...Bxc3+ bxc3 Qxc3+—6.Nf3 and 7.O-O keep everything safe.",
          "a": [
            "b:e1-g1",
            "b:c1-e3",
            "r:c5"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "nc",
    "name": "Nimzowitsch (1...Nc6)",
    "side": "w",
    "lines": [
      {
        "id": "sp_nc6_d5",
        "n": "Nimzowitsch 1...Nc6 2...d5",
        "m": "1.e4 Nc6 2.d4 d5 3.Nc3 dxe4 4.d5 Ne5 5.Qd4 Ng6 6.Qxe4",
        "i": "Punishes 1...Nc6 2...d5 by kicking the knight around and winning massive central space.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Your d5 pawn splits the board in two, your queen is dominant, and Black wasted three moves with one knight.",
          "b": "Push c4 (after Nf3/Bb5+) or h4–h5 to harass the passive g6 knight.",
          "r": "Develop Nf3, Bb5+ (disrupting Black further), Bg5/Be3, and O-O-O.",
          "w": "Black wants ...Nf6 (hitting your queen) and ...e6 to chip at d5—drop your queen to a4/d4 and keep the bind.",
          "a": [
            "b:f1-b5",
            "b:g1-f3",
            "r:d5",
            "r:g6"
          ]
        },
        "t": "core"
      },
      {
        "id": "sp_nc6_e5",
        "n": "Nimzowitsch 1...Nc6 2...e5",
        "m": "1.e4 Nc6 2.d4 e5 3.d5 Nce7 4.Nf3 Ng6 5.h4",
        "i": "Grab space with 3.d5 and immediately threaten h4–h5 against Black's cramped kingside.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Huge central space advantage and Black's pieces are tripping over each other.",
          "b": "Push h5 (forcing ...Nf4 or ...N6e7) and c4 to claim the whole board.",
          "r": "Develop Nc3, Be3, Qd2, and O-O-O (or Be2 + O-O if you prefer calm control).",
          "w": "Black wants ...Bc5 and ...d6 + ...f5 to counterattack—keep h5 and c4 rolling.",
          "a": [
            "g:h4-h5",
            "g:c2-c4",
            "r:g6",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "nc_2e6",
        "n": "1...Nc6 2...e6 (blocked c-pawn)",
        "m": "1.e4 Nc6 2.d4 e6 3.Nf3 d5 4.Nc3 Bb4 5.e5 Nge7 6.a3 Bxc3+ 7.bxc3",
        "i": "Like a French Winawer where Black blocked their own ...c5 break with ...Nc6!",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "You have the bishop pair and Black has zero ...c5 counterplay against d4.",
          "b": "Push a4 + Ba3 to dominate the dark squares and freeze Black’s queenside.",
          "r": "Develop Bd3, O-O, and a4–Ba3, or Ng5 + Qh5 on the kingside.",
          "w": "Black wants ...Na5–c4 and ...b6—trade dark bishops with Ba3!",
          "a": [
            "b:c1-a3",
            "b:f1-d3",
            "r:c4"
          ]
        },
        "t": "extra"
      },
      {
        "id": "nc_colorado",
        "n": "Colorado Gambit 2...f5?!",
        "m": "1.e4 Nc6 2.d4 f5 3.exf5 d5 4.Qh5+ g6 5.fxg6 Nf6 6.g7+ Nxh5 7.gxh8=Q",
        "i": "Refutes 2...f5?! on the spot: 4.Qh5+ and 6.g7+ wins the rook with promotion!",
        "k": "p",
        "p": {
          "st": "Punish Blunder",
          "g": "You are up a full rook and an extra queen/material—completely winning.",
          "b": "Develop normally with d4/Nc3/Nf3 and trade queens if offered.",
          "r": "Bring Qh8 back safely, develop Nf3, Be2/Bd3, and castle.",
          "w": "Watch your king on e1 against ...Bg7/Bf5—castle promptly.",
          "a": [
            "b:h8-e5",
            "b:g1-f3",
            "r:e8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "nc_2d6",
        "n": "1...Nc6 2...d6?! (Steamroll)",
        "m": "1.e4 Nc6 2.d4 d6 3.d5 Ne5 4.f4 Ng6 5.Nf3 e5 6.dxe6 Bxe6 7.Bd3",
        "i": "Kick the knight around with d5 + f4, then open the center with dxe6.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a big space advantage and active pieces while Black’s knight is awkward on g6.",
          "b": "Push f5 later to kick Be6 and grab kingside space, or c4.",
          "r": "Castle O-O, play Nc3, and bring Qe2/f5.",
          "w": "Watch for ...Nh4 or ...Bg4—castle quickly and stay solid.",
          "a": [
            "g:f4-f5",
            "b:e1-g1",
            "r:e6"
          ]
        },
        "t": "extra"
      },
      {
        "id": "nc_2d5_e6",
        "n": "2...d5 3...e6 (→ French)",
        "m": "1.e4 Nc6 2.d4 d5 3.Nc3 e6 4.Nf3 Bb4 5.e5 Nge7 6.a3 Bxc3+ 7.bxc3",
        "i": "Transposes straight into your blocked-c-pawn French Winawer line.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Bishop pair and zero ...c5 counterplay for Black because Nc6 blocks the c-pawn.",
          "b": "Push a4 + Ba3 to dominate the dark squares.",
          "r": "Develop Bd3, O-O, and a4–Ba3.",
          "w": "Black wants ...Na5–c4—trade off their dark bishop with Ba3!",
          "a": [
            "b:c1-a3",
            "b:f1-d3",
            "r:c4"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "mo",
    "name": "Smith-Morra",
    "side": "w",
    "lines": [
      {
        "id": "mo_main",
        "n": "Accepted main (Rd1 + Be3)",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 e6 7.O-O Nf6 8.Qe2 Be7 9.Rd1 e5 10.Be3 O-O 11.Rac1",
        "i": "Textbook Morra setup: Rd1 on the d-file, Rac1 on the c-file, full compensation. Stockfish: equal.",
        "k": "",
        "leg": "mo0",
        "p": {
          "st": "Gambit Attack",
          "g": "Pawn down for total control of the open c- and d-files plus a permanent hole on d5.",
          "b": "Play h3 (stopping ...Bg4) and b4–b5 (kicking Nc6 off d5!) to seize the d5 outpost.",
          "r": "Route Nd5 (after kicking c6), target d6 down the d-file, and watch for Nd5/Bxf7+ tactics.",
          "w": "Black wants ...Bg4 or ...Be6 to trade pieces and reach an endgame a pawn up—avoid trades!",
          "a": [
            "g:h2-h3",
            "b:c3-d5",
            "r:d5",
            "r:d6"
          ]
        },
        "t": "core"
      },
      {
        "id": "mo_6nf6_trap",
        "n": "6...Nf6? 7.e5! (trap)",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 Nf6 7.e5 dxe5 8.Qxd8+ Nxd8 9.Nb5",
        "i": "Punishes early 6...Nf6? with 7.e5!, opening the d-file for Nb5–c7+ fork. Stockfish: +1 White.",
        "k": "p",
        "leg": "mo1",
        "p": {
          "st": "Punish Blunder",
          "g": "You force Black's king to lose castling rights or drop the a8 rook/e5 pawn.",
          "b": "No pawn breaks needed—your piece activity in this queenless middlegame is crushing.",
          "r": "Follow with Nxe5 (or Nc7+ if Black misses it), Bf4, O-O, and Rfd1/Rac1.",
          "w": "Black must play ...Rb8 to stop Nc7+—then grab Nxe5 and dominate the open files.",
          "a": [
            "b:b5-c7",
            "b:f3-e5",
            "r:c7",
            "r:e5"
          ]
        },
        "t": "trap"
      },
      {
        "id": "mo_nge7",
        "n": "5...e6 6...a6 7...Nge7 8.Bg5",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 e6 6.Bc4 a6 7.O-O Nge7 8.Bg5",
        "i": "Pin the e7 knight with Bg5 to stop ...Ng6 and cramp Black. Stockfish: equal.",
        "k": "",
        "leg": "mo2",
        "p": {
          "st": "Gambit Attack",
          "g": "Black's kingside is tangled by the Bg5 pin while your rooks are about to flood d1 and c1.",
          "b": "Look for e5 or Nd5 tactics once Qe2 and Rfd1 are in place.",
          "r": "Play Qe2, Rfd1, and Rac1; if Black plays ...h6, drop Be3 or Bf4 keeping pressure on d6.",
          "w": "Black wants ...Qc7, ...Ng6, and ...Be7 to castle—keep creating threats along the d-file.",
          "a": [
            "b:d1-e2",
            "b:f1-d1",
            "r:d6",
            "r:e7"
          ]
        },
        "t": "core"
      },
      {
        "id": "mo_dec_nf6",
        "n": "Declined 3...Nf6 (→ Alapin)",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 Nf6 4.e5 Nd5 5.cxd4 d6 6.Nf3 Nc6 7.Bc4 Nb6 8.Bb5",
        "i": "Transposes straight into your Alapin main line.",
        "k": "",
        "leg": "mo3",
        "p": {
          "st": "Space Edge",
          "g": "Big d4+e5 center with a strong pin on c6 and fast development.",
          "b": "Look for d4–d5 breaks or e5xd6 to open the e-file.",
          "r": "Castle O-O, play Nc3, Re1, and Bf4/Bg5.",
          "w": "Black wants ...dxe5 and ...Bd7 to untangle—keep pressure on c6.",
          "a": [
            "g:d4-d5",
            "b:e1-g1",
            "r:c6"
          ]
        },
        "t": "core"
      },
      {
        "id": "mo_dec_d3",
        "n": "Declined 3...d3",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 d3 4.Bxd3 Nc6 5.Nf3 d6 6.O-O",
        "i": "Black hands back the pawn; enjoy free development and extra space.",
        "k": "",
        "leg": "mo4",
        "p": {
          "st": "Space Edge",
          "g": "Maróczy-style space advantage with zero material invested.",
          "b": "Push c4 (after Nbd2 or Qe2) to build a crushing c4+e4 clamp over d5.",
          "r": "Develop c4, Nc3, Be3, and put Rc1 + Qe2 on the central files.",
          "w": "Black wants ...Nf6, ...g6, and ...Bg7—with c4+e4 you keep their g7 bishop locked out.",
          "a": [
            "g:c3-c4",
            "b:b1-c3",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "mo_dec_d5",
        "n": "Declined 3...d5",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 d5 4.exd5 Qxd5 5.cxd4 Nc6 6.Nf3 Bg4 7.Be2 e6 8.Nc3",
        "i": "Same active IQP structure as Alapin 2...d5.",
        "k": "",
        "leg": "mo5",
        "p": {
          "st": "IQP",
          "g": "Active IQP on d4 where you kick Black's queen with tempo and castle first.",
          "b": "Push d4–d5 once castled if Black leaves their king in the center.",
          "r": "Play O-O, Be3, h3, and Qb3/Rc1 to keep Black on the defensive.",
          "w": "Black wants ...Nf6, ...Be7, and ...O-O to blockade d5—use your tempo lead immediately.",
          "a": [
            "b:e1-g1",
            "g:d4-d5",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "mo_4d6",
        "n": "4...d6 (→ main)",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 d6 5.Nf3 Nc6 6.Bc4 e6 7.O-O Nf6 8.Qe2 Be7 9.Rd1 e5 10.Be3 O-O 11.Rac1",
        "i": "Transposes directly into your main Smith-Morra Rd1 + Rac1 setup.",
        "k": "",
        "p": {
          "st": "Gambit Attack",
          "g": "Full control of the open c- and d-files plus a permanent outpost on d5.",
          "b": "Play h3 and b4–b5 to kick Nc6 off d5.",
          "r": "Route Nd5 and target d6 down the d-file.",
          "w": "Black wants ...Bg4 or ...Be6 to trade pieces—avoid trades!",
          "a": [
            "g:h2-h3",
            "b:c3-d5",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "mo_4e6",
        "n": "4...e6 (→ Nge7 line)",
        "m": "1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 e6 5.Nf3 Nc6 6.Bc4 a6 7.O-O Nge7 8.Bg5",
        "i": "Transposes directly into your 8.Bg5 pin line against Black's ...Nge7 setup.",
        "k": "",
        "p": {
          "st": "Gambit Attack",
          "g": "Black's kingside is tangled by the Bg5 pin while your rooks flood d1 and c1.",
          "b": "Look for e5 or Nd5 tactics once Qe2 and Rfd1 land.",
          "r": "Play Qe2, Rfd1, and Rac1.",
          "w": "Black wants ...Qc7, ...Ng6, and ...Be7—keep creating threats on the d-file.",
          "a": [
            "b:d1-e2",
            "b:f1-d1",
            "r:d6"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "ak",
    "name": "Alekhine",
    "side": "w",
    "lines": [
      {
        "id": "ak_mod_bg4",
        "n": "Alekhine Modern 4...Bg4",
        "m": "1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 Bg4 5.Be2 e6 6.O-O Be7 7.h3 Bh5 8.c4 Nb6 9.Nc3 O-O 10.Be3 d5 11.c5",
        "i": "Lock the queenside with c5 for huge space and a trapped b6 knight. Stockfish: ~+0.9.",
        "k": "",
        "leg": "ak0",
        "p": {
          "st": "Space Edge",
          "g": "You own massive queenside space and Black's b6 knight is forced to c8 or d7.",
          "b": "Push b4–b5 (and a4) to crush Black's cramped queenside, or f4–f5 if Black gets passive.",
          "r": "Play b4, Qb3/Qd2, and put rooks on c1 and b1 to roll the queenside pawns.",
          "w": "Black wants ...Bxf3 Bxf3 followed by ...f6 to blow up your e5 pawn—meet ...f6 with exf6 cleanly.",
          "a": [
            "g:b2-b4",
            "b:d1-b3",
            "r:b6",
            "r:c6"
          ]
        },
        "t": "core"
      },
      {
        "id": "ak_4g6",
        "n": "Alekhine 4...g6",
        "m": "1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 g6 5.Bc4 Nb6 6.Bb3 Bg7 7.Qe2 Nc6 8.O-O O-O 9.h3",
        "i": "Keep Bc4 active on b3, guard e5 with Qe2, and stop ...Bg4 with h3.",
        "k": "",
        "leg": "ak1",
        "p": {
          "st": "Space Edge",
          "g": "Clean central space advantage with Bb3 aiming at f7 and e5 cramping Black.",
          "b": "Push c3 (to solidify d4) or a4–a5 to kick the b6 knight further offside.",
          "r": "Develop Nbd2, Re1, and Bf4/Bg5; if Black takes ...dxe5, recapture dxe5 with a strong center.",
          "w": "Black wants ...Na5 to hunt your b3 bishop—play c3 + Bc2 if needed to keep your good bishop.",
          "a": [
            "g:a2-a4",
            "b:f1-e1",
            "r:f7",
            "r:b6"
          ]
        },
        "t": "core"
      },
      {
        "id": "ak_nd7_trap",
        "n": "Alekhine 5...Nd7? 6.Nxf7!",
        "m": "1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 dxe5 5.Nxe5 Nd7 6.Nxf7 Kxf7 7.Qh5+ Ke6 8.c4",
        "i": "Classic Alekhine trap: sac on f7, drag the king to e6, and kick d5 with c4. Stockfish: +1.4.",
        "k": "p",
        "leg": "ak2",
        "p": {
          "st": "King Hunt",
          "g": "Black's king is stranded on e6 and c4 blows open the center.",
          "b": "Follow up with d5+ (or cxd5+) to tear away Black's remaining central pawns.",
          "r": "Develop Nc3, Bf4/Bg5, and O-O-O to hunt the e6 king down the central files.",
          "w": "Watch for ...N7f6 hitting your queen—keep checking with Qe5+ or Qxd5+.",
          "a": [
            "g:d4-d5",
            "b:b1-c3",
            "r:e6",
            "r:d5"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ak_4dxe5",
        "n": "Alekhine 4...dxe5 5...g6",
        "m": "1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 dxe5 5.Nxe5 g6 6.Bc4 c6 7.O-O Bg7 8.Re1 O-O 9.h3",
        "i": "Monster knight on e5, active Bc4, and h3 stopping ...Bg4. Stockfish: ~+0.7.",
        "k": "",
        "leg": "ak3",
        "p": {
          "st": "Space Edge",
          "g": "Rock-solid central control with your e5 knight dominating the board.",
          "b": "Push c3 (or c4 to kick d5) once your queenside pieces are developed.",
          "r": "Develop Nd2–f3, Bg5/Bf4, and Qd2 + Bh6 to challenge Black's g7 bishop.",
          "w": "Black wants ...Nd7 to trade off your e5 knight and ...c5—keep Nd2–f3 ready to recapture on e5.",
          "a": [
            "b:b1-d2",
            "b:c1-g5",
            "r:e5",
            "r:g7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ak_brooklyn",
        "n": "Brooklyn 2...Ng8?!",
        "m": "1.e4 Nf6 2.e5 Ng8 3.d4 d6 4.Nf3 dxe5 5.Nxe5 Nd7 6.Nf3",
        "i": "Against the meme 2...Ng8?!, keep the knight on the board and enjoy two free tempi.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have a massive lead in development and central control.",
          "b": "Push c4 later to grab even more space.",
          "r": "Develop Bc4/Bd3, Nc3, O-O, and Bf4/Re1.",
          "w": "Black wants ...Ngf6 and ...e6 to catch up—keep playing energetic moves.",
          "a": [
            "b:f1-c4",
            "b:b1-c3",
            "r:d5"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ak_3c5",
        "n": "3...c5?! (c4 space)",
        "m": "1.e4 Nf6 2.e5 Nd5 3.d4 c5 4.dxc5 e6 5.c4 Nb4 6.a3 N4c6 7.Nf3",
        "i": "Grab the c5 pawn and kick the knight back with c4 and a3.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You are a pawn up or have massive queenside space while Black’s knights are tangled.",
          "b": "Develop Be3/Bf4 and b4 to keep the extra c5 pawn or gain huge tempo.",
          "r": "Play Nc3, Bd3, O-O, and Bf4/Ne4 targeting d6.",
          "w": "Watch for ...Bxc5 and ...Qb6 hitting f2/b2—defend cleanly with Be3 or Qe2.",
          "a": [
            "b:b1-c3",
            "b:c1-f4",
            "r:d6"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ak_5c6",
        "n": "4...dxe5 5...c6",
        "m": "1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 dxe5 5.Nxe5 c6 6.Bc4 Nd7 7.O-O Nxe5 8.dxe5",
        "i": "Solid ...c6 sideline; keep the e5 wedge and target f7.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Your e5 pawn cramps Black and gives you a clear kingside initiative.",
          "b": "Push f4–f5 later or c4 to challenge d5.",
          "r": "Develop Nc3, Qe2, Re1, and Bg5/Bf4.",
          "w": "Black wants ...Bf5 and ...e6—keep pressure on d5 and f7.",
          "a": [
            "b:b1-c3",
            "b:f1-e1",
            "r:f7"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ak_4nc6",
        "n": "Alekhine 4...Nc6 (6.e6!? gambit)",
        "m": "1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 Nc6 5.c4 Nb6 6.e6 fxe6 7.Nc3",
        "i": "6.e6! sacrifices a pawn to shatter Black's structure; e6 is chronically weak and Nb6 is offside.",
        "k": "g",
        "p": {
          "st": "Gambit Attack",
          "g": "Pawn down for huge space, rapid development, and a crippled Black pawn structure.",
          "b": "Push d5 (opening the e-file!) or h4–h5 to attack Black's kingside.",
          "r": "Develop Be3, Bd3/Be2, O-O, and put Re1 on the open e-file targeting e6.",
          "w": "Black wants ...e5 to free their bishop and undouble—play d5 or Nc3–e4 to clamp down on e5.",
          "a": [
            "g:d4-d5",
            "b:c1-e3",
            "r:e6"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "ow",
    "name": "Owen (1...b6)",
    "side": "w",
    "lines": [
      {
        "id": "ak_owen",
        "n": "Owen 1...b6",
        "m": "1.e4 b6 2.d4 Bb7 3.Bd3 e6 4.Nf3 c5 5.c3 Nf6 6.Qe2 Be7 7.O-O",
        "i": "Defend e4 smoothly with Bd3 + Qe2, fortify d4 with c3, and castle. Stockfish: ~+0.9.",
        "k": "",
        "leg": "ak4",
        "p": {
          "st": "Space Edge",
          "g": "Full classical d4+e4 center while Black's b7 bishop stares into your solid e4/c3 wall.",
          "b": "Push e5 (once Black castles) to drive Nf6 away and start a kingside attack, or d4–d5 if Black gets passive.",
          "r": "Develop Nbd2, Re1, and route Nf1–g3 (or Bf4 + Rad1) toward Black's kingside.",
          "w": "Black wants ...cxd4 cxd4 and ...Nc6–b4 to hunt your d3 bishop—keep a3 ready to save Bd3!",
          "a": [
            "g:a2-a3",
            "b:b1-d2",
            "g:e4-e5",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ow_3f5_trap",
        "n": "Blunder 3...f5? Qh5+!",
        "m": "1.e4 b6 2.d4 Bb7 3.Bd3 f5 4.exf5 Bxg2 5.Qh5+ g6 6.fxg6 Bg7 7.gxh7+ Kf8 8.Nf3",
        "i": "Classic Owen trap! 3...f5? loses to 4.exf5 Bxg2 5.Qh5+ and gxh7+.",
        "k": "p",
        "p": {
          "st": "King Hunt",
          "g": "Black’s king is stranded on f8 and your h7 pawn is about to promote.",
          "b": "Trade or deflect the g7/f6 defenders; h8=Q is a constant threat.",
          "r": "Play Rg1 (winning the g2 bishop/pinning) and Ng5/Qg6.",
          "w": "Check 8...Nf6 pinning/kicking Qh5—sidestep with Qg6.",
          "a": [
            "b:h1-g1",
            "b:f3-g5",
            "r:f8"
          ]
        },
        "t": "trap"
      },
      {
        "id": "ow_3nc6",
        "n": "3...Nc6?! (blocked Bb7)",
        "m": "1.e4 b6 2.d4 Bb7 3.Bd3 Nc6 4.c3 e5 5.Nf3 d6 6.O-O Nf6 7.Re1",
        "i": "Off-engine ...Nc6 blocks Black’s own b7 bishop; build a rock-solid center.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You have full central control while Black’s b7 bishop stares into its own knight.",
          "b": "Play Nbd2–f1–g3 and d5 (when ready) to seal the bishop out.",
          "r": "Develop Nbd2, a4, and Nf1–g3.",
          "w": "Black wants ...exd4 cxd4 Nb4—defend d3/d4 with c3 and Bc2 if needed.",
          "a": [
            "b:b1-d2",
            "g:d4-d5",
            "r:b7"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ow_3g6",
        "n": "3...g6 (Double Fianchetto)",
        "m": "1.e4 b6 2.d4 Bb7 3.Bd3 g6 4.Nf3 Bg7 5.O-O d6 6.c3 Nd7 7.Re1",
        "i": "Against double fianchetto, keep a solid pawn center with c3+d4+e4 and maneuver.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Your central pawns blunt both of Black’s fianchettoed bishops.",
          "b": "Prepare Nbd2 + a4–a5 on the queenside or e5 when Black’s center is loose.",
          "r": "Develop Nbd2–f1–g3 and h3 + Be3.",
          "w": "Black wants ...e5 or ...c5 to open the long diagonals—keep d4 and e4 overprotected.",
          "a": [
            "b:b1-d2",
            "g:a2-a4",
            "r:e4"
          ]
        },
        "t": "extra"
      },
      {
        "id": "ow_st_george_1a6",
        "n": "St. George 1...a6",
        "m": "1.e4 a6 2.d4 b5 3.Nf3 Bb7 4.Bd3 e6 5.O-O c5 6.c3 Nf6 7.Qe2",
        "i": "Against 1...a6 2...b5, take the full center, reinforce d4 with c3, and guard e4 with Bd3 + Qe2.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You own the full classical center while Black spent early tempi pushing wing pawns.",
          "b": "Push a4 (undermining ...b5!) or e5 once rooks are connected.",
          "r": "Develop Nbd2, Re1, and a4 to challenge Black's overextended queenside.",
          "w": "Black wants ...cxd4 cxd4 and ...Nc6–b4 to hunt your d3 bishop—keep a3 ready if needed.",
          "a": [
            "g:a2-a4",
            "b:b1-d2",
            "r:b5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ow_duras_1f5",
        "n": "Duras Gambit 1...f5?!",
        "m": "1.e4 f5 2.exf5 Nf6 3.d4 d5 4.Bd3 Nc6 5.c3 e5 6.dxe5 Nxe5 7.Bc2",
        "i": "Accept 1...f5?! cleanly; Black weakened their kingside diagonal for zero compensation.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You are a clean pawn up with healthy development while Black's kingside dark squares are exposed.",
          "b": "Keep the center solid; play Nf3, O-O, and Re1 to pressure Black's open e-file.",
          "r": "Develop Nf3, O-O, Bg5/Bf4, and trade off Black's active e5 knight.",
          "w": "Black wants ...Bc5 + ...O-O + ...Qe8 to attack on the f-file—castle quickly and trade pieces.",
          "a": [
            "b:g1-f3",
            "b:e1-g1",
            "r:e5"
          ]
        },
        "t": "core"
      },
      {
        "id": "ow_borg_1g5",
        "n": "Borg Defense 1...g5?!",
        "m": "1.e4 g5 2.d4 Bg7 3.Bxg5 c5 4.c3 cxd4 5.cxd4 Qb6 6.Nf3 Qxb2 7.Nbd2",
        "i": "Grab the free g5 pawn and let Black waste time taking b2; 7.Nbd2 gives a crushing lead in development.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "You are up a pawn, Black's kingside is shattered, and their queen is stranded on b2.",
          "b": "Push e5 or d5 once castled to rip open lines against Black's uncastled king.",
          "r": "Play Rb1 (kicking the queen!), Bc4, and O-O to swarm Black's exposed king.",
          "w": "Watch your a1 rook on the long diagonal—7.Nbd2 already protects a1, and Rb1 next seizes the file.",
          "a": [
            "b:a1-b1",
            "b:f1-c4",
            "r:b2",
            "r:e8"
          ]
        },
        "t": "core"
      },
      {
        "id": "ow_carr_1h6",
        "n": "Carr Defense 1...h6?! (150 Attack)",
        "m": "1.e4 h6 2.d4 g5 3.Nc3 Bg7 4.Be3 d6 5.Qd2 c6 6.O-O-O b5 7.h4",
        "i": "Treat 1...h6?! 2...g5 like a slower Modern: castle long and rip open the g5 hook immediately with 7.h4!",
        "k": "",
        "p": {
          "st": "Opposite Castling",
          "g": "Black voluntarily weakened g5 and h6 before developing a single piece.",
          "b": "Push hxg5 hxg5 and f3/g4 to blast open the h-file straight to Black's king.",
          "r": "Develop f3, Nge2–g3, and double rooks on the h-file.",
          "w": "Black wants ...b4 to kick Nc3—drop Nce2 and keep hammering the kingside.",
          "a": [
            "g:h4-g5",
            "b:g1-e2",
            "r:g5",
            "r:h6"
          ]
        },
        "t": "core"
      },
      {
        "id": "ow_2e6",
        "n": "Owen 2...e6 (Bb7 later)",
        "m": "1.e4 b6 2.d4 e6 3.Bd3 Bb7 4.Nf3 c5 5.c3 Nf6 6.Qe2 Be7 7.O-O",
        "i": "Transposes straight into your main Owen 1...b6 setup.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Full classical d4+e4 center blunting Black's b7 bishop.",
          "b": "Push e5 once Black castles to launch a kingside attack.",
          "r": "Develop Nbd2, Re1, and Nf1–g3.",
          "w": "Keep a3 ready against ...Nc6–b4.",
          "a": [
            "g:a2-a3",
            "g:e4-e5",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ow_3nf6",
        "n": "Owen 3...Nf6 4.Qe2",
        "m": "1.e4 b6 2.d4 Bb7 3.Bd3 Nf6 4.Qe2 e6 5.Nf3 c5 6.c3 Be7 7.O-O",
        "i": "4.Qe2 defends e4 immediately and transposes back into your main Owen setup.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Rock-solid d4+e4 center with Qe2 + Bd3 overprotecting e4.",
          "b": "Push e5 after ...O-O to kick Nf6 away.",
          "r": "Develop Nbd2, Re1, and Nf1–g3.",
          "w": "Watch ...Nc6–b4—play a3 when needed.",
          "a": [
            "g:a2-a3",
            "g:e4-e5",
            "r:h7"
          ]
        },
        "t": "core"
      },
      {
        "id": "ow_sg_2e6",
        "n": "St. George 2...e6",
        "m": "1.e4 a6 2.d4 e6 3.Nf3 b5 4.Bd3 Bb7 5.O-O c5 6.c3 Nf6 7.Qe2",
        "i": "Transposes directly into your St. George 1...a6 main line.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Full classical center while Black spent early tempi on ...a6 and ...b5.",
          "b": "Push a4 to undermine ...b5 or e5 once rooks are connected.",
          "r": "Develop Nbd2, Re1, and a4.",
          "w": "Keep a3 handy against ...Nc6–b4.",
          "a": [
            "g:a2-a4",
            "b:b1-d2",
            "r:b5"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "cw",
    "name": "vs Caro (sound)",
    "side": "w",
    "lines": [
      {
        "id": "cw_short_c4",
        "n": "Advance Short 5...c5 8.c4",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 c5 6.Be3 cxd4 7.Nxd4 Ne7 8.c4",
        "i": "Serious sound answer to the Caro: recapture Nxd4 and immediately challenge d5 with c4. Stockfish: ~+0.5.",
        "k": "",
        "leg": "cw0",
        "p": {
          "st": "Open Center",
          "g": "Dynamic central tension where you have a lead in development and Black's king is still uncastled.",
          "b": "Follow up with cxd5 (or Nc3 + Qa4+) to crack open the center while Black's king is on e8.",
          "r": "Develop Nc3, O-O, and Rc1/Qa4 to pile onto d5 and c6.",
          "w": "Black wants ...Nbc6 and ...dxc4 to trade queens—stay sharp and develop with tempo.",
          "a": [
            "b:b1-c3",
            "b:e1-g1",
            "r:d5",
            "r:e8"
          ]
        },
        "t": "core"
      },
      {
        "id": "cw_short_nd7",
        "n": "Advance Short 5...Nd7",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 Nd7 6.O-O h6 7.Nbd2 Ne7 8.Nb3",
        "i": "Plant Nb3 to clamp down on ...c5 for good. Stockfish: ~+0.6.",
        "k": "",
        "leg": "cw1",
        "p": {
          "st": "French Chain",
          "g": "Strategic stranglehold: by stopping ...c5, you lock Black into a passive, cramped position.",
          "b": "Play c3 (or a4–a5) to lock down the queenside, then expand on the kingside with f4 or Nh4.",
          "r": "Route Nf3–e1–d3 (cementing control of c5!), develop Be3/Bd2, and bring Rc1.",
          "w": "Black wants ...g5 or ...Bh7 + ...Nf5 to create counterplay—keep c5 locked and play patiently.",
          "a": [
            "b:f3-e1",
            "b:e1-d3",
            "r:c5"
          ]
        },
        "t": "core"
      },
      {
        "id": "cw_3c5",
        "n": "Advance 3...c5",
        "m": "1.e4 c6 2.d4 d5 3.e5 c5 4.dxc5 Nc6 5.Bb5 e6 6.Be3",
        "i": "Take c5, pin c6 with Bb5, and defend c5 solidly with Be3. Stockfish: ~+0.3.",
        "k": "",
        "leg": "cw2",
        "p": {
          "st": "Space Edge",
          "g": "You hold an extra c5 pawn (or force Black to spend time winning it back) with a big space edge.",
          "b": "Push c3 + b4 (to cling to c5) or f4 if Black plays ...Nge7–f5.",
          "r": "Develop Nf3, O-O, Bd4 (or c3 + Nbd2), and keep the e5 wedge cramping Black.",
          "w": "Black wants ...Nge7–f5 (attacking Be3) and ...Qa5+ (hitting Bb5)—develop Nf3 + c3 and castle safely.",
          "a": [
            "b:g1-f3",
            "g:c2-c3",
            "r:c5",
            "r:c6"
          ]
        },
        "t": "core"
      },
      {
        "id": "cw_short_ne7",
        "n": "Advance Short 5...Ne7",
        "m": "1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 Ne7 6.O-O Nd7 7.Nbd2 h6 8.Nb3",
        "i": "Transposes straight into your 8.Nb3 clamp against the Short system.",
        "k": "",
        "p": {
          "st": "French Chain",
          "g": "Strategic stranglehold stopping ...c5 for good.",
          "b": "Play c3 or a4–a5 on the queenside, then f4 or Nh4 on the kingside.",
          "r": "Route Nf3–e1–d3 to cement c5, develop Be3, and bring Rc1.",
          "w": "Black wants ...g5 or ...Bh7 + ...Nf5—keep c5 locked.",
          "a": [
            "b:f3-e1",
            "b:e1-d3",
            "r:c5"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "eng",
    "name": "vs English (1.c4)",
    "side": "b",
    "lines": [
      {
        "id": "flk_eng_qgd",
        "n": "English 1.c4 → QGD",
        "m": "1.c4 e6 2.Nc3 d5 3.d4 Nf6 4.Nf3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6",
        "i": "Meet 1.c4 with 1...e6 + 2...d5 to steer straight back into your Tartakower QGD!",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "You successfully steered the English into your exact Tartakower QGD comfort zone.",
          "b": "Push ...c5 after ...Bb7 and ...Nbd7 to open the long diagonal.",
          "r": "Play ...Bb7, ...Nbd7, and ...Rc8/...Re8 just like your QGD main line.",
          "w": "White wants cxd5 exd5 + Rc1—keep ...c5 timed cleanly.",
          "a": [
            "b:c8-b7",
            "g:c7-c5",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "flk_eng_g3",
        "n": "English Fianchetto 2.g3",
        "m": "1.c4 e6 2.g3 d5 3.Bg2 Nf6 4.Nf3 Be7 5.O-O O-O 6.b3 c5 7.Bb2 Nc6",
        "i": "Claim the center with ...d5 + ...c5 against White's double fianchetto.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Full classical central control (...d5 + ...c5) while White plays from the flanks.",
          "b": "Push ...d4 (to shut down White's b2 bishop!) when White plays e3 or d3.",
          "r": "Develop ...b6 + ...Bb7, ...Qc7/...Qd7, and put rooks on d8 and c8.",
          "w": "White wants cxd5 exd5 + d4 to create an IQP or hanging pawns—keep d4/e5 well-controlled.",
          "a": [
            "g:d5-d4",
            "b:c8-b7",
            "r:b2",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "flk_blunder_e4",
        "n": "English 2.e4?! d5! (IQP)",
        "m": "1.c4 e6 2.e4 d5 3.exd5 exd5 4.cxd5 Nf6 5.Nc3 Nxd5 6.Nf3 Be7",
        "i": "When English players transpose carelessly with 2.e4?, hit back with 2...d5! for an easy IQP game.",
        "k": "",
        "p": {
          "st": "IQP",
          "g": "White is stuck with an isolated d-pawn (or weak center) while your knight dominates d5.",
          "b": "No risky breaks needed—castle ...O-O, play ...Nc6 and ...Bf6/...Be6 to pile onto d4.",
          "r": "Develop ...O-O, ...Nc6, ...Be6/...Bf5, and put rooks on e8 and d8.",
          "w": "White wants Bc4 + O-O + Qb3—keep your d5 knight supported and welcome piece trades.",
          "a": [
            "b:e8-g8",
            "b:b8-c6",
            "r:d5"
          ]
        },
        "t": "core"
      },
      {
        "id": "eng_2nc3_d5",
        "n": "English 2.Nc3 d5 (Carlsbad)",
        "m": "1.c4 e6 2.Nc3 d5 3.cxd5 exd5 4.d4 Nf6 5.Bg5 Be7 6.e3 c6 7.Bd3 Nbd7",
        "i": "Transposes to your exact QGD Exchange Carlsbad; 5...Be7 + 6...c6 avoids 7.Qf3! tricks against ...Bf5.",
        "k": "",
        "p": {
          "st": "Carlsbad",
          "g": "Rock-solid Carlsbad structure matching your QGD Exchange repertoire.",
          "b": "Play ...O-O, ...Re8, ...Nf8, then ...Ne4 or ...g6 + ...Ng7–f5.",
          "r": "Regroup ...Re8 + ...Nf8 to guard h7 and free your c8 bishop cleanly.",
          "w": "Never rush ...Bf5 while White's queen can jump to f3 hitting f5 and f6!",
          "a": [
            "b:f6-e4",
            "b:d7-f8",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "eng_2e3",
        "n": "English 2.e3 (Nimzo style)",
        "m": "1.c4 e6 2.e3 d5 3.Nf3 Nf6 4.b3 Be7 5.Bb2 O-O 6.Be2 c5",
        "i": "Meet White’s quiet 2.e3 + b3 with ...d5, ...O-O, and ...c5 for full central equality.",
        "k": "",
        "p": {
          "st": "Symmetrical",
          "g": "You have an easy, harmonious QGD/Hedgehog-free setup with full central control.",
          "b": "Play ...Nc6 and ...b6 + ...Bb7 to contest the long diagonal.",
          "r": "Put rooks on c8 and d8; meet cxd5 with ...Nxd5 or ...exd5.",
          "w": "Watch for Ne5 + f4—keep ...Nc6 and ...Nbd7 flexible.",
          "a": [
            "b:b8-c6",
            "g:b7-b6",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "eng_4nc3_dxc4",
        "n": "English 4.Nc3 dxc4!",
        "m": "1.c4 e6 2.g3 d5 3.Bg2 Nf6 4.Nc3 dxc4 5.Qa4+ Bd7 6.Qxc4 Bc6",
        "i": "Off-engine 4.Nc3 (skipping Nf3) lets you grab c4 and neutralize Bg2 with ...Bc6!",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "You traded off White’s prized g2 bishop and have easy development.",
          "b": "Play ...Be7, ...O-O, and ...Nbd7–b6 to gain tempo on White’s queen.",
          "r": "Put ...Bd5 or ...Bxg2 and ...c5 on the board.",
          "w": "Watch for Bxb7? tactics—...Bc6 protects b7 cleanly!",
          "a": [
            "b:f8-e7",
            "g:c7-c5",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "eng_2nf3_d5",
        "n": "English 2.Nf3 d5 (→ QGD/Catalan)",
        "m": "1.c4 e6 2.Nf3 d5 3.g3 Nf6 4.Bg2 Be7 5.O-O O-O 6.b3 c5 7.Bb2 Nc6",
        "i": "Against 2.Nf3 (the most common move), answer 2...d5 and meet 3.g3 with your exact ...Be7 + ...O-O + ...c5 setup.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Full classical center (...d5 + ...c5) while White plays on the flanks.",
          "b": "Push ...d4 (blunting Bb2) when White plays e3 or d3, or meet cxd5 with ...exd5/...Nxd5.",
          "r": "Develop ...b6 + ...Bb7, ...Qc7, and put rooks on d8 and c8.",
          "w": "If White plays 3.d4 instead of 3.g3, it transposes straight into your QGD tab.",
          "a": [
            "g:d5-d4",
            "b:c8-b7",
            "r:b2",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "eng_2d4_d5",
        "n": "English 2.d4 d5 (→ QGD Tartakower)",
        "m": "1.c4 e6 2.d4 d5 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bh4 b6",
        "i": "Transposes straight into your Tartakower QGD setup.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Bishop pair and solid center with ...b6 + ...Bb7.",
          "b": "Push ...c5 after ...Bb7 and ...Nbd7 to open the long diagonal.",
          "r": "Develop ...Bb7, ...Nbd7, and ...Rc8/...Re8.",
          "w": "White wants cxd5 exd5 + Rc1—prepare ...c5 cleanly.",
          "a": [
            "b:c8-b7",
            "g:c7-c5",
            "r:d4"
          ]
        },
        "t": "core"
      }
    ]
  },
  {
    "id": "ret",
    "name": "vs Réti (1.Nf3)",
    "side": "b",
    "lines": [
      {
        "id": "flk_reti_g3",
        "n": "Réti 1.Nf3 d5 2.g3",
        "m": "1.Nf3 d5 2.g3 Nf6 3.Bg2 e6 4.O-O Be7 5.d3 O-O 6.Nbd2 c5 7.e4 Nc6",
        "i": "Solid ...d5 + ...e6 + ...c5 center against the King's Indian Attack / Réti.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Clean central space advantage and easy development against White's hypermodern setup.",
          "b": "Meet Re1 with ...b6 + ...Bb7 or ...Qc7 + ...Rfd8; push ...d4 if White leaves the center closed.",
          "r": "Develop ...b6, ...Bb7, ...Qc7, and put rooks on d8/c8 to control the center.",
          "w": "White wants e5 + Re1 + Nf1–h2–g4 for a kingside attack—counterattack on the queenside with ...b5–b4!",
          "a": [
            "b:c8-b7",
            "g:b7-b5",
            "r:e4",
            "r:d4"
          ]
        },
        "t": "core"
      },
      {
        "id": "flk_reti_b3",
        "n": "Réti 1.Nf3 d5 2.c4 e6 3.b3",
        "m": "1.Nf3 d5 2.c4 e6 3.b3 Nf6 4.Bb2 Be7 5.e3 O-O 6.Be2 c5 7.O-O Nc6",
        "i": "Simple, solid QGD-style center against the Réti queenside fianchetto.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Harmonious central control; your pawns on c5 and d5 blunt White's b2 bishop.",
          "b": "Push ...d4 (when White takes cxd5 or plays d3) to grab space and close the a1–h8 diagonal.",
          "r": "Develop ...b6, ...Bb7, ...Rc8, and ...Qd7/...Qc7.",
          "w": "White wants cxd5 Nxd5 + d4—meet cxd5 with ...Nxd5 or ...exd5 depending on piece activity.",
          "a": [
            "g:d5-d4",
            "b:c8-b7",
            "r:b2"
          ]
        },
        "t": "core"
      },
      {
        "id": "ret_2b3",
        "n": "Réti 2.b3 (vs Nimzo-Larsen)",
        "m": "1.Nf3 d5 2.b3 Nf6 3.Bb2 Bg4 4.e3 e6 5.Be2 Nbd7 6.O-O Bd6",
        "i": "Develop ...Bg4 before ...e6, then build a rock-solid ...Bd6 + ...c6 setup.",
        "k": "",
        "p": {
          "st": "Symmetrical",
          "g": "Your pieces are super harmonious and ...Bg4 keeps White’s f3 knight pinned.",
          "b": "Play ...O-O, ...Qe7, and ...e5 (or ...c6 + ...Ne4) to grab central space.",
          "r": "Put ...Rfe8 and ...Rad8 in the center.",
          "w": "Watch for Ne5 trading pieces—meet Ne5 with ...Bxe2 Qxe2 Bxe5.",
          "a": [
            "g:e6-e5",
            "b:e8-g8",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ret_2g3_c4",
        "n": "Réti 2.g3 5.c4 (Catalan-style)",
        "m": "1.Nf3 d5 2.g3 Nf6 3.Bg2 e6 4.O-O Be7 5.c4 O-O 6.b3 c5 7.Bb2 Nc6",
        "i": "Same 3...e6 setup against 2.g3; meet 5.c4 + b3 with ...O-O, ...c5, and ...Nc6 for full central control.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Full classical pawn center (...d5 + ...c5) neutralizing both of White's fianchettoed bishops.",
          "b": "Push ...d4 (shutting down Bb2) if White plays d3/e3, or meet cxd5 with ...Nxd5/...exd5.",
          "r": "Develop ...b6 + ...Bb7, ...Qc7, and put rooks on d8 and c8.",
          "w": "White wants cxd5 exd5 + d4—keep d4/e5 controlled and stay active on the c- and d-files.",
          "a": [
            "g:d5-d4",
            "b:c8-b7",
            "r:b2",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "ret_tennison",
        "n": "Tennison Gambit 2.e4?!",
        "m": "1.Nf3 d5 2.e4 dxe4 3.Ng5 Nf6 4.d3 exd3 5.Bxd3 e6 6.O-O Be7",
        "i": "Refute the Tennison Gambit calmly: give back nothing extra, develop ...e6 + ...Be7.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "You are a clean pawn up with a rock-solid structure and zero weaknesses.",
          "b": "Play ...O-O, ...b6 + ...Bb7, and ...c5 to neutralize White’s d3 bishop.",
          "r": "Develop ...Nbd7, ...O-O, and ...h6 to kick Ng5.",
          "w": "TRAP TO AVOID: never play 5...h6? before ...e6—White wins your queen with 6.Nxf7! Kxf7 7.Bg6+! Kxg6 8.Qxd8!",
          "a": [
            "b:e8-g8",
            "g:c7-c5",
            "r:d3"
          ]
        },
        "t": "core"
      },
      {
        "id": "ret_2c4_g3",
        "n": "Réti 2.c4 e6 3.g3 (Catalan-style)",
        "m": "1.Nf3 d5 2.c4 e6 3.g3 Nf6 4.Bg2 Be7 5.O-O O-O 6.b3 c5 7.Bb2 Nc6",
        "i": "Same harmonious ...e6 + ...Be7 + ...O-O + ...c5 setup against 2.c4 3.g3.",
        "k": "",
        "p": {
          "st": "Open Center",
          "g": "Classical center (...d5 + ...c5) neutralizing both fianchettoed bishops.",
          "b": "Push ...d4 if White plays e3/d3, or recapture ...Nxd5/...exd5 on cxd5.",
          "r": "Develop ...b6 + ...Bb7, ...Qc7, and put rooks on c8 and d8.",
          "w": "Watch for cxd5 exd5 + d4—keep d4 and e5 under control.",
          "a": [
            "g:d5-d4",
            "b:c8-b7",
            "r:b2",
            "r:g2"
          ]
        },
        "t": "core"
      },
      {
        "id": "ret_2c4_cxd5",
        "n": "Réti 2.c4 e6 3.cxd5 exd5 (Carlsbad)",
        "m": "1.Nf3 d5 2.c4 e6 3.cxd5 exd5 4.d4 Nf6 5.Nc3 c6 6.Bg5 Be7 7.e3 Nbd7",
        "i": "Early 3.cxd5 exd5 steers straight into your solid QGD Exchange Carlsbad setup.",
        "k": "",
        "p": {
          "st": "Carlsbad",
          "g": "Rock-solid Carlsbad where ...Be7 + ...Nbd7 avoids early Qf3 tricks.",
          "b": "Play ...O-O, ...Re8, ...Nf8, and prepare ...Ne4 or ...g6 + ...Ng7–f5.",
          "r": "Route ...Nf8–e6/g6 to guard h7 and free c8 for your bishop.",
          "w": "White wants Qc2 + Bd3 + b4–b5 minority attack—meet b4 with ...a6 or counter on e4.",
          "a": [
            "b:f6-e4",
            "b:d7-f8",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ret_2e3",
        "n": "Réti 2.e3 (Nimzo-Larsen / Colle)",
        "m": "1.Nf3 d5 2.e3 Nf6 3.b3 Bg4 4.Bb2 e6 5.Be2 Nbd7 6.O-O Bd6",
        "i": "Against quiet 2.e3, develop ...Bg4 before ...e6 and build a harmonious ...Bd6 setup.",
        "k": "",
        "p": {
          "st": "Symmetrical",
          "g": "Active minor pieces with ...Bg4 pinning Nf3 and ...Bd6 eyeing h2.",
          "b": "Castle ...O-O, play ...c6 + ...Qe7, and prepare the ...e5 central break.",
          "r": "Put ...Rfe8 and ...Rad8 in the center behind ...e5.",
          "w": "Meet Ne5 with ...Bxe2 Qxe2 Bxe5—never fear trading off your pinned bishop.",
          "a": [
            "g:e6-e5",
            "b:e8-g8",
            "r:e4"
          ]
        },
        "t": "core"
      },
      {
        "id": "ret_2d3",
        "n": "Réti 2.d3 (King's Indian Attack)",
        "m": "1.Nf3 d5 2.d3 Nf6 3.g3 e6 4.Bg2 Be7 5.O-O O-O 6.Nbd2 c5 7.e4 Nc6",
        "i": "Transposes straight into your exact ...e6 + ...Be7 + ...c5 anti-KIA setup.",
        "k": "",
        "p": {
          "st": "Space Edge",
          "g": "Clean central space advantage against White's slow KIA setup.",
          "b": "Play ...b6 + ...Bb7 + ...Qc7 and expand on the queenside with ...b5–b4.",
          "r": "Put rooks on d8 and c8; meet e5 with ...Nd7 targeting e5.",
          "w": "White wants e5 + Re1 + Nf1–h2–g4—counterattack on the queenside fast.",
          "a": [
            "b:c8-b7",
            "g:b7-b5",
            "r:e4"
          ]
        },
        "t": "core"
      }
    ]
  }
];
