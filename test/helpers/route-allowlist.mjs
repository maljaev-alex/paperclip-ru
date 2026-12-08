// Exact product names and technical identifiers observed in the official UI.
// Operator sentences and unknown human-facing labels remain audit failures.
const brands = new Set(['Paperclip', 'Codex', 'Codex CLI', 'ChatGPT', 'Claude', 'Claude Code', 'Cursor', 'Cursor Cloud', 'Gemini CLI', 'GitHub Copilot', 'Grok Build', 'Grok Bot', 'Hermes Gateway', 'Hermes', 'HTTP', 'HTTPS', 'Kimi Code', 'Muse', 'OpenAI Dot', 'OpenClaw Gateway', 'OpenCode', 'Pi', 'Smoke Lab', 'JSON', 'Markdown', 'API', 'CLI', 'MCP', 'URL', 'UUID', 'USD', 'UTC', 'GitHub', 'OpenAI', 'Anthropic', 'Google', 'OAuth', 'ACP', 'ACPX', 'Docker', 'Node.js']);
const ids = new Set(['acpx_local', 'claude_local', 'codex_local', 'cursor', 'cursor_cloud', 'gemini_local', 'grok_local', 'hermes_gateway', 'hermes_local', 'http', 'kimi_local', 'openclaw_gateway', 'opencode_local', 'pi_local']);
const files = new Set(['AGENTS.md', '.paperclip.yaml', 'COMPANY.md', 'README.md', 'org-chart.png']);
const searches = new Set(['status:todo', 'status:blocked', 'assignee:me', 'is:open', 'is:closed', 'project:"Paperclip App"']);
const integrations = new Set(['Zapier', 'Slack', 'Notion', 'Linear', 'Google Sheets', 'Context7',
  // Provider names exposed by the official September connector gallery.
  'Airtable', 'Asana', 'Box', 'ClickHouse', 'Cloudflare', 'Cloudinary', 'Gmail',
  'Google Calendar', 'Google Chat', 'Google Docs', 'Google Drive', 'Google People',
  'Google Slides', 'Google Workspace Search', 'Google Workspace', 'Grok', 'Hugging Face',
  'Jira', 'Mem0', 'Miro', 'Mixpanel', 'Netlify', 'OpenRouter', 'PagerDuty', 'PostHog',
  'Postman', 'Resend', 'Sentry', 'Shopify', 'Stripe', 'Supabase', 'Todoist', 'Webflow', 'Wix',
  'AgentMail', 'Composio', 'Microsoft Teams', 'Telegram', 'Discord', 'Photon', 'Photon Cloud', 'iMessage Photon', 'Apple Messages', 'Vercel Connect', 'Honeycomb',
  'Railway', 'You.com', 'Arcade', 'Executor', 'Composio Connect',
  'Browser Use Cloud', 'Fireflies', 'Neon', 'GitHub Code Review Bot', 'Zep', 'Supermemory', 'Cognee', 'Honcho',
  'Amazon Bedrock', 'Bitly', 'Braintrust', 'Calendly', 'Daytona', 'Enterpret', 'Exa', 'Firecrawl', 'Google Gemini', 'GSC Wizard']);
// These official catalogue names include words that could be untranslated
// operator text elsewhere. Check the actual list item before accepting them.
const catalogTerms = new Map([
  ['Amazon Bedrock', ['Amazon Bedrock', 'Bedrock']],
  ['Chat Completions API', ['Chat Completions API']],
  ['Messages API', ['Messages API']],
  ['Responses API', ['Responses API', 'Emissary']],
  ['Ditto', ['Ditto']],
  ['Gauge', ['Gauge']],
  ['Google Workspace', ['Gmail', 'Drive', 'Docs', 'Sheets', 'Slides', 'Calendar']],
  ['Make', ['Make']],
  ['Parallel Search', ['Parallel Search', 'Parallel']],
]);
// Provider slugs and exact names from the official app definitions and
// aggregator catalog. These terms only apply to matching Marketplace cards.
const marketplaceProducts = new Map([
  ['0codekit', '0CodeKit'], ['1password', '1Password'], ['21risk', '21risk'], ['2chat', '2chat'],
  ['44api', '44API'], ['7shifts', '7shifts'], ['ably', 'Ably'], ['abstract', 'Abstract'],
  ['abuselpdb', 'AbuseIPDB'], ['agility-cms', 'Agility CMS'], ['ahrefs', 'Ahrefs'],
  ['algolia', 'Algolia'], ['amplitude', 'Amplitude'], ['anchor-browser', 'Anchor Browser'],
  ['android-texter', 'Android Texter'], ['anthropic', 'Anthropic (Claude)'],
  ['antigravity', 'Antigravity'], ['api-bible', 'API.Bible'], ['api-labz', 'API Labz'],
  ['api-ninjas', 'API Ninjas'], ['api-sports', 'API-Sports'], ['api2pdf', 'API2PDF'],
  ['apiflash', 'Apiflash'], ['apiframe', 'Apiframe'], ['apify', 'Apify'], ['apilio', 'Apilio'],
  ['apiverve', 'Apiverve'], ['arcade-engine-api', 'Arcade Engine'], ['asin-data-api', 'ASIN Data'],
  ['audioscrape-mcp', 'Audioscrape'], ['aws', 'AWS'], ['aws-marketplace-mcp', 'AWS Marketplace'],
  ['azure-monitor-activity-log', 'Azure Monitor Activity Log'], ['baremetrics', 'Baremetrics'],
  ['bedrock', 'Amazon Bedrock'], ['bitbucket', 'Bitbucket'], ['brightdata', 'Bright Data'], ['browser-tool', 'Browser Tool'],
  ['browser-use', 'Browser Use'], ['browseract', 'BrowserAct'], ['browserbase-mcp', 'Browserbase'],
  ['browserless', 'Browserless'], ['bsc-designer', 'BSC Designer'], ['btcpay-server', 'BTCPay Server'],
  ['bug-recorder', 'Bug Recorder'], ['bugbug', 'Bugbug'], ['bugherd', 'Bugherd'], ['bugsnag', 'Bugsnag'],
  ['buildkite', 'Buildkite'], ['canva', 'Canva'], ['cashfree-payments-mcp', 'Cashfree Payments'],
  ['chat-completions-api', 'Chat Completions API'], ['circleback', 'Circleback'],
  ['circleci', 'CircleCI'], ['cloud-pdf', 'CloudPDF'], ['cloudcart', 'Cloudcart'],
  ['cloudconvert', 'CloudConvert'], ['cloudflare-api-key', 'Cloudflare Api Key'],
  ['cloudflare-browser-rendering', 'Cloudflare Browser Rendering'], ['cloudlayer', 'Cloudlayer'],
  ['cloudpress', 'Cloudpress'], ['coinbase', 'Coinbase'], ['coinbase-wallet-mcp', 'Coinbase Wallet'],
  ['coingecko', 'CoinGecko'], ['coinmarketcal', 'CoinMarketCal'], ['coinmarketcap', 'CoinMarketCap'],
  ['ditto', 'Ditto'], ['gauge', 'Gauge'], ['make', 'Make'], ['messages-api', 'Messages API'],
  ['parallel-search', 'Parallel Search'], ['speko', 'Speko'], ['supabase', 'Supabase'], ['superagent', 'Superagent'],
  ['tailscale', 'Tailscale'], ['tavily', 'Tavily'], ['unikraft', 'Unikraft'], ['vercel', 'Vercel'],
  ['windsor-ai', 'Windsor.ai'],
]);
// Product and technical terms in the official descriptions of specific cards.
const marketplaceDescriptionTerms = new Map([
  ['antigravity', ['Gemini']],
  ['supabase', ['Edge Functions']],
  ['unikraft', ['Unikraft Cloud']],
  ['windsor-ai', ['CRM']],
]);
const upstreamSkills = new Set(['paperclip', 'paperclip-board', 'paperclip-converting-plans-to-tasks', 'paperclip-create-agent', 'para-memory-files', 'paperclipai/paperclip/paperclip', 'paperclipai', 'agentmail', 'first-task', 'slack']);
// This is the shipped skill's description, consumed by agents as content.
// Preserve its bytes and accept it only in the observed skill-card surfaces.
const firstTaskDescription = "Guide the user's first Paperclip task when its description invokes /first-task. Interpret the opening answer, clarify their goal, propose a plan or a single task, and wait for approval before hiring agents or executing approved work.";
const bundledSkillDescriptions = new Map([
  ['complain', 'Autonomously yeet a brief, unstructured complaint about agent tooling or doing agent work. Preserve the raw voice. Submit proactively without permission, preview, or announcement, then continue the primary task.'],
  ['suggestion-box', 'Quietly suggest a concrete improvement after observing material, generalizable friction in agent work. Submit proactively without permission, preview, or announcement, then continue the primary task.'],
  ['paperclip-board', 'Manage a Paperclip company as a board member via chat. Use when the user wants onboarding, company or agent management, approvals, task monitoring, cost oversight, work product review, or help finding things in the Paperclip web UI.'],
  ['paperclip-lite', 'Coordinate on Paperclip channels, queues, and tasks using the `pc` CLI without raw curl boilerplate. Use for external coding agents (Claude Code, Codex, OpenCode, Gemini) reading threads, posting updates, claiming pooled tasks, renewing/completing fenced leases, and waiting on events.'],
]);
const upstreamContentNames = new Set(['Reflection Coach', 'Summarizer', 'Refresh stale summary slots',
  'Review recent agent trajectories for coaching proposals']);

// Icon picker entries. The `title` is the design-system icon name, not a
// caption: translating it would break the mapping the picker shows.
const iconNames = new Set(['atom', 'bot', 'box', 'boxes', 'brain', 'briefcase', 'bug', 'circuit-board', 'cog',
  'compass', 'cpu', 'crown', 'database', 'eye', 'file-code', 'fingerprint', 'flame', 'gem', 'git-branch', 'globe',
  'hammer', 'heart', 'hexagon', 'lightbulb', 'layers', 'lock', 'message-square', 'microscope', 'pentagon', 'puzzle',
  'radar', 'rocket', 'shield', 'sparkles', 'swords', 'telescope', 'terminal', 'wand', 'wrench', 'zap']);

// Model catalogue entries: vendor identifiers and their display names.
const modelIds = /^(?:gpt-[\w.-]+|o\d(?:-\w+)?|claude-[\w.-]+|codex-[\w.-]+)$/;
const modelNames = new Set(['Claude Fable 5', 'Claude Haiku 4.5', 'Claude Mythos 5', 'Claude Opus 4.6',
  'Claude Opus 4.7', 'Claude Opus 4.8', 'Claude Opus 5', 'Claude Sonnet 4.5', 'Claude Sonnet 4.6', 'Claude Sonnet 5',
  'Codex Mini']);
// Reasoning-effort value of the Codex adapter, sent verbatim to the provider.
const modelParams = new Set(['xhigh']);

// Syntax-highlighting languages of the code viewer: each entry is the language
// identifier the editor expects, so it stays in its canonical spelling.
const languages = new Set(['Bash', 'CSS', 'Go', 'HTML', 'JavaScript', 'JavaScript (JSX)', 'Python', 'Rust', 'SQL',
  'Shell', 'Text', 'TypeScript', 'TypeScript (TSX)', 'YAML']);

// Established latin role abbreviations used as-is in Russian job titles.
const roleAbbreviations = new Set(['CEO', 'CTO', 'CMO', 'CFO', 'PM', 'QA', 'DevOps']);

// Third-party secret stores, shown by product name.
const secretStores = new Set(['AWS Secrets Manager', 'GCP Secret Manager', 'HashiCorp Vault']);

// Column keys of the task list, rendered as a machine field list.
const fieldKeyLists = new Set(['status, id, updated']);

// Latin abbreviations that stay latin in Russian operator text.
const abbreviations = new Set(['ID']);
// Raw actions observed in the AuditFeed on disposable official installations.
// The operator-facing action next to the actor is audited independently.
const auditEventCodes = new Set([
  'mcp.connection_authorized', 'mcp.connection_revoked', 'agent.identity.created', 'primary_agent.initialized',
  'issue.document_created', 'issue.created', 'issue.read_marked', 'issue.conversation_opened',
  'company.updated', 'company.created', 'project.created', 'agent.paused', 'agent.created', 'budget.policy_upserted',
  'project.updated', 'agent.updated', 'issue.updated', 'workspace_preferences.updated',
]);

export function classifyEnglish(candidate, { companyPrefixes = [], userValues = [], assistantClientNames = [], activityActors = [] } = {}) {
  const value = candidate.value;
  const route = candidate.route || '';
  const classes = (typeof candidate.className === 'string' ? candidate.className : '').split(/\s+/);
  const hasClasses = (...tokens) => tokens.every(token => classes.includes(token));
  const companySkills = /^\/[^/]+\/skills(?:\/studio)?\/?$/.test(route);
  const skillStudio = /^\/[^/]+\/skills\/studio\/?$/.test(route);
  const agentSkills = /^\/[^/]+\/agents\/[^/]+\/skills\/?$/.test(route);
  const agentDashboard = /^\/[^/]+\/agents\/[^/]+\/(?:dashboard|overview)\/?$/.test(route);
  if (value === 'Google Antigravity' && candidate.surface === true && !candidate.attribute && candidate.tag === 'SPAN'
      && candidate.context === 'adapter-option-name' && candidate.adapterKey === 'antigravity_runtime'
      && /^\/[^/]+\/agents\/[^/]+\/(?:configuration|runtime)\/?$/.test(route)) return 'adapter-product-name';
  if (/^\/[^/]+\/company\/settings\/connections\/?$/.test(route)) {
    if ((value === 'GPT-6 Luna' || value === 'Jev 1.13') && candidate.tag === 'SPAN' && !candidate.attribute
      && hasClasses('mt-1', 'block', 'text-xs', 'text-muted-foreground')) return 'decision-model-display-name';
    if (value === 'xAI' && (
      candidate.tag === 'SPAN' && !candidate.attribute && hasClasses('block', 'font-medium', 'text-foreground')
      || candidate.tag === 'BUTTON' && candidate.attribute === 'aria-label' && hasClasses('flex', 'w-full', 'rounded-lg', 'border-border'))) return 'fast-response-provider-name';
  }
  const catalog = /^\/[^/]+\/apps(?:\/connections)?\/?$/.test(route) && /^[a-z0-9][a-z0-9-]*$/.test(candidate.appSlug || '');
  const appTerms = catalog ? catalogTerms.get(candidate.appName) : undefined;
  if (appTerms && candidate.context === 'app-catalog-heading' && candidate.tag === 'H2' && !candidate.attribute
      && value === candidate.appName) return 'catalog-product-name';
  const marketRoute = /^\/[^/]+\/apps(?:\/(?:connections|browse|(?:category|plugin)\/[a-z0-9-]+))?\/?$/.test(route);
  const marketProduct = marketRoute ? marketplaceProducts.get(candidate.appSlug) : undefined;
  const marketName = marketProduct === candidate.appName ? marketProduct : undefined;
  if (marketName && candidate.context === 'app-marketplace-name' && candidate.tag === 'BUTTON'
      && (!candidate.attribute || candidate.attribute === 'title') && value === marketName) return 'catalog-product-name';
  if (bundledSkillDescriptions.has(value)) {
    if (candidate.attribute) return null;
    if (companySkills && candidate.tag === 'DIV' && hasClasses('truncate', 'font-mono', 'font-medium', 'text-foreground')
      || agentSkills && candidate.tag === 'SPAN' && hasClasses('truncate', 'font-medium', 'text-foreground')
      || agentDashboard && candidate.context === 'assigned-skill-badge' && candidate.tag === 'SPAN'
        && (hasClasses('rounded-full', 'bg-secondary', 'text-secondary-foreground')
          || hasClasses('rounded-md', 'bg-(--agent-detail-tile-chip)', 'text-muted-foreground'))
      || skillStudio && candidate.context === 'skill-studio-landing-name' && candidate.tag === 'SPAN' && hasClasses('truncate', 'text-sm', 'font-medium')
      || /^\/[^/]+\/skills\/studio(?:\/new)?\/?$/.test(route) && candidate.context === 'skill-picker-identifier' && candidate.tag === 'SPAN' && hasClasses('truncate')) {
      return 'upstream-skill-identifier';
    }
    return null;
  }
  if ((companySkills || agentSkills) && candidate.context === 'skill-summary' && candidate.tag === 'P' && !candidate.attribute
    && bundledSkillDescriptions.get(candidate.skillId) === value) return 'upstream-skill-description';
  if (agentSkills && candidate.tag === 'BUTTON' && candidate.attribute === 'aria-label' && hasClasses('rounded-full', 'border-2')
    && /^(?:Включить|Отключить) (?:complain|suggestion-box|paperclip-lite)$/.test(value)) return 'translated-skill-toggle';
  if (agentDashboard && candidate.context === 'agent-identity-key' && candidate.tag === 'SPAN' && !candidate.attribute
    && hasClasses('font-mono', 'text-sm') && /^sha256:[A-Za-z0-9_-]{12}…?$/.test(value)) return 'public-key-fingerprint';
  if (candidate.context === 'assistant-client-name' && assistantClientNames.includes(value)) return 'seeded-assistant-client-name';
  if (candidate.context === 'activity-actor-name') {
    return /^\/[^/]+\/dashboard\/?$/.test(candidate.route || '') && candidate.tag === 'SPAN' && !candidate.attribute
      && activityActors.some(actor => actor.label === value) ? 'api-activity-actor-name' : null;
  }
  if (candidate.context === 'activity-actor-title') {
    const prefix = `${candidate.actorName} `;
    if (/^\/[^/]+\/dashboard\/?$/.test(candidate.route || '') && candidate.tag === 'SPAN' && candidate.attribute === 'title'
        && activityActors.some(actor => actor.label === candidate.actorName) && value.startsWith(prefix)) {
      const action = value.slice(prefix.length);
      // Only the name is data. The remaining action must still pass the
      // language audit, independently of every seeded user/account name.
      if (/[\u0400-\u04ff]/.test(action) && classifyEnglish({ value: action })) return 'api-activity-actor-with-translated-action';
    }
    return null;
  }
  if (/^\/[^/]+\/activity\/?$/.test(route) && candidate.tag === 'SPAN' && !candidate.attribute) {
    if (candidate.context === 'audit-event-code' && auditEventCodes.has(value)
      && hasClasses('font-mono', 'text-(length:--text-micro)', 'opacity-70')) return 'audit-event-code';
    if (value === 'user_preference' && candidate.context === 'audit-entity-type'
      && hasClasses('text-muted-foreground')) return 'audit-entity-type';
  }
  if (value === 'Tailscale' && /^\/[^/]+\/apps\/tailscale\/?$/.test(route)
      && ['H1', 'SPAN'].includes(candidate.tag) && (!candidate.attribute || candidate.attribute === 'aria-label' || candidate.attribute === 'title')) {
    return 'integration-product-name';
  }
  if (/[\u0400-\u04ff]/.test(value)) {
    // A translated sentence may contain a brand or a filename, but arbitrary
    // English fragments in the same sentence must still fail the audit.
    let remainder = value
      .replace(/[A-Za-z]:\\[^\r\n]+/g, '')
      .replace(/\/(?:[^\s/]+\/)+[^\s]*/g, '');
    const allowed = [...brands, ...ids, ...files, ...searches, ...integrations, ...upstreamSkills, ...upstreamContentNames, ...userValues,
      ...modelNames, ...secretStores,
      'Enter', 'Alt', 'Shift+Enter', 'Command/Ctrl+Enter', 'Chrome', 'Claude Desktop', 'Paperclip Labs', 'CSV', 'README', 'markdown', 'gzip', 'zip',
      'EE', 'KEY', 'GH_TOKEN', 'PAPERCLIP_*', '--verbose', '--foo=bar', 'pnpm dev:once', 'ASD-STE100', 'Summarizer', 'production', 'PARA',
      // Latin fragments that stay literal inside an otherwise translated
      // sentence: an identifier label, the package manager name and the
      // adapter contract symbol.
      'ID', 'npm', 'createAdapter', 'default', 'SSH', 'Rust', 'Runner', 'app-server', 'PAP-1009', 'paperclip_connection',
      'Postgres', 'SQL', 'LAN', 'VPN', 'HEX', 'slug',
      'Drive', 'Calendar', 'Chat', 'Authorization', 'Pro',
      'AWS', 'Copilot', 'Meta Muse', 'Git', 'Google Search Console', 'Bing Webmaster',
      'Cmd/Ctrl', 'project', 'workspaces-overview', 'project-workspace', 'reflection-coach', 'summarize-status',
      'Tailscale', 'PR', '$NAME', 'MCP Tasks', 'Google Antigravity', '/swarm'];
    if (appTerms && candidate.context === 'app-catalog-chrome') allowed.push(...appTerms);
    if (marketName && candidate.context === 'app-marketplace-chrome') {
      allowed.push(marketName);
      if (candidate.tag === 'P' && !candidate.attribute && hasClasses('line-clamp-2', 'text-muted-foreground')) {
        allowed.push(...(catalogTerms.get(marketName) || []), ...(marketplaceDescriptionTerms.get(candidate.appSlug) || []));
      }
    }
    if (/^\/[^/]+\/company\/settings\/instance\/experimental\/?$/.test(route)) allowed.push('Dot', 'Cloud', 'GPT-6 Luna', 'CI');
    if (candidate.tag === 'TIME' && ['aria-label', 'title'].includes(candidate.attribute)) {
      remainder = remainder.replace(/\b(?:GMT|UTC)[+-]\d{1,2}(?::\d{2})?$/, '');
    }
    for (const token of allowed.sort((a, b) => b.length - a.length)) {
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      remainder = remainder.replace(new RegExp(`(?<![A-Za-z0-9_])${escaped}(?![A-Za-z0-9_])`, 'g'), '');
    }
    for (const prefix of companyPrefixes) remainder = remainder.replace(new RegExp(`\\b${prefix}(?:-(?:D-)?\\d+)?\\b`, 'g'), '');
    // Hex colour codes are values, not words.
    remainder = remainder.replace(/#[0-9a-fA-F]{3,8}\b/g, '');
    return /[A-Za-z]{2}/.test(remainder) ? null : 'translated-text-with-known-name';
  }
  if (brands.has(value)) return 'product-or-format-name';
  if (integrations.has(value)) return 'integration-product-name';
  if (upstreamSkills.has(value)) return 'upstream-skill-identifier';
  if (value === firstTaskDescription && candidate.tag === 'P'
      && /(?:line-clamp-2|truncate)/.test(candidate.className || '')
      && /text-muted-foreground/.test(candidate.className || '')) return 'upstream-skill-description';
  if (upstreamContentNames.has(value)) return 'upstream-seeded-content';
  if ([...upstreamContentNames].some((name) => value === `- ${name}`)) return 'upstream-seeded-content';
  if (value === 'Enter') return 'keyboard-key-name';
  if (ids.has(value)) return 'adapter-identifier';
  if (files.has(value)) return 'filename';
  if (value === 'rev') return 'revision-label';
  if (/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(value)) return 'technical-slug';
  if (/^[A-Za-z]:\\/.test(value) || /^\/(?:[^/]+\/)+/.test(value)) return 'filesystem-path';
  if (searches.has(value)) return 'search-syntax';
  if (abbreviations.has(value)) return 'latin-abbreviation-kept-in-russian';
  if (iconNames.has(value)) return 'icon-identifier';
  if (/^[0-9a-f]{8}$/.test(value) && /(?:^|\s)font-mono(?:\s|$)/.test(candidate.className || '')) return 'short-revision-identifier';
  if (modelIds.test(value)) return 'model-identifier';
  if (modelNames.has(value)) return 'model-display-name';
  if (modelParams.has(value)) return 'model-parameter-value';
  if (languages.has(value)) return 'syntax-language-identifier';
  if (roleAbbreviations.has(value)) return 'role-abbreviation';
  if (secretStores.has(value)) return 'secret-store-product-name';
  if (fieldKeyLists.has(value)) return 'machine-field-key-list';
  // "Paperclip v" is the brand followed by the version in a sibling node.
  if (value === 'Paperclip v') return 'product-name-and-version';
  if (candidate.attribute === 'placeholder' && ['claude', 'codex', '/absolute/path/to/AGENTS.md', 'https://github.com/owner/repo/tree/main/company', 'https://example.com/actions', 'npx -y @acme/mcp-tool', '@paperclipai/plugin-example', 'my-paperclip-adapter'].includes(value)) return 'command-or-path-example';
  if (candidate.attribute === 'placeholder' && value === '{\n  "mcpServers": {\n    "github": {\n      "command": "npx -y @modelcontextprotocol/server-github",\n      "env": { "GITHUB_TOKEN": "ghp_..." }\n    }\n  }\n}') return 'literal-mcp-configuration-example';
  if (/^local@paperclip\.local$/.test(value)) return 'built-in-local-account';
  // The avatar tooltip is an account display name. Preserve it just like an
  // agent named "Settings"; the adjacent board-role chrome is translated.
  if (value === 'Board' && candidate.attribute === 'title' && /inline-flex.*font-medium/.test(candidate.className || '')) return 'built-in-local-board-identity';
  if (value === 'BO' && /rounded-full/.test(candidate.className || '')) return 'board-avatar-initials';
  if (/^[A-Z]{2}$/.test(value) && /rounded-full|avatar/.test(candidate.className || '')) return 'avatar-initials';
  if (companyPrefixes.includes(value) || companyPrefixes.some((prefix) => new RegExp(`^${prefix}-(?:D-)?\\d+$`).test(value))) return 'company-or-issue-identifier';
  if (userValues.includes(value)) return 'seeded-user-content';
  return null;
}
