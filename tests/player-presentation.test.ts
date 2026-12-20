import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatJerseyNumber,
  getPlayerActivityLabel,
  getPlayerProfilePresentation,
} from '../src/utils/playerPresentation.ts';
import type { Player } from '../src/types/sports.ts';

test('unknown affiliation presentation does not infer free-agent status', () => {
  const player: Player = {
    id: 30,
    first_name: 'Test',
    last_name: 'Player',
    position: 'G',
    jersey_number: null,
    team_id: null,
    team: null,
  };

  assert.deepEqual(getPlayerProfilePresentation(player), {
    description: 'No verified team association is available',
    division: 'N/A',
    eyebrow: 'G · N/A',
    jersey: 'N/A',
    teamAbbreviation: 'Unverified',
  });
  assert.equal(getPlayerActivityLabel(player), 'Current status unverified');
});

test('legacy active flags preserve verified-active compatibility only', () => {
  assert.equal(getPlayerActivityLabel({ is_active: true }), 'Active status verified');
  assert.equal(getPlayerActivityLabel({ is_active: false }), 'Current status unverified');
  assert.equal(
    getPlayerActivityLabel({ activity_status: 'verified_inactive' }),
    'Inactive status verified',
  );
});

test('null jersey numbers render without a hash-prefixed null', () => {
  assert.equal(formatJerseyNumber(null), 'N/A');
  assert.equal(formatJerseyNumber(23), '#23');
});
