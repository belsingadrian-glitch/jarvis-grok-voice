# Third-party chess engines

`stockfish-19-lite-single.js` and `stockfish-19-lite-single.wasm` are Stockfish 19 Lite from the `stockfish` npm package (stockfish.js by Nathan Rugg / Chess.com).

Stockfish is licensed under the GNU General Public License version 3. The full license text is `COPYING.txt` in this folder. JARVIS module glue around the engine is part of the JARVIS tree; the engine itself stays GPL-3.0.

Piece drawings in the modules are original geometry. They are not a Staunton font and not taken from another chess program's art.

`chess.js` is a separate dependency (BSD-2-Clause) and is not vendored here.
