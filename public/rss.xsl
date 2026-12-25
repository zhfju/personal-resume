<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes" />
  <xsl:template match="/">
    <html lang="zh-Hant">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="color-scheme" content="dark" />
        <title><xsl:value-of select="/rss/channel/title" /> — RSS Feed</title>
        <style>
          :root {
            --bg: #0B0C11;
            --surface: rgba(255, 255, 255, 0.032);
            --surface-hover: rgba(157, 164, 255, 0.06);
            --border: rgba(255, 255, 255, 0.10);
            --border-accent: rgba(157, 164, 255, 0.36);
            --ink: #F2F4FA;
            --ink-secondary: #B7BECE;
            --ink-muted: #8891A7;
            --accent: #9DA4FF;
            --accent-soft: rgba(157, 164, 255, 0.12);
          }

          * {
            box-sizing: border-box;
          }

          html, body {
            margin: 0;
            padding: 0;
            background-color: var(--bg);
            color: var(--ink);
            font-family: 'Plus Jakarta Sans', 'Noto Sans TC', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            -webkit-font-smoothing: antialiased;
            line-height: 1.65;
          }

          body {
            min-height: 100vh;
            background-image:
              radial-gradient(circle at 86% 10%, rgba(157, 164, 255, 0.15), transparent 46%),
              radial-gradient(circle at 12% 88%, rgba(186, 114, 72, 0.09), transparent 44%);
            padding: 48px 20px 72px;
          }

          .page {
            max-width: 780px;
            margin: 0 auto;
          }

          .banner {
            background: var(--accent-soft);
            border: 1px solid var(--border-accent);
            border-radius: 12px;
            padding: 14px 18px;
            margin-bottom: 32px;
            font-size: 14px;
            color: var(--ink-secondary);
          }

          .banner strong {
            color: var(--accent);
            font-weight: 600;
            margin-right: 6px;
          }

          .header {
            padding-bottom: 24px;
            margin-bottom: 28px;
            border-bottom: 1px solid var(--border);
          }

          .kicker {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--accent);
            margin-bottom: 12px;
          }

          .kicker-dot {
            width: 7px;
            height: 7px;
            border-radius: 999px;
            background: var(--accent);
            display: inline-block;
          }

          h1 {
            margin: 0 0 10px;
            font-family: 'Newsreader', 'Noto Serif TC', Georgia, serif;
            font-size: clamp(28px, 4.5vw, 38px);
            font-weight: 600;
            line-height: 1.25;
            letter-spacing: -0.02em;
            color: var(--ink);
          }

          .description {
            margin: 0 0 18px;
            font-size: 16px;
            color: var(--ink-secondary);
          }

          .header-meta {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px 20px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 13px;
            color: var(--ink-muted);
          }

          .header-meta a {
            color: var(--accent);
            text-decoration: none;
            border-bottom: 1px solid rgba(157, 164, 255, 0.35);
            padding-bottom: 1px;
          }

          .header-meta a:hover {
            border-bottom-color: var(--accent);
          }

          .section-label {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin: 0 0 16px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: var(--ink-muted);
          }

          .entries {
            display: flex;
            flex-direction: column;
            gap: 14px;
            list-style: none;
            margin: 0;
            padding: 0;
          }

          .entry {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 20px 22px;
            transition: border-color 160ms ease, background-color 160ms ease;
          }

          .entry:hover {
            border-color: var(--border-accent);
            background: var(--surface-hover);
          }

          .entry-meta {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 10px;
            margin-bottom: 8px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            color: var(--ink-muted);
          }

          .pill {
            color: var(--accent);
            background: var(--accent-soft);
            border: 1px solid rgba(157, 164, 255, 0.25);
            border-radius: 999px;
            padding: 2px 10px;
            font-size: 11px;
          }

          .entry-title {
            margin: 0 0 8px;
            font-size: 19px;
            font-weight: 600;
            line-height: 1.4;
          }

          .entry-title a {
            color: var(--ink);
            text-decoration: none;
          }

          .entry-title a:hover {
            color: var(--accent);
          }

          .entry-desc {
            margin: 0;
            font-size: 14.5px;
            color: var(--ink-secondary);
          }

          .footer {
            margin-top: 36px;
            padding-top: 20px;
            border-top: 1px solid var(--border);
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 8px 16px;
            font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 12px;
            color: var(--ink-muted);
          }

          .footer a {
            color: var(--ink-secondary);
            text-decoration: none;
          }

          .footer a:hover {
            color: var(--accent);
          }
        </style>
      </head>
      <body>
        <main class="page">
          <aside class="banner">
            <strong>RSS 2.0 Feed</strong>
            Copy this page URL from your browser address bar and paste it into any RSS reader (NetNewsWire, Feedly, Inoreader, Miniflux) to subscribe.
          </aside>

          <header class="header">
            <div class="kicker">
              <span class="kicker-dot"></span>
              <span>WEB FEED / ARTICLES</span>
            </div>
            <h1><xsl:value-of select="/rss/channel/title" /></h1>
            <p class="description"><xsl:value-of select="/rss/channel/description" /></p>
            <div class="header-meta">
              <a>
                <xsl:attribute name="href">
                  <xsl:value-of select="/rss/channel/link" />
                </xsl:attribute>
                Visit website
              </a>
              <span>Updated: <xsl:value-of select="/rss/channel/lastBuildDate" /></span>
            </div>
          </header>

          <div class="section-label">
            <span>Published Articles</span>
            <span><xsl:value-of select="count(/rss/channel/item)" /> items</span>
          </div>

          <ul class="entries">
            <xsl:for-each select="/rss/channel/item">
              <li class="entry">
                <div class="entry-meta">
                  <xsl:if test="category">
                    <span class="pill"><xsl:value-of select="category" /></span>
                  </xsl:if>
                  <time><xsl:value-of select="pubDate" /></time>
                </div>
                <h2 class="entry-title">
                  <a>
                    <xsl:attribute name="href">
                      <xsl:value-of select="link" />
                    </xsl:attribute>
                    <xsl:value-of select="title" />
                  </a>
                </h2>
                <p class="entry-desc"><xsl:value-of select="description" /></p>
              </li>
            </xsl:for-each>
          </ul>

          <footer class="footer">
            <span>zhou — Keep it simple, keep it real.</span>
            <a>
              <xsl:attribute name="href">
                <xsl:value-of select="/rss/channel/link" />
              </xsl:attribute>
              <xsl:value-of select="/rss/channel/link" />
            </a>
          </footer>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
