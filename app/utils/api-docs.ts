export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export type AuthLevel =
  | 'public'
  | 'optional'
  | 'user'
  | 'manager'
  | 'owner'
  | 'moderator'
  | 'admin'

export interface LocalizedText {
  en: string
  ko: string
  zh: string
}

export interface ApiParam {
  name: string
  in: 'path' | 'query' | 'body'
  type: string
  required?: boolean
  default?: string
  description: string
}

export interface ApiEndpoint {
  id: string
  method: HttpMethod
  path: string
  auth: AuthLevel
  botScope?: string
  botBlocked?: boolean
  summary: LocalizedText
  details?: string
  params?: ApiParam[]
  responseStatus: number
  responseBody: string
  errors?: string[]
  example?: string
}

export interface ApiSection {
  id: string
  titleKey: string
  descriptionKey: string
  endpoints: ApiEndpoint[]
}

export interface ApiSchema {
  id: string
  name: string
  description: string
  body: string
}

export const API_DEFAULT_ORIGIN = 'https://modlist.org'

export const API_BOT_SCOPES: Array<{ scope: string; description: string }> = [
  {
    scope: 'owner:access',
    description: 'Inherits parent owner access to owned/collaborated mods, accepted organizations, and pending mod listings.'
  },
  {
    scope: 'mods:auto_approve',
    description: 'Inherits verified developer status (if parent owner is verified/admin) so submissions skip moderation.'
  },
  {
    scope: 'mods:create',
    description: 'Required for bots to submit new mods via POST /api/mods.'
  },
  {
    scope: 'mods:edit',
    description: 'Required for bots to edit mods, transfer ownership, and create/update/delete branches.'
  },
  {
    scope: 'versions:manage',
    description: 'Required for bots to publish, edit, or delete mod versions.'
  },
  {
    scope: 'orgs:manage',
    description: 'Required for bots to create, update, or delete organizations.'
  },
  {
    scope: 'admin:moderate',
    description: 'Grants moderator access to /api/admin/pending and mod/edit/version review & featured toggles (never user roles or bot management).'
  }
]

export const API_ENUMS: Array<{ name: string; values: string; notes: string }> = [
  { name: 'Game', values: 'all | adofai | rhythm-doctor | dancing-line', notes: 'Target game identifiers for mods and filters. On a mod, all means every game: it replaces the other values and only human admins can set it.' },
  { name: 'Category', values: 'ui | gameplay | utility | visuals | library', notes: 'At least one required per mod.' },
  { name: 'ModLoader', values: 'melonloader | umm | bepinex', notes: 'Optional loader tag on version files and download queries.' },
  { name: 'ModPlatform', values: 'windows | macos | linux', notes: 'Optional OS tag; /download auto-detects from User-Agent if omitted.' },
  { name: 'Locale', values: 'en-US | ko-KR | zh-CN', notes: 'Supported UI and mod translation locales.' },
  { name: 'sortBy', values: 'downloads_desc | downloads | downloads_asc | name_asc | name_desc | created | updated', notes: 'Default: downloads_desc. Featured mods always sort first.' },
  { name: 'OrgRole', values: 'owner | member', notes: 'Organizations must retain at least one accepted owner.' },
  { name: 'NotifyMode', values: 'ping | silent | none', notes: 'Discord announcement: with role pings, without pings, or none. Default: ping.' },
  { name: 'Resource ID', values: '/^[0-9a-f]{24}$/', notes: '24-character lowercase hex identifier.' },
  { name: 'Logo input', values: '"" | /logos/<hash>.<ext> | https://... | data:<mime>;base64,...', notes: 'PNG, JPEG, GIF, WebP, AVIF, or SVG up to 1 MB; stored in R2.' }
]

export const API_ERROR_EXAMPLE = `{
  "error": true,
  "url": "/api/mods/nonexistent",
  "statusCode": 404,
  "statusMessage": "Mod not found.",
  "message": "Mod not found."
}`

export const API_SCHEMAS: ApiSchema[] = [
  {
    id: 'PublicUser',
    name: 'PublicUser',
    description: 'Public author, collaborator, or submitter reference. Bot fields appear only on bot accounts.',
    body: `{
  "_id": "65f1a2b3c4d5e6f708192a3b",
  "username": "creator",
  "globalName": "Creator Name",
  "avatar": "https://cdn.discordapp.com/avatars/...",
  "isVerifiedDeveloper": true,
  "isBot": true,
  "botOwner": {
    "_id": "65f1a2b3c4d5e6f708192a3c",
    "username": "admin",
    "globalName": "Admin",
    "avatar": "https://cdn.discordapp.com/avatars/..."
  }
}`
  },
  {
    id: 'VersionFile',
    name: 'VersionFile',
    description: 'Individual download entry inside a version (max 30 per version; unique loader/platform/gameVersion tuple).',
    body: `{
  "url": "https://github.com/org/mod/releases/download/v1.0.0/mod.zip",
  "loader": "melonloader",
  "platform": "windows",
  "gameVersion": "r128"
}`
  },
  {
    id: 'PublicVersionDto',
    name: 'PublicVersionDto & EditableVersionDto',
    description: 'Public responses strip direct URLs so downloads route through /api/mods/:slug/download. Managers viewing GET /api/mods/:slug also receive downloadUrl and rawFiles.',
    body: `{
  "_id": "65f1a2b3c4d5e6f708192a40",
  "branchId": "65f1a2b3c4d5e6f708192a3f",
  "version": "1.2.0",
  "files": [
    { "index": 0, "loader": "melonloader", "platform": "windows", "gameVersion": "r128" }
  ],
  "availablePlatforms": ["windows"],
  "availableLoaders": ["melonloader"],
  "availableGameVersions": ["r128"],
  "hasGenericDownload": false,
  "changelog": "Fix frame pacing on r128",
  "gameVersion": "r128",
  "isApproved": true,
  "isBeta": false,
  "rejectionReason": "",
  "submittedBy": { "_id": "...", "username": "creator", "isVerifiedDeveloper": true },
  "createdAt": "2026-12-01T12:00:00.000Z"
}`
  },
  {
    id: 'BranchDto',
    name: 'BranchDto',
    description: 'Release channel belonging to a mod. Branches can optionally sync newer releases from another branch.',
    body: `{
  "_id": "65f1a2b3c4d5e6f708192a3f",
  "name": "main",
  "description": "Stable releases",
  "isDefault": true,
  "isBeta": false,
  "syncedBranchId": null,
  "position": 0
}`
  },
  {
    id: 'ModDto',
    name: 'ModDto',
    description: 'Hydrated mod object returned by mod catalog, detail, and moderation endpoints.',
    body: `{
  "_id": "65f1a2b3c4d5e6f708192a3d",
  "name": "Example Mod",
  "slug": "example-mod",
  "summary": "Short one-line summary",
  "description": "Full Markdown description",
  "translations": {
    "ko-KR": { "summary": "한 줄 요약", "description": "상세 설명" }
  },
  "game": "adofai",
  "games": ["adofai"],
  "categories": ["utility", "ui"],
  "authorId": { "_id": "...", "username": "creator", "isVerifiedDeveloper": true },
  "organization": { "_id": "...", "name": "Org", "slug": "org", "logo": "", "memberIds": ["..."] },
  "transferToUserId": null,
  "collaboratorIds": [],
  "pendingCollaboratorIds": [],
  "pendingEdit": null,
  "isApproved": true,
  "rejectionReason": "",
  "editRejectionReason": "",
  "logo": "/logos/a1b2c3...png",
  "sourceUrl": "https://github.com/org/example-mod",
  "communityUrl": "https://discord.gg/example",
  "downloads": 1240,
  "isFeatured": false,
  "branches": [],
  "defaultBranchId": "65f1a2b3c4d5e6f708192a3f",
  "betaBranchId": null,
  "versions": [],
  "dependencies": ["dependency-slug"],
  "createdAt": "2026-11-01T00:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}`
  }
]

export const API_SECTIONS: ApiSection[] = [
  {
    id: 'auth',
    titleKey: 'docs.section.auth.title',
    descriptionKey: 'docs.section.auth.desc',
    endpoints: [
      {
        id: 'auth-me',
        method: 'GET',
        path: '/api/auth/me',
        auth: 'optional',
        summary: {
          en: 'Return the currently authenticated user or bot identity.',
          ko: '현재 인증된 사용자 또는 봇 계정 정보를 반환합니다.',
          zh: '返回当前已认证用户或机器人账号信息。'
        },
        responseStatus: 200,
        responseBody: `{
  "user": {
    "id": "65f1a2b3c4d5e6f708192a3b",
    "discordId": "123456789012345678",
    "username": "creator",
    "globalName": "Creator",
    "avatar": "https://cdn.discordapp.com/avatars/...",
    "isVerifiedDeveloper": true,
    "isAdmin": false,
    "isBot": false,
    "botOwnerId": null,
    "botPermissions": []
  }
}`,
        details: 'Returns { "user": null } when unauthenticated. Bot requests also include botOwner and effective botPermissions.',
        example: 'curl -H "Authorization: Bearer <token>" {{origin}}/api/auth/me'
      },
      {
        id: 'auth-login',
        method: 'GET',
        path: '/api/auth/login',
        auth: 'public',
        summary: {
          en: 'Start Discord OAuth2 sign-in and redirect to Discord.',
          ko: 'Discord OAuth2 로그인을 시작하고 Discord 인증 페이지로 리다이렉트합니다.',
          zh: '发起 Discord OAuth2 登录并重定向到 Discord。'
        },
        params: [
          { name: 'next', in: 'query', type: 'string', description: 'Optional relative path (/...) to return to after login (stored 10 min).' }
        ],
        responseStatus: 302,
        responseBody: '302 Found -> https://discord.com/api/oauth2/authorize?...',
        details: 'Sets an httpOnly oauth_state cookie (10 min TTL) and requests only the identify scope.',
        errors: ['500 Discord OAuth not configured']
      },
      {
        id: 'auth-callback',
        method: 'GET',
        path: '/api/auth/callback',
        auth: 'public',
        summary: {
          en: 'Complete Discord OAuth2 flow and issue a 7-day session cookie.',
          ko: 'Discord OAuth2 콜백을 처리하고 7일 유효 세션 쿠키를 발급합니다.',
          zh: '完成 Discord OAuth2 回调并签发 7 天会话 Cookie。'
        },
        params: [
          { name: 'code', in: 'query', type: 'string', required: true, description: 'OAuth2 authorization code from Discord.' },
          { name: 'state', in: 'query', type: 'string', required: true, description: 'CSRF state matching the oauth_state cookie.' }
        ],
        responseStatus: 302,
        responseBody: '302 Found -> / (or login_next cookie path)\nSet-Cookie: token=<jwt>; HttpOnly; SameSite=Lax; Max-Age=604800',
        details: 'Upserts the user profile from Discord. Rejects Discord bot accounts.',
        errors: ['400 Invalid state or missing code', '500 Authentication failed']
      },
      {
        id: 'auth-logout',
        method: 'POST',
        path: '/api/auth/logout',
        auth: 'public',
        summary: {
          en: 'Clear the browser session cookie.',
          ko: '브라우저 로그인 세션 쿠키를 삭제합니다.',
          zh: '清除浏览器会话 Cookie。'
        },
        responseStatus: 200,
        responseBody: '{ "success": true }',
        example: 'curl -X POST {{origin}}/api/auth/logout'
      },
      {
        id: 'auth-device-code',
        method: 'POST',
        path: '/api/auth/device/code',
        auth: 'public',
        summary: {
          en: 'Start RFC 8628 device authorization flow for CLI clients.',
          ko: 'CLI용 RFC 8628 디바이스 인증 플로우를 시작합니다.',
          zh: '为 CLI 客户端启动 RFC 8628 设备授权流程。'
        },
        responseStatus: 200,
        responseBody: `{
  "device_code": "9f86d081884c7d659a2feaa0c55ad015...",
  "user_code": "BCDF-GHJK",
  "verification_uri": "https://modlist.org/device",
  "verification_uri_complete": "https://modlist.org/device?code=BCDF-GHJK",
  "expires_in": 900,
  "interval": 5
}`,
        details: 'Stores only the SHA-256 hash of device_code and purges expired rows. Codes expire after 15 minutes.',
        example: 'curl -X POST {{origin}}/api/auth/device/code'
      },
      {
        id: 'auth-device-approve',
        method: 'POST',
        path: '/api/auth/device/approve',
        auth: 'user',
        botBlocked: true,
        summary: {
          en: 'Approve or deny a pending device authorization code.',
          ko: '대기 중인 디바이스 인증 코드를 승인하거나 거절합니다.',
          zh: '批准或拒绝待处理的设备授权码。'
        },
        params: [
          { name: 'userCode', in: 'body', type: 'string', required: true, description: '8-letter user code (hyphen optional).' },
          { name: 'approve', in: 'body', type: 'boolean', default: 'false', description: 'true approves; any other value denies.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        details: 'Human accounts only; bot tokens receive 403.',
        errors: ['400 Invalid, used, or expired code', '401 Unauthorized', '403 Bots cannot authorize devices']
      },
      {
        id: 'auth-device-token',
        method: 'POST',
        path: '/api/auth/device/token',
        auth: 'public',
        summary: {
          en: 'Poll a device code and exchange it for a 90-day Bearer JWT.',
          ko: '디바이스 코드를 폴링해 90일 유효 Bearer JWT로 교환합니다.',
          zh: '轮询设备码并换取 90 天有效 Bearer JWT。'
        },
        params: [
          { name: 'device_code', in: 'body', type: 'string', required: true, description: '64-hex device_code returned by /api/auth/device/code.' }
        ],
        responseStatus: 200,
        responseBody: `{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "Bearer",
  "expires_in": 7776000
}`,
        details: 'One-time claim: deletes the device code atomically on approval, denial, or expiry. Pending/error states return HTTP 400 with RFC 8628 JSON { "error": "authorization_pending" | "access_denied" | "expired_token" | "invalid_request" }.',
        errors: ['400 invalid_request', '400 authorization_pending', '400 access_denied', '400 expired_token'],
        example: 'curl -X POST {{origin}}/api/auth/device/token \\\n  -H "Content-Type: application/json" \\\n  -d \'{"device_code":"<64-hex>"}\''
      }
    ]
  },
  {
    id: 'mods',
    titleKey: 'docs.section.mods.title',
    descriptionKey: 'docs.section.mods.desc',
    endpoints: [
      {
        id: 'mods-list',
        method: 'GET',
        path: '/api/mods',
        auth: 'public',
        summary: {
          en: 'List and filter mods with pagination and sorting.',
          ko: '게임·카테고리·검색어·정렬 조건으로 모드 목록을 조회합니다.',
          zh: '分页列出并按条件筛选、排序模组。'
        },
        params: [
          { name: 'game', in: 'query', type: 'string', default: 'all', description: 'all or comma-separated Game values. Mods targeting all match every game; an unlisted game returns only those.' },
          { name: 'categories', in: 'query', type: 'string', default: 'all', description: 'all or comma-separated Category values.' },
          { name: 'search', in: 'query', type: 'string', description: 'Substring match on name, summary, or slug.' },
          { name: 'slugs', in: 'query', type: 'string', description: 'Comma-separated slugs (max 90).' },
          { name: 'pending', in: 'query', type: 'string', description: 'Set to "true" (requires auth) to list your unapproved mods.' },
          { name: 'page', in: 'query', type: 'integer', default: '1', description: 'Page number (>= 1).' },
          { name: 'limit', in: 'query', type: 'integer', default: '12', description: 'Items per page (1..100).' },
          { name: 'sortBy', in: 'query', type: 'string', default: 'downloads_desc', description: 'downloads_desc, downloads_asc, name_asc, name_desc, created, or updated.' }
        ],
        responseStatus: 200,
        responseBody: `{
  "mods": [
    {
      "_id": "65f1a2b3c4d5e6f708192a3d",
      "name": "Example Mod",
      "slug": "example-mod",
      "summary": "Short summary",
      "games": ["adofai"],
      "categories": ["utility"],
      "downloads": 1240,
      "isFeatured": false,
      "latestVersion": { "_id": "...", "version": "1.2.0", "availablePlatforms": ["windows"] },
      "versions": []
    }
  ],
  "pagination": { "total": 42, "page": 1, "limit": 12, "totalPages": 4 }
}`,
        details: 'Public callers receive only approved mods and approved versions (with download URLs stripped). Managers also see pendingEdit and unapproved versions on their mods.',
        errors: ['401 Unauthorized (when pending=true without auth)'],
        example: 'curl "{{origin}}/api/mods?game=adofai&sortBy=downloads_desc&limit=5"'
      },
      {
        id: 'mods-create',
        method: 'POST',
        path: '/api/mods',
        auth: 'user',
        botScope: 'mods:create',
        summary: {
          en: 'Submit a new mod and its initial release.',
          ko: '새 모드와 초기 버전을 등록합니다.',
          zh: '提交新模组及其首个版本。'
        },
        params: [
          { name: 'name', in: 'body', type: 'string', required: true, description: 'Display name of the mod.' },
          { name: 'slug', in: 'body', type: 'string', required: true, description: 'Unique slug (normalized to lowercase [a-z0-9-_]).' },
          { name: 'games', in: 'body', type: 'Game[]', required: true, description: 'Target games (>= 1). Legacy single game field also accepted. all is admin only.' },
          { name: 'categories', in: 'body', type: 'Category[]', required: true, description: 'At least one valid category.' },
          { name: 'summary', in: 'body', type: 'string', required: true, description: 'Short one-line summary.' },
          { name: 'version', in: 'body', type: 'string', required: true, description: 'Initial version string (e.g. 1.0.0).' },
          { name: 'files', in: 'body', type: 'VersionFile[]', required: true, description: 'At least one http(s) file entry (or legacy downloadUrl / platformDownloads / loaderDownloads).' },
          { name: 'description', in: 'body', type: 'string', description: 'Full Markdown description.' },
          { name: 'translations', in: 'body', type: 'ModTranslations', description: 'Per-locale { summary?, description? } map (summary max 300 chars).' },
          { name: 'changelog', in: 'body', type: 'string', default: 'Initial release', description: 'Initial version changelog.' },
          { name: 'gameVersion', in: 'body', type: 'string', description: 'Default game version (max 40 chars) for files without one.' },
          { name: 'isBeta', in: 'body', type: 'boolean', default: 'false', description: 'If true, creates a beta branch alongside main for the initial version.' },
          { name: 'notify', in: 'body', type: 'NotifyMode', default: 'ping', description: 'Discord announcement for this release. Only verified developers and admins can change it.' },
          { name: 'organizationId', in: 'body', type: 'string', description: 'Assign ownership to an organization you belong to.' },
          { name: 'collaboratorIds', in: 'body', type: 'string[]', description: '24-hex user IDs to invite as pending collaborators.' },
          { name: 'dependencies', in: 'body', type: 'string[]', description: '24-hex mod IDs sharing at least one target game.' },
          { name: 'logo', in: 'body', type: 'string', description: 'Data URL (<= 1 MB), /logos/... path, or https:// URL.' },
          { name: 'sourceUrl', in: 'body', type: 'string', description: 'Repository URL (http/https).' },
          { name: 'communityUrl', in: 'body', type: 'string', description: 'Community / Discord URL (http/https).' }
        ],
        responseStatus: 200,
        responseBody: `{
  "success": true,
  "mod": { "id": "65f1a2b3c4d5e6f708192a3d", "slug": "example-mod", "isApproved": true }
}`,
        details: 'Verified developers, admins, and bots with mods:auto_approve skip moderation and publish immediately; others enter the review queue.',
        errors: ['400 Validation error or duplicate slug', '401 Unauthorized', '403 Missing mods:create scope, not an org member, all games without admin, or notify changed by an unverified user'],
        example: `curl -X POST {{origin}}/api/mods \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Example Mod","slug":"example-mod","games":["adofai"],"categories":["utility"],"summary":"Short summary","version":"1.0.0","files":[{"url":"https://example.com/mod.zip","loader":"umm"}]}'`
      },
      {
        id: 'mods-invitations',
        method: 'GET',
        path: '/api/mods/invitations',
        auth: 'user',
        summary: {
          en: 'List pending collaborator invites, mod transfer offers, and org invites.',
          ko: '대기 중인 협업 초대, 소유권 이전 요청, 조직 초대를 조회합니다.',
          zh: '获取待处理的协作者邀请、模组转让及组织邀请。'
        },
        responseStatus: 200,
        responseBody: `{
  "mods": [],
  "transfers": [],
  "organizations": [
    { "_id": "...", "name": "Example Org", "slug": "example-org", "logo": "" }
  ]
}`,
        details: 'Always scoped to the direct caller ID (never inherits owner:access).',
        errors: ['401 Unauthorized']
      },
      {
        id: 'mods-get',
        method: 'GET',
        path: '/api/mods/:slug',
        auth: 'optional',
        summary: {
          en: 'Fetch full mod details, branches, versions, and editability flag.',
          ko: '모드 상세 정보, 브랜치, 버전 목록 및 편집 권한 여부를 조회합니다.',
          zh: '获取模组详情、分支、版本列表及可编辑状态。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug (case-insensitive).' }
        ],
        responseStatus: 200,
        responseBody: `{
  "mod": { "_id": "...", "name": "Example Mod", "slug": "example-mod", "branches": [], "versions": [] },
  "latestVersion": { "_id": "...", "version": "1.2.0" },
  "latestBetaVersion": null,
  "isEditable": false
}`,
        details: 'Unapproved mods return 404 unless the caller is a mod manager or admin. When isEditable is true, versions include rawFiles and downloadUrl.',
        errors: ['400 Missing slug', '404 Mod not found'],
        example: 'curl {{origin}}/api/mods/example-mod'
      },
      {
        id: 'mods-update',
        method: 'PUT',
        path: '/api/mods/:slug',
        auth: 'manager',
        botScope: 'mods:edit',
        summary: {
          en: 'Update mod metadata, translations, logo, links, dependencies, or collaborators.',
          ko: '모드 메타데이터, 번역, 로고, 링크, 의존성 또는 협업자를 수정합니다.',
          zh: '更新模组元数据、翻译、图标、链接、依赖项或协作者。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'name', in: 'body', type: 'string', description: 'Updated mod name.' },
          { name: 'summary', in: 'body', type: 'string', description: 'Updated short summary.' },
          { name: 'description', in: 'body', type: 'string', description: 'Updated Markdown description.' },
          { name: 'translations', in: 'body', type: 'ModTranslations', description: 'Per-locale summary/description overrides.' },
          { name: 'games', in: 'body', type: 'Game[]', description: 'Updated target games (>= 1). Only admins can add all.' },
          { name: 'categories', in: 'body', type: 'Category[]', description: 'Updated categories (>= 1).' },
          { name: 'logo', in: 'body', type: 'string', description: 'New logo input or "" to clear.' },
          { name: 'sourceUrl', in: 'body', type: 'string', description: 'Repository URL.' },
          { name: 'communityUrl', in: 'body', type: 'string', description: 'Community URL.' },
          { name: 'dependencies', in: 'body', type: 'string[]', description: '24-hex dependency mod IDs.' },
          { name: 'collaboratorIds', in: 'body', type: 'string[]', description: 'Owner/admin only. New users are added as pending invites.' }
        ],
        responseStatus: 200,
        responseBody: `{
  "success": true,
  "mod": {
    "name": "Example Mod",
    "slug": "example-mod",
    "summary": "Updated summary",
    "game": "adofai",
    "games": ["adofai"],
    "categories": ["utility"],
    "collaboratorIds": []
  }
}`,
        details: 'Verified developers, admins, and unapproved mods apply changes immediately. Unverified edits to approved mods are staged in pendingEdit for admin review while keeping the live page intact.',
        errors: ['400 Validation error', '401 Unauthorized', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'mods-download',
        method: 'GET',
        path: '/api/mods/:slug/download',
        auth: 'public',
        summary: {
          en: 'Resolve the best matching version file, increment downloads, and redirect.',
          ko: '조건에 맞는 파일을 찾아 다운로드 수를 증가시키고 파일 URL로 리다이렉트합니다.',
          zh: '解析匹配的文件，增加下载计数并重定向至下载地址。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'version', in: 'query', type: 'string', description: 'Exact version string to download.' },
          { name: 'branch', in: 'query', type: 'string', description: 'Branch ID or case-insensitive branch name (overrides beta).' },
          { name: 'beta', in: 'query', type: 'string', description: 'Set to "true" to target the beta branch when branch is omitted.' },
          { name: 'platform', in: 'query', type: 'ModPlatform', description: 'windows, macos, or linux (auto-detected from User-Agent if omitted).' },
          { name: 'loader', in: 'query', type: 'ModLoader', description: 'melonloader, umm, or bepinex.' },
          { name: 'gameVersion', in: 'query', type: 'string', description: 'Target game version tag.' },
          { name: 'file', in: 'query', type: 'integer', description: 'Zero-based file index (from PublicVersionDto.files[].index); overrides automatic matching.' }
        ],
        responseStatus: 302,
        responseBody: '302 Found -> https://github.com/org/mod/releases/download/v1.2.0/mod.zip',
        details: 'Only serves approved mods and approved versions. Follows synced branch chains when resolving latest or specified versions.',
        errors: ['400 Invalid loader or platform', '404 Mod, branch, version, or matching file not found'],
        example: 'curl -L "{{origin}}/api/mods/example-mod/download?loader=melonloader&platform=windows" -o mod.zip'
      },
      {
        id: 'mods-transfer',
        method: 'POST',
        path: '/api/mods/:slug/transfer',
        auth: 'owner',
        botScope: 'mods:edit',
        summary: {
          en: 'Transfer mod ownership to a user or organization, or cancel a pending transfer.',
          ko: '모드 소유권을 다른 사용자나 조직으로 이전하거나 대기 중인 이전을 취소합니다.',
          zh: '将模组所有权转让给用户或组织，或取消待处理转让。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'cancel', in: 'body', type: 'boolean', description: 'Mode 1: true cancels a pending user transfer.' },
          { name: 'organizationId', in: 'body', type: 'string | null', description: 'Mode 2: org ID moves mod into org; null moves it back to the caller.' },
          { name: 'toUserId', in: 'body', type: 'string', description: 'Mode 3: 24-hex user ID (pending acceptance unless caller is admin).' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "transferred": false }',
        details: 'Modes are evaluated in priority order: cancel, then organizationId, then toUserId.',
        errors: ['400 Invalid target user', '401 Unauthorized', '403 Not mod owner or org member', '404 Mod or org not found']
      },
      {
        id: 'mods-respond-transfer',
        method: 'POST',
        path: '/api/mods/:slug/respond-transfer',
        auth: 'user',
        summary: {
          en: 'Accept or reject a pending mod ownership transfer.',
          ko: '대기 중인 모드 소유권 이전 요청을 수락하거나 거절합니다.',
          zh: '接受或拒绝待处理的模组所有权转让。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'action', in: 'body', type: '\'accept\' | \'reject\'', required: true, description: 'Response action.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        errors: ['400 Invalid action', '401 Unauthorized', '403 No pending transfer for caller']
      },
      {
        id: 'mods-respond-invitation',
        method: 'POST',
        path: '/api/mods/:slug/respond-invitation',
        auth: 'user',
        summary: {
          en: 'Accept or reject a pending collaborator invitation.',
          ko: '대기 중인 모드 협업자 초대를 수락하거나 거절합니다.',
          zh: '接受或拒绝待处理的协作者邀请。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'action', in: 'body', type: '\'accept\' | \'reject\'', required: true, description: 'Response action.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        errors: ['400 Missing slug or invalid action', '401 Unauthorized', '403 No pending invitation', '404 Mod not found']
      }
    ]
  },
  {
    id: 'versions',
    titleKey: 'docs.section.versions.title',
    descriptionKey: 'docs.section.versions.desc',
    endpoints: [
      {
        id: 'versions-create',
        method: 'POST',
        path: '/api/mods/:slug/versions',
        auth: 'manager',
        botScope: 'versions:manage',
        summary: {
          en: 'Publish a new version to a mod branch.',
          ko: '모드 브랜치에 새 버전을 게시합니다.',
          zh: '向模组分支发布新版本。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'version', in: 'body', type: 'string', required: true, description: 'Version label (unique per branch ignoring leading v/V).' },
          { name: 'files', in: 'body', type: 'VersionFile[]', required: true, description: 'Download files (max 30), or legacy downloadUrl / platformDownloads / loaderDownloads.' },
          { name: 'branchId', in: 'body', type: 'string', description: 'Target branch ID (defaults to betaBranchId if isBeta, else defaultBranchId).' },
          { name: 'isBeta', in: 'body', type: 'boolean', default: 'false', description: 'Targets betaBranchId when branchId is omitted.' },
          { name: 'changelog', in: 'body', type: 'string', description: 'Release notes (Markdown supported).' },
          { name: 'gameVersion', in: 'body', type: 'string', description: 'Default game version (max 40 chars) for files missing one.' },
          { name: 'notify', in: 'body', type: 'NotifyMode', default: 'ping', description: 'Discord announcement for this release. Only verified developers and admins can change it.' }
        ],
        responseStatus: 200,
        responseBody: `{
  "success": true,
  "version": {
    "_id": "65f1a2b3c4d5e6f708192a40",
    "branchId": "65f1a2b3c4d5e6f708192a3f",
    "version": "1.2.0",
    "files": [{ "url": "https://example.com/mod-1.2.0.zip", "loader": "melonloader" }],
    "isApproved": true,
    "submittedBy": "65f1a2b3c4d5e6f708192a3b"
  }
}`,
        details: 'Overwrites an existing unapproved/rejected version with the same normalized label in that branch; rejects duplicates of approved versions. Auto-approved for verified developers, admins, and bots with mods:auto_approve.',
        errors: ['400 Invalid input or duplicate approved version', '401 Unauthorized', '403 Forbidden, or notify changed by an unverified user', '404 Mod not found'],
        example: `curl -X POST {{origin}}/api/mods/example-mod/versions \\
  -H "Authorization: Bearer <token>" \\
  -H "Content-Type: application/json" \\
  -d '{"version":"1.2.0","files":[{"url":"https://example.com/mod-1.2.0.zip"}],"changelog":"Bug fixes"}'`
      },
      {
        id: 'versions-update',
        method: 'PUT',
        path: '/api/mods/:slug/versions/:versionId',
        auth: 'manager',
        botScope: 'versions:manage',
        summary: {
          en: 'Edit an existing version\'s files, changelog, label, or branch.',
          ko: '기존 버전의 파일, 변경 사항, 버전 번호 또는 브랜치를 수정합니다.',
          zh: '编辑现有版本的文件、更新日志、版本号或所属分支。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'versionId', in: 'path', type: 'string', required: true, description: '24-hex version ID.' },
          { name: 'version', in: 'body', type: 'string', required: true, description: 'Version string.' },
          { name: 'files', in: 'body', type: 'VersionFile[]', required: true, description: 'Replacement file list (or legacy download fields).' },
          { name: 'branchId', in: 'body', type: 'string', description: 'Optional target branch ID.' },
          { name: 'changelog', in: 'body', type: 'string', description: 'Updated changelog.' },
          { name: 'gameVersion', in: 'body', type: 'string', description: 'Default game version (max 40 chars).' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "version": { "_id": "...", "version": "1.2.0", "isApproved": true }, "requiresReview": false }',
        details: 'No-op edits skip review. Substantive edits by unverified users reset isApproved to false and return requiresReview: true.',
        errors: ['400 Validation error or duplicate version in target branch', '401 Unauthorized', '403 Forbidden', '404 Mod or version not found']
      },
      {
        id: 'versions-delete',
        method: 'POST',
        path: '/api/mods/:slug/versions/delete',
        auth: 'manager',
        botScope: 'versions:manage',
        summary: {
          en: 'Delete a version submission.',
          ko: '버전 제출 기록을 삭제합니다.',
          zh: '删除版本提交记录。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'versionId', in: 'body', type: 'string', required: true, description: '24-hex version ID to delete.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Version submission deleted successfully." }',
        details: 'Managers may delete unapproved/rejected submissions. Deleting an approved version requires a human administrator (bots cannot delete approved versions).',
        errors: ['400 Missing params or non-admin deleting approved version', '401 Unauthorized', '403 Forbidden', '404 Mod or version not found']
      }
    ]
  },
  {
    id: 'branches',
    titleKey: 'docs.section.branches.title',
    descriptionKey: 'docs.section.branches.desc',
    endpoints: [
      {
        id: 'branches-create',
        method: 'POST',
        path: '/api/mods/:slug/branches',
        auth: 'manager',
        botScope: 'mods:edit',
        summary: {
          en: 'Create a new release branch for a mod.',
          ko: '모드에 새 릴리스 브랜치를 생성합니다.',
          zh: '为模组创建新的发布分支。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'name', in: 'body', type: 'string', required: true, description: '1-40 chars, unique per mod (case-insensitive).' },
          { name: 'description', in: 'body', type: 'string', description: 'Optional description (max 300 chars).' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "branch": { "_id": "...", "name": "nightly", "description": "Dev builds", "position": 1 } }',
        details: 'Created immediately without moderation review.',
        errors: ['400 Invalid or duplicate branch name', '401 Unauthorized', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'branches-update',
        method: 'PUT',
        path: '/api/mods/:slug/branches/:branchId',
        auth: 'manager',
        botScope: 'mods:edit',
        summary: {
          en: 'Rename a branch, toggle default/beta flags, or configure branch sync.',
          ko: '브랜치 이름·설명, 기본/베타 여부 또는 다른 브랜치와의 동기화를 설정합니다.',
          zh: '重命名分支、设置默认/测试标志或配置分支同步。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'branchId', in: 'path', type: 'string', required: true, description: '24-hex branch ID.' },
          { name: 'name', in: 'body', type: 'string', description: '1-40 chars, unique per mod.' },
          { name: 'description', in: 'body', type: 'string', description: 'Max 300 chars.' },
          { name: 'syncedBranchId', in: 'body', type: 'string | null', description: 'Another branch ID of the same mod to sync newer releases from (cycles rejected), or null to unsync.' },
          { name: 'isDefault', in: 'body', type: 'boolean', description: 'Set true to make this the default branch.' },
          { name: 'isBeta', in: 'body', type: 'boolean', description: 'Set true/false to assign or clear the mod\'s beta branch (ignored on default branch).' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        errors: ['400 Invalid name, self-sync, or circular sync', '401 Unauthorized', '403 Forbidden', '404 Mod or branch not found']
      },
      {
        id: 'branches-delete',
        method: 'DELETE',
        path: '/api/mods/:slug/branches/:branchId',
        auth: 'manager',
        botScope: 'mods:edit',
        summary: {
          en: 'Delete a non-default branch and all versions inside it.',
          ko: '기본 브랜치가 아닌 브랜치와 내부 버전을 삭제합니다.',
          zh: '删除非默认分支及其包含的所有版本。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Mod slug.' },
          { name: 'branchId', in: 'path', type: 'string', required: true, description: '24-hex branch ID.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        details: 'Clears syncedBranchId on sibling branches pointing to it. Deleting a branch that contains approved versions requires a human admin.',
        errors: ['400 Cannot delete default branch or branch with approved versions (non-admin)', '401 Unauthorized', '403 Forbidden', '404 Mod or branch not found']
      }
    ]
  },
  {
    id: 'orgs',
    titleKey: 'docs.section.orgs.title',
    descriptionKey: 'docs.section.orgs.desc',
    endpoints: [
      {
        id: 'orgs-list',
        method: 'GET',
        path: '/api/orgs',
        auth: 'public',
        summary: {
          en: 'List organizations ordered by approved mod count.',
          ko: '승인된 모드 수 기준으로 조직 목록을 조회합니다.',
          zh: '按已审核模组数量列出组织。'
        },
        responseStatus: 200,
        responseBody: `{
  "organizations": [
    {
      "_id": "65f1a2b3c4d5e6f708192a50",
      "name": "Modlist Team",
      "slug": "modlist-org",
      "description": "Official mods",
      "logo": "/logos/...",
      "modCount": 6,
      "memberCount": 3
    }
  ]
}`,
        details: 'Returns up to 200 organizations ordered by modCount DESC, then name ASC.',
        example: 'curl {{origin}}/api/orgs'
      },
      {
        id: 'orgs-create',
        method: 'POST',
        path: '/api/orgs',
        auth: 'user',
        botScope: 'orgs:manage',
        summary: {
          en: 'Create a new organization with the caller as accepted owner.',
          ko: '호출자를 소유자로 하는 새 조직을 생성합니다.',
          zh: '创建新组织并将调用者设为已接受的所有者。'
        },
        params: [
          { name: 'name', in: 'body', type: 'string', required: true, description: 'Organization name (1-60 chars).' },
          { name: 'slug', in: 'body', type: 'string', description: 'Defaults to name; normalized to lowercase [a-z0-9-_] (max 40).' },
          { name: 'description', in: 'body', type: 'string', description: 'Optional description (max 2000 chars).' },
          { name: 'logo', in: 'body', type: 'string', description: 'Data URL (<= 1 MB), /logos/... path, or https:// URL.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "organization": { "_id": "...", "slug": "my-org", "name": "My Org" } }',
        errors: ['400 Invalid name/slug/logo or duplicate slug', '401 Unauthorized', '403 Missing orgs:manage scope']
      },
      {
        id: 'orgs-mine',
        method: 'GET',
        path: '/api/orgs/mine',
        auth: 'user',
        summary: {
          en: 'List organizations the caller belongs to and pending org invitations.',
          ko: '내가 소속된 조직과 대기 중인 조직 초대를 조회합니다.',
          zh: '列出当前用户所属的组织及待处理的组织邀请。'
        },
        responseStatus: 200,
        responseBody: `{
  "organizations": [{ "_id": "...", "name": "My Org", "slug": "my-org", "description": "", "logo": "", "role": "owner" }],
  "invitations": []
}`,
        details: 'Bots with owner:access inherit accepted organizations from their parent owner; pending invitations only query the direct caller.',
        errors: ['401 Unauthorized']
      },
      {
        id: 'orgs-get',
        method: 'GET',
        path: '/api/orgs/:slug',
        auth: 'optional',
        summary: {
          en: 'Get an organization\'s profile, members, and mods.',
          ko: '조직 프로필, 멤버 목록 및 소속 모드를 조회합니다.',
          zh: '获取组织资料、成员列表及所属模组。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Organization slug.' }
        ],
        responseStatus: 200,
        responseBody: `{
  "organization": {
    "_id": "...",
    "name": "Modlist Team",
    "slug": "modlist-org",
    "description": "Official mods",
    "logo": "",
    "createdAt": "2026-11-01T00:00:00.000Z",
    "members": [{ "user": { "_id": "...", "username": "creator" }, "role": "owner", "status": "accepted" }]
  },
  "mods": [],
  "myRole": "owner",
  "isInvited": false
}`,
        details: 'Accepted members and admins also see pending member invites and unapproved org mods.',
        errors: ['400 Missing slug', '404 Organization not found'],
        example: 'curl {{origin}}/api/orgs/modlist-org'
      },
      {
        id: 'orgs-update',
        method: 'PUT',
        path: '/api/orgs/:slug',
        auth: 'owner',
        botScope: 'orgs:manage',
        summary: {
          en: 'Update organization metadata or membership roles and invitations.',
          ko: '조직 정보 또는 멤버 역할과 초대를 수정합니다.',
          zh: '更新组织资料或成员角色与邀请。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Organization slug.' },
          { name: 'name', in: 'body', type: 'string', description: '1-60 chars.' },
          { name: 'description', in: 'body', type: 'string', description: 'Max 2000 chars.' },
          { name: 'logo', in: 'body', type: 'string', description: 'Logo input or "" to clear.' },
          { name: 'members', in: 'body', type: 'Array<{ userId, role? }>', description: 'Must retain at least one accepted owner. New users are invited as pending.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        errors: ['400 Invalid name/logo or no accepted owner remaining', '401 Unauthorized', '403 Not org owner', '404 Not found']
      },
      {
        id: 'orgs-delete',
        method: 'DELETE',
        path: '/api/orgs/:slug',
        auth: 'owner',
        botScope: 'orgs:manage',
        summary: {
          en: 'Delete an organization and reassign its mods to an owner.',
          ko: '조직을 삭제하고 소속 모드를 개인 소유로 이전합니다.',
          zh: '删除组织并将其模组转回个人所有。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Organization slug.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        details: 'All organization mods have organizationId cleared and authorId reassigned to the deleting owner (or first accepted owner).',
        errors: ['401 Unauthorized', '403 Not org owner', '404 Not found']
      },
      {
        id: 'orgs-respond',
        method: 'POST',
        path: '/api/orgs/:slug/respond',
        auth: 'user',
        botBlocked: true,
        summary: {
          en: 'Accept or reject an organization invite, or leave an organization.',
          ko: '조직 초대를 수락·거절하거나 조직에서 탈퇴합니다.',
          zh: '接受或拒绝组织邀请，或退出组织。'
        },
        params: [
          { name: 'slug', in: 'path', type: 'string', required: true, description: 'Organization slug.' },
          { name: 'action', in: 'body', type: '\'accept\' | \'reject\' | \'leave\'', required: true, description: 'Membership action.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        details: 'Human accounts only. Leaving fails with 400 if you are the sole accepted owner.',
        errors: ['400 Invalid action or sole owner leaving', '401 Unauthorized', '403 Bot blocked or wrong membership state', '404 Not found']
      }
    ]
  },
  {
    id: 'users',
    titleKey: 'docs.section.users.title',
    descriptionKey: 'docs.section.users.desc',
    endpoints: [
      {
        id: 'users-search',
        method: 'GET',
        path: '/api/users/search',
        auth: 'user',
        summary: {
          en: 'Search registered users and bots by username or display name.',
          ko: '사용자명 또는 표시 이름으로 등록된 사용자와 봇을 검색합니다.',
          zh: '按用户名或显示名称搜索已注册用户与机器人。'
        },
        params: [
          { name: 'q', in: 'query', type: 'string', description: 'Case-insensitive substring query. Empty returns [].' }
        ],
        responseStatus: 200,
        responseBody: `{
  "users": [
    { "_id": "65f1a2b3c4d5e6f708192a3b", "username": "creator", "globalName": "Creator", "avatar": "https://...", "isBot": false }
  ]
}`,
        details: 'Returns at most 10 matching accounts.',
        errors: ['401 Unauthorized'],
        example: 'curl -H "Authorization: Bearer <token>" "{{origin}}/api/users/search?q=creator"'
      }
    ]
  },
  {
    id: 'bots',
    titleKey: 'docs.section.bots.title',
    descriptionKey: 'docs.section.bots.desc',
    endpoints: [
      {
        id: 'bots-list',
        method: 'GET',
        path: '/api/bots',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'List all registered child bot accounts and their active status.',
          ko: '등록된 모든 자식 봇 계정과 활성 상태를 조회합니다.',
          zh: '列出所有已注册的子机器人账号及其状态。'
        },
        responseStatus: 200,
        responseBody: `{
  "bots": [
    {
      "_id": "...",
      "discordId": "123456789012345678",
      "username": "release-bot",
      "globalName": "Release Bot",
      "isBot": true,
      "permissions": ["owner:access", "versions:manage"],
      "isVerifiedDeveloper": false,
      "hasToken": true,
      "isMine": true,
      "ownerActive": true,
      "owner": { "_id": "...", "username": "admin", "isAdmin": true },
      "lastSyncedAt": "2026-12-01T00:00:00.000Z",
      "createdAt": "2026-11-15T00:00:00.000Z"
    }
  ]
}`,
        errors: ['403 Human admin required']
      },
      {
        id: 'bots-create',
        method: 'POST',
        path: '/api/bots',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'Register a Discord bot account and issue its one-time mlbot_ API token.',
          ko: 'Discord 봇 계정을 등록하고 1회 표시되는 mlbot_ API 토큰을 발급합니다.',
          zh: '注册 Discord 机器人账号并签发一次性 mlbot_ API 令牌。'
        },
        params: [
          { name: 'discordBotToken', in: 'body', type: 'string', required: true, description: 'Discord bot token (20-200 chars, optional "Bot " prefix). Verified once against Discord, never stored.' },
          { name: 'permissions', in: 'body', type: 'BotPermission[]', description: 'Initial permission scopes (default []).' }
        ],
        responseStatus: 201,
        responseBody: '{ "bot": { "_id": "...", "username": "release-bot", "permissions": [] }, "token": "mlbot_<64-hex>" }',
        details: 'Only the SHA-256 hash of token is stored. Copy it immediately.',
        errors: ['400 Invalid or non-bot Discord token', '403 Human admin required', '409 Bot already registered', '502 Discord API error']
      },
      {
        id: 'bots-delete',
        method: 'DELETE',
        path: '/api/bots/:id',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'Delete a bot account and revoke its token.',
          ko: '봇 계정을 삭제하고 토큰을 영구 폐기합니다.',
          zh: '删除机器人账号并永久吊销其令牌。'
        },
        params: [
          { name: 'id', in: 'path', type: 'string', required: true, description: '24-hex bot user ID.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true }',
        details: 'Callable by the bot\'s owner, or any human admin if the owner is no longer an active admin.',
        errors: ['400 Missing id', '403 Not bot owner', '404 Bot not found']
      },
      {
        id: 'bots-token',
        method: 'POST',
        path: '/api/bots/:id/token',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'Rotate or revoke a bot\'s mlbot_ API token.',
          ko: '봇의 mlbot_ API 토큰을 재발급하거나 폐기합니다.',
          zh: '轮换或吊销机器人的 mlbot_ API 令牌。'
        },
        params: [
          { name: 'id', in: 'path', type: 'string', required: true, description: '24-hex bot user ID.' },
          { name: 'action', in: 'body', type: '\'rotate\' | \'revoke\'', required: true, description: 'rotate issues a new token; revoke clears the hash.' }
        ],
        responseStatus: 200,
        responseBody: '{ "token": "mlbot_<64-hex>", "hasToken": true }',
        details: 'Bot owner (human admin) only. Revoke returns { "token": null, "hasToken": false }.',
        errors: ['400 Invalid action', '403 Not bot owner', '404 Bot not found']
      },
      {
        id: 'bots-permissions',
        method: 'PUT',
        path: '/api/bots/:id/permissions',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'Replace a bot\'s granted permission scopes.',
          ko: '봇에 부여된 권한 스코프 목록을 교체합니다.',
          zh: '替换机器人被授予的权限范围列表。'
        },
        params: [
          { name: 'id', in: 'path', type: 'string', required: true, description: '24-hex bot user ID.' },
          { name: 'permissions', in: 'body', type: 'BotPermission[]', required: true, description: 'Array of valid BOT_PERMISSIONS (unknown values stripped).' }
        ],
        responseStatus: 200,
        responseBody: '{ "permissions": ["owner:access", "versions:manage"], "isVerifiedDeveloper": false }',
        errors: ['400 permissions must be an array', '403 Not bot owner', '404 Bot not found']
      },
      {
        id: 'bots-sync',
        method: 'POST',
        path: '/api/bots/:id/sync',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'Refresh a bot\'s username, display name, and avatar from Discord.',
          ko: 'Discord에서 봇의 사용자명, 표시 이름, 아바타를 다시 동기화합니다.',
          zh: '从 Discord 重新同步机器人的用户名、显示名和头像。'
        },
        params: [
          { name: 'id', in: 'path', type: 'string', required: true, description: '24-hex bot user ID.' },
          { name: 'discordBotToken', in: 'body', type: 'string', required: true, description: 'Discord bot token matching this bot\'s discordId.' }
        ],
        responseStatus: 200,
        responseBody: '{ "bot": { "_id": "...", "discordId": "...", "username": "release-bot", "globalName": "Release Bot", "lastSyncedAt": "2026-12-01T00:00:00.000Z" } }',
        errors: ['400 Invalid token or mismatched Discord bot', '403 Not bot owner', '404 Bot not found', '502 Discord API error']
      }
    ]
  },
  {
    id: 'admin',
    titleKey: 'docs.section.admin.title',
    descriptionKey: 'docs.section.admin.desc',
    endpoints: [
      {
        id: 'admin-pending',
        method: 'GET',
        path: '/api/admin/pending',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Fetch pending mods, pending version updates, and pending metadata edits.',
          ko: '심사 대기 중인 신규 모드, 버전 업데이트, 메타데이터 수정 요청을 조회합니다.',
          zh: '获取待审核的新模组、版本更新和元数据修改请求。'
        },
        responseStatus: 200,
        responseBody: '{ "pendingMods": [], "pendingVersions": [], "pendingEdits": [] }',
        errors: ['403 Moderator access required']
      },
      {
        id: 'admin-users',
        method: 'GET',
        path: '/api/admin/users',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'List and search all user and bot accounts with pagination.',
          ko: '전체 사용자 및 봇 계정 목록을 검색·페이지네이션으로 조회합니다.',
          zh: '分页列出并搜索所有用户与机器人账号。'
        },
        params: [
          { name: 'search', in: 'query', type: 'string', description: 'Matches username, globalName, or discordId.' },
          { name: 'page', in: 'query', type: 'integer', default: '1', description: 'Page number.' },
          { name: 'limit', in: 'query', type: 'integer', default: '20', description: 'Items per page (1..100).' }
        ],
        responseStatus: 200,
        responseBody: '{ "users": [], "pagination": { "total": 100, "page": 1, "limit": 20, "totalPages": 5 } }',
        errors: ['403 Human admin required']
      },
      {
        id: 'admin-approve-mod',
        method: 'POST',
        path: '/api/admin/approve-mod',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Approve a pending mod and all of its versions.',
          ko: '대기 중인 모드와 포함된 모든 버전을 승인합니다.',
          zh: '批准待审核的模组及其所有版本。'
        },
        params: [
          { name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' },
          { name: 'notify', in: 'body', type: 'NotifyMode', default: 'ping', description: 'Discord announcement for this release.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Mod approved successfully." }',
        details: 'Clears rejectionReason and dispatches the public new-mod Discord webhook if previously unapproved.',
        errors: ['400 Missing modId', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'admin-reject-mod',
        method: 'POST',
        path: '/api/admin/reject-mod',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Reject a mod submission with a reason.',
          ko: '사유와 함께 모드 제출을 거절합니다.',
          zh: '附带原因拒绝模组提交。'
        },
        params: [
          { name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' },
          { name: 'reason', in: 'body', type: 'string', default: 'No reason provided.', description: 'Rejection message shown to the author.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Mod rejected successfully." }',
        errors: ['400 Missing modId', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'admin-unapprove-mod',
        method: 'POST',
        path: '/api/admin/unapprove-mod',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Hide an approved mod by setting isApproved to false.',
          ko: '승인된 모드의 공개 상태를 해제합니다.',
          zh: '取消模组的已批准状态并将其隐藏。'
        },
        params: [{ name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' }],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Mod unapproved successfully." }',
        errors: ['400 Missing modId', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'admin-delete-mod',
        method: 'POST',
        path: '/api/admin/delete-mod',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Permanently delete a mod and cascade its versions, branches, and links.',
          ko: '모드와 하위 버전·브랜치·협업 정보를 영구 삭제합니다.',
          zh: '永久删除模组及其版本、分支和关联数据。'
        },
        params: [{ name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' }],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Mod deleted successfully." }',
        errors: ['400 Missing modId', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'admin-approve-edit',
        method: 'POST',
        path: '/api/admin/approve-edit',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Apply a mod\'s staged pendingEdit to the live listing.',
          ko: '대기 중인 모드 수정사항(pendingEdit)을 승인해 즉시 반영합니다.',
          zh: '批准并将暂存的模组修改应用到线上页面。'
        },
        params: [{ name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' }],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Mod edits approved and applied successfully." }',
        errors: ['400 Missing modId or no pending edit', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'admin-reject-edit',
        method: 'POST',
        path: '/api/admin/reject-edit',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Discard a mod\'s staged pendingEdit with a rejection reason.',
          ko: '대기 중인 모드 수정사항을 거절하고 사유를 기록합니다.',
          zh: '拒绝并清除暂存的模组修改。'
        },
        params: [
          { name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' },
          { name: 'reason', in: 'body', type: 'string', default: 'No reason provided.', description: 'Rejection reason.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Mod edits rejected successfully." }',
        errors: ['400 Missing modId', '403 Forbidden', '404 Mod not found']
      },
      {
        id: 'admin-approve-version',
        method: 'POST',
        path: '/api/admin/approve-version',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Approve a pending version release on an approved mod.',
          ko: '대기 중인 모드 버전 업데이트를 승인합니다.',
          zh: '批准已审核模组的待审版本发布。'
        },
        params: [
          { name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' },
          { name: 'versionId', in: 'body', type: 'string', required: true, description: '24-hex version ID.' },
          { name: 'notify', in: 'body', type: 'NotifyMode', default: 'ping', description: 'Discord announcement for this release.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Version approved successfully." }',
        details: 'Bumps mod.updatedAt and triggers the public Discord update webhook if previously unapproved.',
        errors: ['400 Missing params', '403 Forbidden', '404 Mod or version not found']
      },
      {
        id: 'admin-reject-version',
        method: 'POST',
        path: '/api/admin/reject-version',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Reject a version submission with a reason.',
          ko: '사유와 함께 버전 제출을 거절합니다.',
          zh: '附带原因拒绝版本提交。'
        },
        params: [
          { name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' },
          { name: 'versionId', in: 'body', type: 'string', required: true, description: '24-hex version ID.' },
          { name: 'reason', in: 'body', type: 'string', default: 'No reason provided.', description: 'Rejection reason.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "message": "Version rejected successfully." }',
        errors: ['400 Missing params', '403 Forbidden', '404 Version not found']
      },
      {
        id: 'admin-toggle-developer',
        method: 'POST',
        path: '/api/admin/toggle-developer',
        auth: 'admin',
        botBlocked: true,
        summary: {
          en: 'Toggle verified developer or admin role on a human user.',
          ko: '일반 사용자의 검증된 개발자 또는 관리자 역할을 전환합니다.',
          zh: '切换普通用户的认证开发者或管理员角色。'
        },
        params: [
          { name: 'targetUserId', in: 'body', type: 'string', required: true, description: '24-hex user ID (non-bot).' },
          { name: 'role', in: 'body', type: '\'developer\' | \'admin\'', required: true, description: 'Role flag to toggle.' }
        ],
        responseStatus: 200,
        responseBody: '{ "success": true, "user": { "id": "...", "username": "creator", "isVerifiedDeveloper": true, "isAdmin": false } }',
        details: 'Enabling admin also enables isVerifiedDeveloper. Blocks self-revoking admin and modifying bot accounts.',
        errors: ['400 Invalid params, self-lockout, or bot target', '403 Human admin required', '404 User not found']
      },
      {
        id: 'admin-toggle-featured',
        method: 'POST',
        path: '/api/admin/toggle-featured',
        auth: 'moderator',
        botScope: 'admin:moderate',
        summary: {
          en: 'Toggle a mod\'s featured status and announce via Discord webhook.',
          ko: '모드의 추천(Featured) 상태를 전환하고 Discord 웹훅으로 알립니다.',
          zh: '切换模组的精选状态并通过 Discord Webhook 通知。'
        },
        params: [{ name: 'modId', in: 'body', type: 'string', required: true, description: '24-hex mod ID.' }],
        responseStatus: 200,
        responseBody: '{ "success": true, "modId": "65f1a2b3c4d5e6f708192a3d", "isFeatured": true }',
        errors: ['400 Missing modId', '403 Forbidden', '404 Mod not found']
      }
    ]
  },
  {
    id: 'media',
    titleKey: 'docs.section.media.title',
    descriptionKey: 'docs.section.media.desc',
    endpoints: [
      {
        id: 'media-logos',
        method: 'GET',
        path: '/logos/:key',
        auth: 'public',
        summary: {
          en: 'Serve an immutable content-addressed mod or organization logo from R2.',
          ko: 'R2에 콘텐츠 해시 기반으로 저장된 모드·조직 로고 이미지를 반환합니다.',
          zh: '从 R2 提供不可变内容寻址的模组或组织图标。'
        },
        params: [
          { name: 'key', in: 'path', type: 'string', required: true, description: '64-hex SHA-256 + extension (/^[0-9a-f]{64}\\.[a-z]+$/).' }
        ],
        responseStatus: 200,
        responseBody: '200 OK (binary image stream)\nCache-Control: public, max-age=31536000, immutable\nX-Content-Type-Options: nosniff',
        details: 'Lives outside /api/* and bypasses auth middleware. Served through Cloudflare Edge Cache with a strict SVG-safe Content-Security-Policy.',
        errors: ['404 Invalid key format or object not found']
      }
    ]
  }
]
