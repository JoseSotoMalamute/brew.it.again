import { describe, expect, it } from 'vitest'
import {
  buildSocialProfileMigrationPlan,
  capturePreviousFields,
} from '../scripts/social-profile-migration-core'

describe('social profile migration planning', () => {
  it('normalizes identity fields and defaults invitation privacy to friends', () => {
    const plan = buildSocialProfileMigrationPlan({
      users: [{ uid: 'user-1', displayName: 'Ána Cafetera', username: 'Ana_Cafe' }],
      usernames: [],
    })

    expect(plan.summary).toMatchObject({ upserts: 1, skips: 0, conflicts: 0, productionWrites: 0 })
    expect(plan.records[0]).toMatchObject({
      operation: 'upsert',
      username: 'ana_cafe',
      profilePatch: {
        username: 'ana_cafe',
        usernameNormalized: 'ana_cafe',
        displayNameNormalized: 'ana cafetera',
        invitationPrivacy: 'friends',
      },
      usernameReservation: { ownerUid: 'user-1' },
    })
  })

  it('is idempotent when the profile and reservation already match', () => {
    const plan = buildSocialProfileMigrationPlan({
      users: [
        {
          uid: 'user-1',
          displayName: 'Ana',
          username: 'ana_cafe',
          usernameNormalized: 'ana_cafe',
          displayNameNormalized: 'ana',
          searchKeywords: ['an', 'ana', 'ana_', 'ana_c', 'ana_ca', 'ana_caf', 'ana_cafe'],
          invitationPrivacy: 'friends',
        },
      ],
      usernames: [{ id: 'ana_cafe', ownerUid: 'user-1' }],
    })

    expect(plan.summary).toMatchObject({ upserts: 0, skips: 1, conflicts: 0 })
    expect(plan.records[0]).toMatchObject({ operation: 'skip', uid: 'user-1' })
  })

  it('reports ownership collisions for human resolution', () => {
    const plan = buildSocialProfileMigrationPlan({
      users: [{ uid: 'user-1', displayName: 'Ana', username: 'ana_cafe' }],
      usernames: [{ id: 'ana_cafe', ownerUid: 'user-2' }],
    })

    expect(plan.summary.conflicts).toBe(1)
    expect(plan.records[0]).toMatchObject({
      operation: 'conflict',
      code: 'username-owned-by-another-user',
      resolution: expect.stringContaining('manualmente'),
    })
  })

  it('does not silently rewrite invalid usernames or privacy choices', () => {
    const invalidUsername = buildSocialProfileMigrationPlan({
      users: [{ uid: 'user-1', displayName: 'Ana', username: 'ana cafe' }],
    })
    const invalidPrivacy = buildSocialProfileMigrationPlan({
      users: [
        { uid: 'user-2', displayName: 'Beto', username: 'beto_cafe', invitationPrivacy: 'contacts' },
      ],
    })

    expect(invalidUsername.records[0]).toMatchObject({ operation: 'conflict', code: 'invalid-username' })
    expect(invalidPrivacy.records[0]).toMatchObject({ operation: 'conflict', code: 'invalid-privacy' })
  })

  it('records whether rollback fields existed, including explicit null values', () => {
    expect(capturePreviousFields({ invitationPrivacy: null }, ['invitationPrivacy', 'searchKeywords'])).toEqual({
      invitationPrivacy: { existed: true, value: null },
      searchKeywords: { existed: false, value: null },
    })
  })
})
