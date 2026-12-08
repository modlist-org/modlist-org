<template>
  <div class="doc">
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ t('nav.privacy') }}</h1>
        <p class="page-subtitle">
          {{ locale === 'ko-KR' ? '시행일: 2026년 12월 9일' : 'Effective Date: December 9, 2026' }}
        </p>
      </div>
    </header>

    <article v-if="locale === 'ko-KR'" class="doc-body card">
      <p>
        <strong>modlist.org</strong>(이하 '서비스')는 「개인정보 보호법」 등 관련 법령을 준수하며, 이용자의 개인정보를 보호하고 이와 관련한 고충을 신속하고 원활하게 처리하기 위하여 다음과 같이 개인정보처리방침을 수립·공개합니다.
      </p>

      <h2>1. 개인정보의 처리 목적 및 수집 항목</h2>
      <p>
        서비스는 비로그인 상태에서도 모드 탐색 및 다운로드를 이용할 수 있으며, Discord 로그인 및 모드 등록·관리 기능을 이용하는 경우에 한해 서비스 제공에 필요한 최소한의 정보만을 수집·처리합니다.
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>구분</th>
              <th>수집·처리 항목</th>
              <th>처리 목적</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Discord OAuth2 로그인<br><span class="muted">(scope: identify)</span></td>
              <td>Discord 고유 ID, 사용자명(username), 표시 이름(globalName), 아바타 이미지 URL, Discord OAuth2 액세스 토큰(서버 내부 저장, 클라이언트 비노출)</td>
              <td>이용자 식별, 로그인 세션 유지, 권한(개발자·관리자) 관리, 1일 최대 1회 Discord 프로필 자동 동기화</td>
            </tr>
            <tr>
              <td>CLI 로그인<br><span class="muted">(/device)</span></td>
              <td>디바이스 코드의 SHA-256 해시, 사용자 확인 코드, 승인한 내부 사용자 ID, 만료 시각</td>
              <td>명령줄 도구(CLI) 기기 인증 처리</td>
            </tr>
            <tr>
              <td>모드·조직 등록 및 협업</td>
              <td>이용자가 직접 입력한 모드·버전·조직 정보, 로고 이미지, 협업자 초대 및 소유권 이전 요청 내역</td>
              <td>모드 아카이브 게시, 관리자 검토, 협업 및 조직 권한 관리</td>
            </tr>
            <tr>
              <td>문의 응대</td>
              <td>이메일 주소 및 문의 내용(이용자가 직접 이메일로 문의한 경우에 한함)</td>
              <td>민원·저작권 신고·개인정보 권리 행사 요청 처리 및 회신</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul>
        <li>서비스는 Discord 로그인 시 <strong>이메일 주소를 수집하지 않으며</strong>, 민감정보·결제정보·위치정보를 수집하지 않습니다.</li>
        <li>모드 다운로드 횟수는 개별 이용자를 식별하지 않는 누적 정수 카운터로만 집계됩니다.</li>
        <li>서비스 호스팅 인프라인 Cloudflare 수준에서 네트워크 보안, 트래픽 처리 및 서버 오류 진단(Observability)을 위해 접속 IP 주소 및 요청 메타데이터가 자동 처리될 수 있으나, 서비스 데이터베이스에는 별도로 저장하지 않습니다.</li>
      </ul>

      <h2>2. 개인정보의 처리 및 보유 기간</h2>
      <p>서비스는 법령에 따른 보유·이용 기간 또는 이용자로부터 동의받은 범위 내에서 개인정보를 처리·보유하며, 목적이 달성되면 지체 없이 파기합니다.</p>
      <ul>
        <li><strong>회원(Discord 연동) 정보</strong>: 이용자가 계정 삭제(회원 탈퇴)를 요청하여 처리 완료될 때까지</li>
        <li><strong>웹 로그인 세션 쿠키</strong>: 로그아웃 시 즉시 삭제 또는 발급 후 최대 7일 경과 시 자동 만료</li>
        <li><strong>CLI 디바이스 인증 코드</strong>: 토큰 수령 시 또는 발급 후 15분 만료·거절 시 데이터베이스에서 즉시 삭제</li>
        <li><strong>CLI 인증 토큰(Bearer JWT)</strong>: 발급 후 90일 경과 시 자동 만료(무상태 토큰 특성상 만료 전 개별 폐기가 불가하므로 기기 보안에 유의하시기 바랍니다)</li>
        <li><strong>이메일 문의 기록</strong>: 문의 처리 완료 후 분쟁 대응 등에 필요한 최소 기간 보관 후 지체 없이 파기</li>
      </ul>

      <h2>3. 개인정보의 파기 절차 및 방법</h2>
      <ul>
        <li>보유 기간이 경과하거나 처리 목적이 달성된 개인정보는 지체 없이 파기합니다.</li>
        <li>전자적 파일 형태로 저장된 개인정보(Cloudflare D1 데이터베이스, R2 스토리지 등)는 기록을 재생할 수 없는 기술적 방법을 사용하여 영구 삭제합니다.</li>
        <li>계정 삭제 시 이용자의 계정 식별 정보와 OAuth 액세스 토큰은 영구 삭제되며, 공개된 모드 아카이브 데이터는 이용자의 요청에 따라 삭제하거나 개인식별 연동 정보를 제거·익명화합니다.</li>
      </ul>

      <h2>4. 개인정보의 제3자 제공 및 공개 범위</h2>
      <ul>
        <li>서비스는 이용자의 개인정보를 원칙적으로 외부에 제공하지 않습니다. 다만, 이용자가 사전에 동의한 경우 또는 법령의 규정에 의거한 경우에는 예외로 합니다.</li>
        <li>이용자가 공개 모드, 버전 또는 조직을 등록하고 승인된 경우, 작성자의 표시 이름(또는 사용자명), 아바타 이미지 및 모드 정보는 웹사이트와 공식 Discord 서버 알림 채널(Discord Webhook)에 공개됩니다.</li>
      </ul>

      <h2>5. 개인정보 처리위탁 및 국외 이전</h2>
      <p>
        서비스는 안정적인 웹 호스팅, 데이터베이스 운영 및 인증 기능 제공을 위하여 아래와 같이 개인정보 처리를 위탁하고 있으며, 글로벌 클라우드 인프라 사용에 따라 개인정보가 국외로 이전됩니다.
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>수탁자(이전받는 자)</th>
              <th>이전 국가</th>
              <th>이전 항목 및 방법</th>
              <th>이용 목적 및 보유 기간</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Cloudflare, Inc.<br><span class="muted">(privacyquestions@cloudflare.com)</span></td>
              <td>미국 등 글로벌 엣지 네트워크</td>
              <td>서비스에 저장·전송되는 계정·모드 데이터 및 접속 요청 정보 / 서비스 이용 시 네트워크를 통한 암호화(HTTPS) 상시 전송</td>
              <td>웹 호스팅(Workers), 데이터베이스(D1), 로고 저장소(R2), 보안 및 운영 로그 처리 / 회원 탈퇴 또는 위탁 계약 종료 시까지</td>
            </tr>
            <tr>
              <td>Discord Inc.<br><span class="muted">(privacy@discord.com)</span></td>
              <td>미국</td>
              <td>OAuth2 인증·프로필 조회 요청, 공개 모드 등록 시 작성자명·아바타 URL / 로그인·프로필 동기화·모드 공개 시 네트워크 전송</td>
              <td>소셜 로그인 인증, 프로필 동기화, 공식 Discord 서버 모드 업데이트 알림(Webhook) / 해당 목적 달성 시까지</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        이용자는 로그인하지 않고 모드 열람·다운로드만 이용하거나, <a href="mailto:admin@modlist.org">admin@modlist.org</a>로 계정 삭제를 요청함으로써 국외 이전을 거부할 수 있습니다. 다만, 이 경우 로그인 기반의 모드 등록·수정·협업 기능 이용이 제한됩니다.
      </p>

      <h2>6. 쿠키 및 로컬 스토리지의 설치·운영 및 거부</h2>
      <p>
        서비스는 로그인 유지 및 화면 설정 저장을 위해 최소한의 쿠키(Cookie)와 브라우저 로컬 스토리지(localStorage)만 사용하며, <strong>광고 또는 행태 추적 목적의 제3자 쿠키·분석 도구는 사용하지 않습니다.</strong>
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>저장소 / 이름</th>
              <th>유형 및 보관 기간</th>
              <th>사용 목적</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>token</code></td>
              <td>필수 쿠키 (HttpOnly, Secure, SameSite=Lax / 7일)</td>
              <td>로그인 세션 인증 유지</td>
            </tr>
            <tr>
              <td><code>oauth_state</code>, <code>login_next</code></td>
              <td>필수 쿠키 (HttpOnly, Secure, SameSite=Lax / 10분)</td>
              <td>Discord 로그인 CSRF 방지 및 로그인 후 이전 페이지 복귀</td>
            </tr>
            <tr>
              <td><code>i18n_redirected</code></td>
              <td>기능 쿠키</td>
              <td>이용자가 선택한 표시 언어 유지</td>
            </tr>
            <tr>
              <td><code>overlayer_settings</code>, <code>selected_games</code></td>
              <td>브라우저 localStorage</td>
              <td>UI 언어 설정 및 홈 화면 게임 필터 선택 상태 유지</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        이용자는 웹 브라우저의 설정(예: Chrome 설정 &gt; 개인 정보 보호 및 보안 &gt; 쿠키 및 기타 사이트 데이터)을 통해 쿠키 저장을 거부하거나 삭제할 수 있습니다. 다만, 필수 쿠키 저장을 거부할 경우 로그인 상태 유지 등 일부 기능 이용이 제한될 수 있습니다.
      </p>

      <h2>7. 정보주체 및 법정대리인의 권리·의무와 행사 방법</h2>
      <ul>
        <li>이용자는 언제든지 자신의 개인정보에 대하여 열람, 정정·삭제, 처리정지 및 계정 삭제를 요구할 수 있습니다.</li>
        <li>권리 행사는 <a href="mailto:admin@modlist.org">admin@modlist.org</a> 이메일 또는 <a href="https://discord.modlist.org" target="_blank" rel="noopener">공식 Discord 서버</a>를 통해 요청하실 수 있으며, 본인 확인 절차를 거쳐 지체 없이(원칙적으로 10일 이내) 조치합니다.</li>
        <li>Discord에서 사용자명이나 아바타를 변경하면 최대 24시간 내에 서비스에 자동 반영되며, Discord 계정 설정의 '승인된 앱(Authorized Apps)'에서 언제든지 modlist.org 연동을 직접 해제할 수 있습니다.</li>
        <li><strong>만 14세 미만 아동의 개인정보 보호</strong>: 본 서비스는 만 14세 미만 아동을 대상으로 하지 않으며, 법정대리인의 동의 없이 만 14세 미만 아동의 개인정보를 수집하지 않습니다. 만 14세 미만 아동의 정보가 법정대리인 동의 없이 수집된 사실을 인지한 경우 <a href="mailto:admin@modlist.org">admin@modlist.org</a>로 연락해 주시면 지체 없이 삭제합니다.</li>
      </ul>

      <h2>8. 개인정보의 안전성 확보 조치</h2>
      <ul>
        <li>전 구간 HTTPS(TLS) 암호화 통신 적용</li>
        <li>인증 쿠키에 <code>HttpOnly</code>, <code>Secure</code>, <code>SameSite=Lax</code> 속성 적용 및 HMAC-SHA256 서명 기반 세션 검증</li>
        <li>Discord OAuth2 액세스 토큰의 클라이언트 비노출 처리</li>
        <li>CLI 디바이스 코드의 SHA-256 해시 저장 및 1회성 수령 후 즉시 파기</li>
        <li>관리자 권한 분리 및 최소 권한 접근 통제</li>
      </ul>

      <h2>9. 개인정보 보호책임자 및 권익침해 구제방법</h2>
      <p>개인정보 처리에 관한 문의, 열람·삭제 요청 및 불만 처리는 아래 담당 창구로 연락해 주시기 바랍니다.</p>
      <ul>
        <li><strong>개인정보 보호책임자 / 담당 부서</strong>: modlist.org 운영팀</li>
        <li><strong>이메일</strong>: <a href="mailto:admin@modlist.org">admin@modlist.org</a></li>
        <li><strong>공식 Discord</strong>: <a href="https://discord.modlist.org" target="_blank" rel="noopener">discord.modlist.org</a></li>
      </ul>
      <p>개인정보 침해에 대한 신고나 상담이 필요하신 경우 아래 기관에 문의하실 수 있습니다.</p>
      <ul>
        <li>개인정보분쟁조정위원회: (국번없이) 1833-6972 (<a href="https://www.kopico.go.kr" target="_blank" rel="noopener">www.kopico.go.kr</a>)</li>
        <li>개인정보침해신고센터(한국인터넷진흥원): (국번없이) 118 (<a href="https://privacy.kisa.or.kr" target="_blank" rel="noopener">privacy.kisa.or.kr</a>)</li>
        <li>대검찰청: (국번없이) 1301 (<a href="https://www.spo.go.kr" target="_blank" rel="noopener">www.spo.go.kr</a>)</li>
        <li>경찰청: (국번없이) 182 (<a href="https://ecrm.police.go.kr" target="_blank" rel="noopener">ecrm.police.go.kr</a>)</li>
      </ul>

      <h2>10. 개인정보처리방침의 변경</h2>
      <p>
        본 개인정보처리방침은 2026년 12월 9일부터 시행됩니다. 법령·정책 또는 서비스 변경에 따라 내용이 추가·삭제·수정되는 경우 시행 전 웹사이트를 통해 공지합니다.
      </p>
    </article>

    <article v-else class="doc-body card">
      <p>
        <strong>modlist.org</strong> ("the Service") is an open-source, non-profit game mod archive and sharing platform. This Privacy Policy explains what information we actually collect, how we use and protect it, and what rights you have.
      </p>

      <h2>1. Information We Collect and Why</h2>
      <p>
        You can browse and download mods without signing in. We only collect the minimal information required when you sign in with Discord, submit or manage mods, or contact us.
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th>Data Collected</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Discord OAuth2 Login<br><span class="muted">(scope: identify)</span></td>
              <td>Discord user ID, username, display name, avatar URL, and Discord OAuth2 access token (stored server-side only; never exposed to the browser)</td>
              <td>Account identification, session management, role management (verified developer / admin), and background profile sync at most once per day</td>
            </tr>
            <tr>
              <td>CLI Login<br><span class="muted">(/device)</span></td>
              <td>SHA-256 hash of device code, user verification code, approving user ID, and expiration timestamp</td>
              <td>OAuth2 device authorization for the modlist CLI</td>
            </tr>
            <tr>
              <td>Submissions &amp; Collaboration</td>
              <td>Mod, version, and organization metadata, uploaded logo images, collaborator invitations, and ownership transfer requests</td>
              <td>Publishing mod listings, moderation review, and managing collaboration/organization permissions</td>
            </tr>
            <tr>
              <td>Direct Inquiries</td>
              <td>Email address and message contents (only if you email us directly)</td>
              <td>Responding to support, copyright, or privacy requests</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul>
        <li>We <strong>do not collect your email address</strong> during Discord sign-in (we only request the <code>identify</code> scope), and we do not collect sensitive personal data, payment information, or location data.</li>
        <li>Mod download counts are stored only as anonymous integer totals without identifying individual downloaders.</li>
        <li>Our hosting provider (Cloudflare) automatically processes IP addresses and HTTP request metadata for network security, routing, and server observability logs. We do not store IP addresses in our application database.</li>
      </ul>

      <h2>2. Data Retention</h2>
      <ul>
        <li><strong>Account Data</strong>: Retained until you request account deletion.</li>
        <li><strong>Web Session Cookie</strong>: Deleted on sign-out or automatically expires after 7 days.</li>
        <li><strong>CLI Device Codes</strong>: Deleted immediately once the CLI collects its token, upon denial, or upon 15-minute expiration.</li>
        <li><strong>CLI Access Tokens (Bearer JWT)</strong>: Valid for 90 days. Because CLI tokens are stateless JWTs, they cannot be individually revoked before expiration—keep your local CLI credentials secure.</li>
        <li><strong>Support Emails</strong>: Retained only as long as necessary to resolve your inquiry and handle any follow-up disputes.</li>
      </ul>

      <h2>3. Data Deletion</h2>
      <ul>
        <li>When data is no longer needed or you request account deletion, we permanently erase electronic records stored in Cloudflare D1 and R2 using non-recoverable technical methods.</li>
        <li>Upon account deletion, your account identifiers and Discord access token are permanently deleted. Public mod archive records are either deleted or disassociated/anonymized upon your request.</li>
      </ul>

      <h2>4. Sharing and Public Disclosure</h2>
      <ul>
        <li>We do not sell your personal information or share it with third parties for advertising or marketing.</li>
        <li>When a mod, version, or organization is approved and published, the creator's display name (or username), avatar URL, and submission details are displayed publicly on the website and announced in our official Discord server via Discord Webhooks.</li>
      </ul>

      <h2>5. Infrastructure Providers &amp; International Transfers</h2>
      <p>
        To operate the Service globally, data is processed by the following infrastructure providers outside your country of residence (including the United States and Cloudflare's global edge network):
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Provider</th>
              <th>Location</th>
              <th>Data &amp; Transfer Method</th>
              <th>Purpose &amp; Retention</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Cloudflare, Inc.</td>
              <td>United States &amp; Global Edge Network</td>
              <td>Account/mod database records, logos, and request metadata transmitted over HTTPS</td>
              <td>Hosting (Workers), database (D1), logo storage (R2), security, and observability logs / Until account deletion or service termination</td>
            </tr>
            <tr>
              <td>Discord Inc.</td>
              <td>United States</td>
              <td>OAuth2 authentication/profile sync requests; public mod author name &amp; avatar URL for webhooks</td>
              <td>Authentication, profile sync, and public mod release notifications / Until purpose is fulfilled</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        You may decline international data transfers by browsing without signing in or by requesting deletion of your account via <a href="mailto:admin@modlist.org">admin@modlist.org</a> (which will limit access to sign-in features such as submitting or managing mods).
      </p>

      <h2>6. Cookies and Local Storage</h2>
      <p>
        We use only essential and functional cookies/local storage. <strong>We do not use third-party advertising cookies, analytics trackers, or behavioral profiling.</strong>
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Storage / Key</th>
              <th>Type &amp; Duration</th>
              <th>Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>token</code></td>
              <td>Essential Cookie (HttpOnly, Secure, SameSite=Lax / 7 days)</td>
              <td>Keeps you signed in</td>
            </tr>
            <tr>
              <td><code>oauth_state</code>, <code>login_next</code></td>
              <td>Essential Cookie (HttpOnly, Secure, SameSite=Lax / 10 min)</td>
              <td>CSRF protection during Discord OAuth2 login and post-login redirect</td>
            </tr>
            <tr>
              <td><code>i18n_redirected</code></td>
              <td>Functional Cookie</td>
              <td>Remembers your preferred display language</td>
            </tr>
            <tr>
              <td><code>overlayer_settings</code>, <code>selected_games</code></td>
              <td>Browser localStorage</td>
              <td>Saves UI language preference and selected game filters</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        You can block or delete cookies in your browser settings at any time; however, disabling essential cookies will prevent sign-in sessions from persisting.
      </p>

      <h2>7. Your Rights &amp; Minors</h2>
      <ul>
        <li>You have the right to request access to, correction of, deletion of, or suspension of processing of your personal information.</li>
        <li>To exercise these rights or request account deletion, email <a href="mailto:admin@modlist.org">admin@modlist.org</a> or reach out via our <a href="https://discord.modlist.org" target="_blank" rel="noopener">official Discord server</a>. We will verify your identity and respond without undue delay (generally within 10 days).</li>
        <li>Changes to your Discord username or avatar sync automatically within 24 hours. You can also revoke access at any time under Discord Settings &gt; Authorized Apps.</li>
        <li><strong>Minors</strong>: The Service is not directed to children under 14 years of age (or the applicable age of digital consent in your jurisdiction), and we do not knowingly collect personal information from them without parental or legal guardian consent. If you believe such information has been collected, please contact <a href="mailto:admin@modlist.org">admin@modlist.org</a> for prompt deletion.</li>
      </ul>

      <h2>8. Security Measures</h2>
      <ul>
        <li>HTTPS (TLS) encryption across all connections</li>
        <li><code>HttpOnly</code>, <code>Secure</code>, <code>SameSite=Lax</code> authentication cookies signed with HMAC-SHA256</li>
        <li>Server-side isolation of Discord OAuth2 access tokens</li>
        <li>SHA-256 hashing and one-time deletion of CLI device authorization codes</li>
        <li>Role-based access controls for administrative actions</li>
      </ul>

      <h2>9. Contact &amp; Privacy Inquiries</h2>
      <ul>
        <li><strong>Privacy Contact</strong>: modlist.org Operations Team</li>
        <li><strong>Email</strong>: <a href="mailto:admin@modlist.org">admin@modlist.org</a></li>
        <li><strong>Official Discord</strong>: <a href="https://discord.modlist.org" target="_blank" rel="noopener">discord.modlist.org</a></li>
      </ul>
      <p>
        Users in South Korea may also seek dispute resolution or report privacy infringements through the Personal Information Dispute Mediation Committee (1833-6972, <a href="https://www.kopico.go.kr" target="_blank" rel="noopener">kopico.go.kr</a>) or KISA Privacy Center (118, <a href="https://privacy.kisa.or.kr" target="_blank" rel="noopener">privacy.kisa.or.kr</a>).
      </p>

      <h2>10. Changes to This Policy</h2>
      <p>
        This Privacy Policy takes effect on December 9, 2026. If we make material changes, we will update the effective date and announce the changes on the website.
      </p>
    </article>
  </div>
</template>

<script setup lang="ts">
import { useI18n, useSeoMeta } from '#imports'

const { t, locale } = useI18n()

useSeoMeta({
  title: () => `${t('nav.privacy')} - modlist.org`,
  ogTitle: () => `${t('nav.privacy')} - modlist.org`,
  robots: 'noindex, follow'
})
</script>

<style scoped>
.doc {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.doc-body {
  padding: 32px;
  color: var(--text-secondary);
  font-size: 15px;
  line-height: 1.75;
}

.doc-body > :first-child {
  margin-top: 0;
}

.doc-body > :last-child {
  margin-bottom: 0;
}

.doc-body strong {
  color: var(--text);
  font-weight: 700;
}

.doc-body a {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.doc-body code {
  font-family: var(--font-outlier);
  font-size: 0.875em;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--surface-2);
  color: var(--text);
}

.doc-body .muted {
  color: var(--text-tertiary);
  font-size: 13px;
}

.card.doc-body h2 {
  margin: 32px 0 12px;
  padding-top: 24px;
  border-top: 1px solid var(--border);
  color: var(--text);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.doc-body p {
  margin: 0 0 16px;
}

.doc-body ul {
  margin: 0 0 16px;
  padding-left: 24px;
  list-style: disc;
}

.doc-body li {
  margin-bottom: 8px;
  padding-left: 2px;
}

.doc-body li::marker {
  color: var(--text-tertiary);
}

.table-wrap {
  margin: 12px 0 20px;
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.doc-body table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 1.6;
}

.doc-body th,
.doc-body td {
  padding: 12px 14px;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid var(--border);
}

.doc-body th {
  background: var(--surface-2);
  color: var(--text);
  font-weight: 600;
  white-space: nowrap;
}

.doc-body tbody tr:last-child td {
  border-bottom: none;
}

@media (max-width: 640px) {
  .doc-body {
    padding: 20px;
  }

  .doc-body th,
  .doc-body td {
    padding: 10px 12px;
  }
}
</style>
