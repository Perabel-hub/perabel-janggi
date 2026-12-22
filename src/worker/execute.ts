import { createBoardExecutor } from '@perabel-hub/game-core';
import { JanggiEngine } from '../janggi/janggi.engine.js';

export const execute = createBoardExecutor('janggi', new JanggiEngine());
