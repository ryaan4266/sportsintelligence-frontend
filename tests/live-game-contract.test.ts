import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLiveGameWebSocketUrl,
  parseLiveGameUpdate,
  parseSimulationUnavailableMessage,
} from '../src/utils/liveGame.ts';

test('builds WebSocket URLs for same-origin and explicit backend bases', () => {
  assert.equal(
    buildLiveGameWebSocketUrl('/ws', 42),
    'ws://localhost/ws/games/42',
  );
  assert.equal(
    buildLiveGameWebSocketUrl('https://athena.example', 42),
    'wss://athena.example/ws/games/42',
  );
  assert.equal(
    buildLiveGameWebSocketUrl('http://localhost:8000', 42),
    'ws://localhost:8000/ws/games/42',
  );
  assert.equal(
    buildLiveGameWebSocketUrl('wss://athena.example/ws', 42),
    'wss://athena.example/ws/games/42',
  );
});

test('parses explicitly labeled simulation updates', () => {
  const update = parseLiveGameUpdate(JSON.stringify({
    game_id: 42,
    quarter: 1,
    time_remaining: '11:30',
    home_score: 2,
    away_score: 0,
    recent_event: 'Simulated basket',
    momentum_value: 5,
    player_stat_changes: [],
    status: 'simulated',
    data_kind: 'simulation',
    is_simulated: true,
  }));

  assert.equal(update?.data_kind, 'simulation');
  assert.equal(update?.is_simulated, true);
});

test('parses a graceful simulation-unavailable envelope only for its game', () => {
  const payload = JSON.stringify({
    type: 'simulation_unavailable',
    data_kind: 'simulation',
    is_simulated: true,
    game_id: 42,
    detail: 'Verified rosters are unavailable.',
  });

  assert.equal(
    parseSimulationUnavailableMessage(payload, 42),
    'Verified rosters are unavailable.',
  );
  assert.equal(parseSimulationUnavailableMessage(payload, 99), null);

  const backendPayloadWithoutGameId = JSON.stringify({
    type: 'simulation_unavailable',
    data_kind: 'simulation',
    is_simulated: true,
    detail: 'Verified rosters are unavailable.',
  });
  assert.equal(
    parseSimulationUnavailableMessage(backendPayloadWithoutGameId, 42),
    'Verified rosters are unavailable.',
  );
});
