const BUNDLE_API = 'https://app.bundle.social/api/v1'
const API_KEY = process.env.BUNDLE_SOCIAL_API_KEY!

async function bundleRequest(method: string, path: string, body?: unknown) {
  const res = await fetch(`${BUNDLE_API}${path}`, {
    method,
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`bundle.social ${method} ${path} failed: ${res.status} ${text}`)
  }

  return res.json()
}

export async function createBundleSocialProfile(name: string): Promise<string> {
  const data = await bundleRequest('POST', '/profiles', { name })
  return data.id ?? data.profileId
}

export async function getBundleConnectionUrl(profileId: string, redirectUri: string): Promise<string> {
  const data = await bundleRequest('GET', `/profiles/${profileId}/connect-url?redirectUri=${encodeURIComponent(redirectUri)}`)
  return data.url ?? data.connectUrl
}

export async function getBundleProfile(profileId: string) {
  return bundleRequest('GET', `/profiles/${profileId}`)
}

export async function deleteBundleProfile(profileId: string) {
  return bundleRequest('DELETE', `/profiles/${profileId}`)
}

export interface PublishPostOptions {
  profileId: string
  platforms: string[]
  content: string
  mediaUrls: string[]
  scheduledAt?: string
}

export async function publishBundlePost(options: PublishPostOptions): Promise<string> {
  const data = await bundleRequest('POST', '/posts', {
    profileId: options.profileId,
    platforms: options.platforms,
    content: options.content,
    mediaUrls: options.mediaUrls,
    ...(options.scheduledAt ? { scheduledAt: options.scheduledAt } : {}),
  })
  return data.id ?? data.postId
}

export async function getBundlePostAnalytics(bundlePostId: string) {
  return bundleRequest('GET', `/analytics/post?postId=${bundlePostId}`)
}

export async function getBundleAccountAnalytics(socialAccountId: string) {
  return bundleRequest('GET', `/analytics/social-account?socialAccountId=${socialAccountId}`)
}
