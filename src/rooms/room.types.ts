import type { RoomBase } from '@perabel-hub/game-core';
import type { GameType } from '../janggi/game.types.js';
import type { BoardState } from '../janggi/board.types.js';

export interface GameRoom extends RoomBase<GameType> {
  boardGame?: BoardState | null;
}
