import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const warnings = [];
let knowledgePosts = null;

function fail(message) {
  errors.push(message);
}

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function balancedEnd(source, openIndex, openChar, closeChar) {
  let depth = 0;
  let state = 'code';
  let quote = '';
  let escaped = false;

  for (let i = openIndex; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (state === 'line-comment') {
      if (ch === '\n') state = 'code';
      continue;
    }
    if (state === 'block-comment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 1;
      }
      continue;
    }
    if (state === 'string') {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === quote) state = 'code';
      continue;
    }

    if (ch === '/' && next === '/') {
      state = 'line-comment';
      i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      state = 'block-comment';
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '\u0060') {
      state = 'string';
      quote = ch;
      escaped = false;
      continue;
    }
    if (ch === openChar) depth += 1;
    if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  throw new Error('Unbalanced ' + openChar + closeChar + ' block.');
}

function readArrayDeclaration(source, name) {
  const declaration = 'const ' + name + ' =';
  const declarationIndex = source.indexOf(declaration);
  if (declarationIndex < 0) return null;
  const openIndex = source.indexOf('[', declarationIndex + declaration.length);
  if (openIndex < 0) throw new Error('Array opening bracket not found for ' + name);
  const endIndex = balancedEnd(source, openIndex, '[', ']');
  const expression = source.slice(openIndex, endIndex + 1);
  return Function('"use strict"; return (' + expression + ');')();
}

function normalizeTitle(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function checkUnique(items, keyFn, label, file) {
  const seen = new Set();
  for (const item of items) {
    const value = keyFn(item);
    if (!value) continue;
    if (seen.has(value)) fail(file + ': duplicate ' + label + ' "' + value + '".');
    seen.add(value);
  }
}

function validateScripts(html, file) {
  const scriptPattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  let count = 0;

  while ((match = scriptPattern.exec(html)) !== null) {
    const attrs = match[1] || '';
    const body = match[2] || '';
    if (/\bsrc\s*=/.test(attrs)) continue;
    if (/application\/ld\+json/i.test(attrs)) {
      try {
        JSON.parse(body);
      } catch (error) {
        fail(file + ': invalid JSON-LD: ' + error.message);
      }
      continue;
    }
    if (!body.trim()) continue;
    count += 1;
    try {
      new Function(body);
    } catch (error) {
      fail(file + ': inline JavaScript syntax error: ' + error.message);
    }
  }
  return count;
}

function validateArticleFile(file) {
  const html = fs.readFileSync(file, 'utf8');
  const relative = path.relative(root, file).split(path.sep).join('/');
  const slug = path.basename(path.dirname(file));
  const pageUrl = 'https://mrlumpickleball.com/bai-viet/' + slug + '/';
  const inlineScriptCount = validateScripts(html, relative);

  for (const variable of ['twitterTitle', 'twitterDescription']) {
    const reference = html.indexOf('if (' + variable + ')');
    const declaration = html.search(new RegExp('\\b(?:const|let|var)\\s+' + variable + '\\s*='));
    if (reference >= 0 && (declaration < 0 || declaration > reference)) {
      fail(relative + ': ' + variable + ' is used before it is declared; article rendering would stop at runtime.');
    }
  }

  let records;
  try {
    records = readArrayDeclaration(html, 'singlePostsData');
  } catch (error) {
    fail(relative + ': cannot parse singlePostsData: ' + error.message);
    return;
  }
  if (!Array.isArray(records)) {
    fail(relative + ': singlePostsData is missing or is not an array.');
    return;
  }

  checkUnique(records, (item) => String(item.id ?? ''), 'ID', relative);
  checkUnique(records, (item) => String(item.slug || '').replace(/^\/+|\/+$/g, '').toLowerCase(), 'slug', relative);
  checkUnique(records, (item) => normalizeTitle(item.title), 'title', relative);

  const current = records.filter((item) =>
    String(item.slug || '').replace(/^\/+|\/+$/g, '').toLowerCase() === slug
  );
  if (current.length !== 1) {
    fail(relative + ': expected exactly one current article record for "' + slug + '", found ' + current.length + '.');
    return;
  }

  const post = current[0];

  let relatedCatalog;
  try {
    relatedCatalog = readArrayDeclaration(html, 'relatedSourcePosts');
  } catch (error) {
    fail(relative + ': cannot parse relatedSourcePosts: ' + error.message);
  }
  if (!Array.isArray(relatedCatalog)) {
    fail(relative + ': shared related-article catalog is missing.');
  } else {
    if (!knowledgePosts || relatedCatalog.length !== knowledgePosts.length) {
      fail(relative + ': related-article catalog must contain every knowledge-listing record.');
    }
    checkUnique(relatedCatalog, (item) => String(item.slug || '').split('/').filter(Boolean).join('/').toLowerCase(), 'related article slug', relative);
    checkUnique(relatedCatalog, (item) => normalizeTitle(item.title), 'related article title', relative);
    for (const listedPost of (knowledgePosts || [])) {
      const matches = relatedCatalog.filter((item) => item.slug === listedPost.slug);
      if (matches.length !== 1 || matches[0].title !== listedPost.title) {
        fail(relative + ': related-article catalog is missing or mismatches "' + listedPost.slug + '".');
      }
    }
  }
  const relatedStart = html.indexOf("const relatedGrid = document.getElementById('related-posts-grid');");
  const relatedEnd = html.indexOf('// Reset & Render Sidebar Practical Checklist', relatedStart);
  const relatedBlock = relatedStart >= 0 && relatedEnd > relatedStart ? html.slice(relatedStart, relatedEnd) : '';
  if (!relatedBlock.includes('relatedSourcePosts.filter(') || relatedBlock.includes('singlePostsData.filter(')) {
    fail(relative + ': related cards must use the complete shared catalog, not the page-local article array.');
  }
  if (!html.includes('XEM TẤT CẢ BÀI VIẾT')) {
    fail(relative + ': related-section link label is stale.');
  }

  if (knowledgePosts) {
    const listed = knowledgePosts.filter((item) => item.slug === slug);
    if (listed.length !== 1) {
      fail(relative + ': expected exactly one matching entry in kien-thuc.html, found ' + listed.length + '.');
    } else {
      if (listed[0].id !== post.id) fail(relative + ': article ID does not match its knowledge-listing record.');
      if (listed[0].title !== post.title) fail(relative + ': article title does not match its knowledge-listing record.');
      if (listed[0].readTime !== post.readTime) fail(relative + ': reading time does not match its knowledge-listing record.');
      if (post.visualImage && listed[0].coverImage && post.visualImage !== listed[0].coverImage) {
        fail(relative + ': feature image and knowledge thumbnail do not match.');
      }
    }
  }
  if (!post.title || !post.seoTitle || !post.seoDescription) {
    fail(relative + ': current article is missing title, seoTitle, or seoDescription.');
  }
  if (!Array.isArray(post.sections) || post.sections.length === 0) {
    fail(relative + ': current article has no sections array.');
  } else {
    post.sections.forEach((section, index) => {
      if (!section.heading || !Array.isArray(section.paragraphs) || section.paragraphs.length === 0) {
        fail(relative + ': section ' + (index + 1) + ' is missing a heading or paragraphs.');
      }
    });
  }
  if (!post.diagramType && !post.visualImage) {
    fail(relative + ': current article needs diagramType or visualImage.');
  }
  if (!html.includes('function renderSinglePost') || !html.includes('bodyContainer.innerHTML = post.sections')) {
    fail(relative + ': article content renderer is missing.');
  }
  if (!html.includes('getArticleSvgDiagram(post.diagramType)')) {
    fail(relative + ': feature diagram renderer is missing.');
  }
  if (!html.includes('related-posts-grid') || !(html.includes('seenRelatedSlugs') || html.includes('seenSlugs'))) {
    fail(relative + ': related-article duplicate guard is missing.');
  }
  if (!html.includes('href="' + pageUrl + '"') && !html.includes("href='" + pageUrl + "'")) {
    fail(relative + ': canonical URL does not match page slug.');
  }

  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const sitemapMatches = sitemap.split('<loc>' + pageUrl + '</loc>').length - 1;
  if (sitemapMatches !== 1) {
    fail(relative + ': expected one sitemap entry, found ' + sitemapMatches + '.');
  }

  console.log('PASS article ' + slug + ' | ' + records.length + ' records | ' +
    (post.sections?.length || 0) + ' sections | ' + inlineScriptCount + ' inline scripts checked');
}

const articleRoot = path.join(root, 'bai-viet');
const articleFiles = walk(articleRoot).filter((file) =>
  path.basename(file) === 'index.html' &&
  file.includes(path.sep + 'bai-viet' + path.sep)
);

const knowledgePathForArticleCheck = path.join(root, 'kien-thuc.html');
if (fs.existsSync(knowledgePathForArticleCheck)) {
  try {
    const listingHtml = fs.readFileSync(knowledgePathForArticleCheck, 'utf8');
    knowledgePosts = readArrayDeclaration(listingHtml, 'blogPosts');
  } catch (error) {
    fail('kien-thuc.html: cannot load blogPosts for article cross-check: ' + error.message);
  }
}

for (const file of articleFiles) validateArticleFile(file);

const legacyPagePath = path.join(root, 'bai-viet.html');
if (fs.existsSync(legacyPagePath)) {
  const html = fs.readFileSync(legacyPagePath, 'utf8');
  validateScripts(html, 'bai-viet.html');
  try {
    const records = readArrayDeclaration(html, 'singlePostsData');
    if (!Array.isArray(records)) fail('bai-viet.html: singlePostsData is missing or not an array.');
    else {
      checkUnique(records, (item) => String(item.id ?? ''), 'legacy article ID', 'bai-viet.html');
      checkUnique(records, (item) => String(item.slug || '').toLowerCase(), 'legacy article slug', 'bai-viet.html');
      checkUnique(records, (item) => normalizeTitle(item.title), 'legacy article title', 'bai-viet.html');
    }
  } catch (error) {
    fail('bai-viet.html: cannot parse singlePostsData: ' + error.message);
  }
}

const knowledgePath = path.join(root, 'kien-thuc.html');
if (fs.existsSync(knowledgePath)) {
  const html = fs.readFileSync(knowledgePath, 'utf8');
  validateScripts(html, 'kien-thuc.html');
  try {
    const posts = readArrayDeclaration(html, 'blogPosts');
    if (!Array.isArray(posts)) fail('kien-thuc.html: blogPosts is missing or not an array.');
    else {
      knowledgePosts = posts;
      for (const [index, item] of posts.entries()) {
        if (item.id == null || !item.slug || !item.title || !item.category || !item.excerpt) {
          fail('kien-thuc.html: blog record ' + (index + 1) + ' is missing id, slug, title, category, or excerpt.');
        }
      }
      if (posts.length !== articleFiles.length) {
        fail('kien-thuc.html: listing has ' + posts.length + ' entries but bai-viet contains ' + articleFiles.length + ' article pages.');
      }
      checkUnique(posts, (item) => String(item.id ?? ''), 'blog post ID', 'kien-thuc.html');
      checkUnique(posts, (item) => String(item.slug || '').toLowerCase(), 'blog post slug', 'kien-thuc.html');
      checkUnique(posts, (item) => normalizeTitle(item.title), 'blog post title', 'kien-thuc.html');
      console.log('PASS knowledge listing | ' + posts.length + ' blog records');
    }
  } catch (error) {
    fail('kien-thuc.html: cannot parse blogPosts: ' + error.message);
  }
}

if (errors.length) {
  console.error('\nARTICLE VALIDATION FAILED');
  for (const error of errors) console.error('- ' + error);
  process.exitCode = 1;
} else {
  console.log('\nARTICLE VALIDATION PASSED');
}
