import assert from 'node:assert/strict';

function pickTeamFromEnvAndDiscovery(configuredId, user, teams) {
  const teamById = new Map(teams.map((t) => [t.id, t]));
  if (configuredId) {
    const match = teamById.get(configuredId);
    if (match) {
      return { teamId: match.id, slug: match.slug, configuredTeamValid: true };
    }
    return { teamId: null, configuredTeamValid: false };
  }
  if (user.defaultTeamId && teamById.has(user.defaultTeamId)) {
    return { teamId: user.defaultTeamId, configuredTeamValid: null };
  }
  if (teams.length) return { teamId: teams[0].id, configuredTeamValid: null };
  return { teamId: null, configuredTeamValid: null };
}

const teams = [
  { id: 'team_abc', slug: 'jody-team' },
  { id: 'team_xyz', slug: 'other' },
];

assert.equal(
  pickTeamFromEnvAndDiscovery('team_abc', {}, teams).teamId,
  'team_abc'
);
assert.equal(pickTeamFromEnvAndDiscovery('bad', {}, teams).configuredTeamValid, false);
assert.equal(
  pickTeamFromEnvAndDiscovery(undefined, { defaultTeamId: 'team_xyz' }, teams).teamId,
  'team_xyz'
);

console.log('vercel-context-check: ok');