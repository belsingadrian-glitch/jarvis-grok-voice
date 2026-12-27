# Move classification

This is JARVIS's own rule set. It is not Chess.com's classifier and it does not try to reproduce that product.

Scores are the engine's side-to-move centipawn values from a MultiPV search of the position **before** the move. A mate score is mapped to a large centipawn value so it can be compared, but a missing search is never filled in.

`drop` is the best line's value minus the played line's value.

| Label | Rule |
| --- | --- |
| unrated | The played move was not in the search, and it is not a material offer. |
| offer | A piece is left hanging or traded for less, but this move has no searched eval. Not brilliant. |
| blunder | drop ≥ 300 |
| mistake | drop ≥ 150 |
| inaccuracy | drop ≥ 80 |
| sacrifice | A rook, queen, or minor piece is given up (unequal capture or a cheaper attacker can take the landing square) and drop ≤ 80, but the quiet-alternative test below fails. |
| brilliant | All of the following: the move is a rook, queen, or minor sacrifice; drop ≤ 40 (or both lines are mate for the mover); and at least one searched alternative that is **not** the same kind of sacrifice is worse by ≥ 120. |
| underpromotion | Promotion to knight, bishop, or rook with drop ≤ 40. |
| best | drop ≤ 15 and none of the above. |
| good | Anything else with a search. |

A sacrifice with no second line is never brilliant. Giving up material is not enough.

Mate shapes are read from the resulting position, not from a name list:

- Smothered: checkmate, the only checker is a knight, and every on-board neighbour of the king is occupied by that king's own pieces.
- Back-rank: checkmate on the 1st or 8th rank, a rook or queen is checking, and the squares in front of the king are occupied by its own pieces.
- Otherwise: checkmate.

Celebrations use these labels. They are optional, skippable, and they do not stop the clock or take pointer events except the Skip control.
