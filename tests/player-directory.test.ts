import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { createServer, type ViteDevServer } from 'vite';
import {
  getNextPlayerPageOffset,
  getPreviousPlayerPageOffset,
  hasNextPlayerPage,
  hasPreviousPlayerPage,
  initialPlayerDirectoryControls,
  playerDirectoryControlsReducer,
} from '../src/utils/playerDirectory.ts';
import type {
  PlayerDirectoryItem,
  PlayerDirectoryResponse,
} from '../src/types/sports.ts';

interface LoadedModules {
  PlayersView: React.ComponentType<Record<string, unknown>>;
  getPlayers: (options?: Record<string, unknown>) => Promise<PlayerDirectoryResponse>;
  apiClient: {
    defaults: {
      adapter?: (config: Record<string, unknown>) => Promise<Record<string, unknown>>;
    };
  };
}

let viteServer: ViteDevServer;
let loadedModules: LoadedModules;

before(async () => {
  viteServer = await createServer({
    appType: 'custom',
    logLevel: 'silent',
    server: { hmr: false, middlewareMode: true },
  });

  const [{ PlayersView }, { getPlayers }, { apiClient }] = await Promise.all([
    viteServer.ssrLoadModule('/src/pages/Players.tsx'),
    viteServer.ssrLoadModule('/src/api/sports.ts'),
    viteServer.ssrLoadModule('/src/api/client.ts'),
  ]);

  loadedModules = { PlayersView, getPlayers, apiClient } as LoadedModules;
});

after(async () => {
  await viteServer.close();
});

function createPlayer(
  overrides: Partial<PlayerDirectoryItem> = {},
): PlayerDirectoryItem {
  return {
    id: 30,
    first_name: 'Stephen',
    last_name: 'Curry',
    position: 'G',
    jersey_number: 30,
    team_id: 1,
    team: {
      id: 1,
      name: 'Warriors',
      city: 'Golden State',
      abbreviation: 'GSW',
      conference: 'West',
      division: 'Pacific',
    },
    is_active: true,
    ...overrides,
  };
}

function renderPlayersView(data: PlayerDirectoryResponse, search = ''): string {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(loadedModules.PlayersView, {
        data,
        error: null,
        isLoading: false,
        teams: [],
        teamsError: null,
        areTeamsLoading: false,
        search,
        selectedTeamId: undefined,
        onSearchChange: () => {},
        onTeamChange: () => {},
        onPageChange: () => {},
      }),
    ),
  );
}

test('renders paginated response items and the total player count', () => {
  const html = renderPlayersView({
    items: [createPlayer()],
    total: 1_234,
    limit: 50,
    offset: 0,
  });

  assert.match(html, /Stephen Curry/);
  assert.match(html, /1,234 players/);
  assert.match(html, /Showing 1–1/);
  assert.match(html, /href="\/players\/30"/);
});

test('renders pagination boundaries and calculates next/previous behavior', () => {
  const firstPage = renderPlayersView({
    items: [createPlayer()],
    total: 51,
    limit: 50,
    offset: 0,
  });
  const lastPage = renderPlayersView({
    items: [createPlayer()],
    total: 51,
    limit: 50,
    offset: 50,
  });

  assert.match(firstPage, /<button[^>]*disabled=""[^>]*>Previous<\/button>/);
  assert.doesNotMatch(firstPage, /<button[^>]*disabled=""[^>]*>Next<\/button>/);
  assert.doesNotMatch(lastPage, /<button[^>]*disabled=""[^>]*>Previous<\/button>/);
  assert.match(lastPage, /<button[^>]*disabled=""[^>]*>Next<\/button>/);
  assert.equal(hasPreviousPlayerPage(0), false);
  assert.equal(hasPreviousPlayerPage(50), true);
  assert.equal(hasNextPlayerPage(0, 50, 51), true);
  assert.equal(hasNextPlayerPage(50, 50, 51), false);
  assert.equal(getNextPlayerPageOffset(0, 50), 50);
  assert.equal(getPreviousPlayerPageOffset(50, 50), 0);
});

test('search remains visible and resets pagination to the first page', () => {
  const onLaterPage = {
    ...initialPlayerDirectoryControls,
    offset: 100,
  };
  const searched = playerDirectoryControlsReducer(onLaterPage, {
    type: 'searchChanged',
    search: 'Curry',
  });
  const html = renderPlayersView(
    { items: [createPlayer()], total: 1, limit: 50, offset: 0 },
    searched.search,
  );

  assert.deepEqual(searched, { search: 'Curry', teamId: undefined, offset: 0 });
  assert.match(html, /<input[^>]*type="search"[^>]*value="Curry"/);
});

test('team changes reset pagination and page changes cannot use a negative offset', () => {
  const onLaterPage = {
    ...initialPlayerDirectoryControls,
    offset: 100,
  };
  const filtered = playerDirectoryControlsReducer(onLaterPage, {
    type: 'teamChanged',
    teamId: 14,
  });
  const previous = playerDirectoryControlsReducer(filtered, {
    type: 'pageChanged',
    offset: -50,
  });

  assert.deepEqual(filtered, { search: '', teamId: 14, offset: 0 });
  assert.equal(previous.offset, 0);
});

test('empty filtered responses show a helpful no-results state', () => {
  const html = renderPlayersView({ items: [], total: 0, limit: 50, offset: 0 });

  assert.match(html, /0 players/);
  assert.match(html, /No players found/);
  assert.match(html, /No players match the current search and team filters/);
});

test('directory cards safely render null team and null jersey values', () => {
  const html = renderPlayersView({
    items: [
      createPlayer({
        first_name: 'Catalog',
        last_name: 'Player',
        jersey_number: null,
        team_id: null,
        team: null,
        is_active: false,
      }),
    ],
    total: 1,
    limit: 50,
    offset: 0,
  });

  assert.match(html, /N\/A · G/);
  assert.match(html, /Team association unavailable/);
  assert.match(html, /Current status unverified/);
  assert.doesNotMatch(html, />Active</);
});

test('getPlayers sends only defined query parameters and returns the page', async () => {
  const requests: Record<string, unknown>[] = [];
  const responseData: PlayerDirectoryResponse = {
    items: [createPlayer()],
    total: 1,
    limit: 50,
    offset: 0,
  };

  loadedModules.apiClient.defaults.adapter = async (config) => {
    requests.push(config);
    return {
      config,
      data: responseData,
      headers: {},
      status: 200,
      statusText: 'OK',
    };
  };

  const response = await loadedModules.getPlayers({
    limit: 50,
    offset: 0,
    search: '  Curry  ',
    teamId: 1,
  });
  await loadedModules.getPlayers({ search: '   ' });

  assert.deepEqual(response, responseData);
  assert.equal(requests[0]?.url, '/players');
  assert.deepEqual(requests[0]?.params, {
    limit: 50,
    offset: 0,
    search: 'Curry',
    team_id: 1,
  });
  assert.deepEqual(requests[1]?.params, {});
});
