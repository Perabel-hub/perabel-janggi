import { randomUUID } from 'node:crypto';
import type { GameRoom } from '../../rooms/room.types.js';
import type { BoardState } from '../board/board.types.js';
import { initialJanggi, janggiCheck, janggiMoves, facingKings } from './janggi.js';
type Command = {
    id?: unknown;
    moveNumber?: unknown;
    from?: unknown;
    to?: unknown;
    pass?: unknown;
    promotion?: unknown;
    action?: unknown;
};
const key = (b: string[]) => b.map(v => v || '.').join('');
export class JanggiEngine {
    start(room: GameRoom) {
        if (room.gameType !== 'janggi' || room.players.length !== 2)
            throw new Error('2인 보드게임 설정을 확인해 주세요.');
        const type = room.gameType, width = 9, height = 10;
        const g: BoardState = { id: randomUUID(), type, phase: 'playing', players: [...room.players], width, height, board: Array<string>(width * height).fill(''), moves: [], turnId: room.players[0], winnerId: null, result: '', startedAt: Date.now(), finishedAt: null, legalMoves: [], passes: 0, captures: [0, 0] };
        g.board = initialJanggi();
        g.positions = [key(g.board)];
        room.boardGame = g;
        this.refresh(g);
        return room;
    }
    private refresh(g: BoardState) {
        if (g.phase !== 'playing') {
            g.legalMoves = [];
            return;
        }
        const side = g.players.indexOf(g.turnId);
        {
            g.check = janggiCheck(g.board, side);
            g.legalMoves = janggiMoves(g.board, side);
        }
    }
    private finish(g: BoardState, winner: string | null, result: string) {
        g.phase = 'finished';
        g.winnerId = winner;
        g.result = result;
        g.turnId = '';
        g.finishedAt = Date.now();
        g.legalMoves = [];
    }
    move(room: GameRoom, actor: string, data: Command) {
        const g = room.boardGame;
        if (!g || room.gameType !== g.type || room.status !== 'playing' || g.phase === 'finished' || data?.id !== g.id || !room.players.includes(actor) || !g.players.includes(actor))
            throw new Error('현재 대국의 참가자만 둘 수 있어요.');
        if (Object.keys(room.disconnected ?? {}).length)
            throw new Error('상대방의 재접속을 기다리고 있어요.');
        if (data.moveNumber !== g.moves.length)
            throw new Error('최신 대국 상태를 확인해 주세요.');
        if (g.turnId !== actor)
            throw new Error('내 차례에 둘 수 있어요.');
        const move = g.legalMoves.find(m => data.pass === true ? m.pass === true : !m.pass && m.to === data.to && (m.from === undefined || m.from === data.from) && (!m.promotion || m.promotion === (data.promotion ?? 'q')));
        if (!move)
            throw new Error('둘 수 없는 위치예요.');
        const side = g.players.indexOf(actor), other = 1 - side, wasFacing = g.type === 'janggi' && facingKings(g.board);
        if (g.type === 'janggi' && !move.pass) {
            g.board[move.to!] = g.board[move.from!];
            g.board[move.from!] = '';
        }
        g.moves.push(move);
        g.passes = move.pass ? g.passes + 1 : 0;
        g.turnId = g.players[other];
        {
            const position = key(g.board) + other;
            g.positions!.push(position);
            if (wasFacing && facingKings(g.board))
                this.finish(g, null, '빅장 수락 · 무승부');
            else if (g.passes >= 2 || g.positions!.filter(p => p === position).length >= 3)
                this.finish(g, null, '반복 또는 양쪽 한 수 쉼 · 무승부');
        }
        this.refresh(g);
        if (g.phase === 'playing' && g.type === 'janggi' && g.check && !g.legalMoves.length)
            this.finish(g, actor, '외통 · 승리');
        return room;
    }
    resign(room: GameRoom, actor: string, data: {
        id?: unknown;
    }) {
        const g = room.boardGame;
        if (!g || g.id !== data?.id || g.phase === 'finished' || !g.players.includes(actor) || !room.players.includes(actor))
            throw new Error('진행 중인 대국을 확인해 주세요.');
        this.finish(g, g.players.find(p => p !== actor) ?? null, '기권 · 상대 승리');
        return room;
    }
    leave(room: GameRoom, actor: string) {
        const g = room.boardGame;
        if (g && g.phase !== 'finished' && g.players.includes(actor))
            this.finish(g, g.players.find(p => p !== actor) ?? null, '상대방 퇴장 · 부전승');
    }
}
