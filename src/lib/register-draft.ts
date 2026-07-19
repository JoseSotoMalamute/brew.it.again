const baseDraftKey = 'cafelog:create-draft-v2'

export function registerDraftKey(brewSessionId: string | null, parentId: string | null) {
  if (brewSessionId) return `${baseDraftKey}:brew-session:${brewSessionId}`
  if (parentId) return `${baseDraftKey}:parent:${parentId}`
  return baseDraftKey
}
