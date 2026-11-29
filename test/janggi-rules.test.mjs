import assert from 'node:assert/strict';
import test from 'node:test';
import { janggiMoves } from '../dist/games/janggi/janggi.js';

test('blocks horse legs, elephant paths and cannon capture of another cannon', () => {
  const board = Array(90).fill('');
  board[76] = 'K'; board[13] = 'k'; board[40] = 'N'; board[31] = 'P';
  const can = to => janggiMoves(board, 0).some(move => move.from === 40 && move.to === to);
  assert.equal(can(21), false);
  board[31] = '';
  assert.equal(can(21), true);
  board[40] = 'C'; board[41] = 'P'; board[43] = 'c';
  assert.equal(can(42), true);
  assert.equal(can(43), false);
  board[41] = 'C';
  assert.equal(can(42), false);
  board[40] = 'E'; board[41] = ''; board[23] = 'P';
  assert.equal(can(15), false);
  board[23] = '';
  assert.equal(can(15), true);
});
