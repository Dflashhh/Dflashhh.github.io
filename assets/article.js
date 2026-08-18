function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderInline(value) {
  const links = [];
  const withLinkTokens = value.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, href) => {
    const token = `@@ARTICLE_LINK_${links.length}@@`;
    links.push({ token, label, href });
    return token;
  });
  let rendered = escapeHtml(withLinkTokens)
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
  links.forEach(({ token, label, href }) => {
    rendered = rendered.replace(token, `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">${escapeHtml(label)}</a>`);
  });
  return rendered;
}

function slugify(value, index) {
  const slug = value
    .replace(/[\s/：:，,。？！?！、（）()]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 42);
  return slug || `section-${index}`;
}

function extractEmbeds(line) {
  const embeds = [];
  const pattern = /!\[\[([^\]|]+?\.(?:png|jpe?g|webp|gif|mp4|webm))(?:\|[^\]]+)?\]\]|!\[\[([^\]]+?\.(?:png|jpe?g|webp|gif|mp4|webm))\]?/gi;
  let match;
  while ((match = pattern.exec(line))) {
    embeds.push({ name: (match[1] || match[2]).trim(), start: match.index, end: pattern.lastIndex });
  }
  return embeds;
}

const knownMissingImages = new Set([
  "Pasted image 20260720161853.png",
  "Pasted image 20260722190250.png",
  "Pasted image 20260722194441.png"
]);

function figureHtml(name, assetRoot, alt = "") {
  if (knownMissingImages.has(name)) {
    return `<div class="image-placeholder" role="img" aria-label="图片待补">图片待补<br /><small>${escapeHtml(name)}</small></div>`;
  }
  const src = `${assetRoot}${encodeURIComponent(name)}?v=20260817-media-sync`;
  if (/\.(?:mp4|webm)$/i.test(name)) {
    return `<figure class="article-video"><video src="${src}" controls preload="metadata" playsinline aria-label="项目演示视频：${escapeHtml(name)}"></video><figcaption>${escapeHtml(name)}</figcaption></figure>`;
  }
  const caption = alt || name;
  return `<figure class="article-image"><img src="${src}" alt="${escapeHtml(caption)}" loading="lazy" /><figcaption>${escapeHtml(caption)}</figcaption></figure>`;
}

function renderMarkdown(markdown, assetRoot, options = {}) {
  let normalized = markdown.replace(/\r\n?/g, "\n");
  if (normalized.startsWith("---\n")) {
    const frontmatterEnd = normalized.indexOf("\n---\n", 4);
    if (frontmatterEnd !== -1) normalized = normalized.slice(frontmatterEnd + 5);
  }
  const lines = normalized.split("\n");
  const output = [];
  const headings = [];
  let paragraph = [];

  function flushParagraph() {
    const text = paragraph.join(" ").trim();
    if (text) output.push(`<p>${renderInline(text)}</p>`);
    paragraph = [];
  }

  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index];
    const trimmed = raw.trim();

    if (!trimmed) {
      flushParagraph();
      continue;
    }

    if (trimmed === "main.c") {
      flushParagraph();
      const codeLines = [raw];
      while (index + 1 < lines.length) {
        index += 1;
        codeLines.push(lines[index]);
        if (lines[index].includes("Hardware Drivers")) break;
      }
      output.push(`<pre>${escapeHtml(codeLines.join("\n"))}</pre>`);
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s*(.+)$/);
    if (headingMatch) {
      flushParagraph();
      const level = Math.min(5, Math.max(2, headingMatch[1].length));
      const title = headingMatch[2].trim();
      const id = slugify(title, headings.length + 1);
      output.push(`<h${level} id="${escapeHtml(id)}">${renderInline(title)}</h${level}>`);
      if (level <= 4) headings.push({ id, title });
      continue;
    }

    if (/^-{3,}$/.test(trimmed)) {
      flushParagraph();
      output.push("<hr />");
      continue;
    }

    if (trimmed === ":::tip") {
      flushParagraph();
      const calloutLines = [];
      while (index + 1 < lines.length) {
        index += 1;
        if (lines[index].trim() === ":::") break;
        calloutLines.push(lines[index]);
      }
      const callout = renderMarkdown(calloutLines.join("\n"), assetRoot);
      output.push(`<aside class="article-callout"><strong>学习提示</strong>${callout.html}</aside>`);
      continue;
    }

    if (/^[（(]\s*图片\.jpg\s*[）)]$/i.test(trimmed)) {
      flushParagraph();
      if (options.renderImageMarkerAsText) {
        output.push("<p>" + renderInline(trimmed) + "</p>");
      } else {
        output.push('<div class="image-placeholder" role="img" aria-label="图片待补">图片待补<br /><small>原文标记：图片.jpg</small></div>');
      }
      continue;
    }

    const standardImage = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (standardImage) {
      flushParagraph();
      const sourcePath = standardImage[2].trim().replaceAll("\\", "/");
      const name = decodeURIComponent(sourcePath.split("/").pop());
      output.push(figureHtml(name, assetRoot, standardImage[1].trim()));
      continue;
    }

    const embeds = extractEmbeds(raw);
    if (embeds.length) {
      flushParagraph();
      let cursor = 0;
      embeds.forEach((embed) => {
        const before = raw.slice(cursor, embed.start).trim();
        if (before) output.push(`<p>${renderInline(before)}</p>`);
        output.push(figureHtml(embed.name, assetRoot));
        cursor = embed.end;
      });
      const after = raw.slice(cursor).trim();
      if (after) output.push(`<p>${renderInline(after)}</p>`);
      continue;
    }

    const tableDivider = index + 1 < lines.length && /^\|?\s*:?-{3,}/.test(lines[index + 1].trim());
    if (trimmed.includes("|") && tableDivider) {
      flushParagraph();
      const parseCells = (line) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
      const headers = parseCells(trimmed);
      index += 1;
      const rows = [];
      while (index + 1 < lines.length && lines[index + 1].trim().includes("|") && lines[index + 1].trim()) {
        index += 1;
        rows.push(parseCells(lines[index]));
      }
      output.push(`<div class="article-table-wrap"><table><thead><tr>${headers.map((cell) => `<th>${renderInline(cell)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }

    const listMatch = trimmed.match(/^([-*])\s+(.+)$/) || trimmed.match(/^(\d+)\.\s+(.+)$/);
    if (listMatch) {
      flushParagraph();
      const ordered = /^\d/.test(trimmed);
      const items = [];
      while (index < lines.length) {
        const itemLine = lines[index].trim();
        const itemMatch = ordered ? itemLine.match(/^\d+\.\s+(.+)$/) : itemLine.match(/^[-*]\s+(.+)$/);
        if (!itemMatch) {
          index -= 1;
          break;
        }
        items.push(itemMatch[1]);
        index += 1;
      }
      if (index >= lines.length) index = lines.length - 1;
      const tag = ordered ? "ol" : "ul";
      output.push(`<${tag}>${items.map((item) => `<li>${renderInline(item)}</li>`).join("")}</${tag}>`);
      continue;
    }

    if (trimmed.startsWith(">")) {
      flushParagraph();
      const quoteLines = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      index -= 1;
      const quote = renderMarkdown(quoteLines.join("\n"), assetRoot);
      output.push(`<blockquote>${quote.html}</blockquote>`);
      continue;
    }

    paragraph.push(trimmed);
  }

  flushParagraph();
  return { html: output.join("\n"), headings };
}

function renderToc(headings) {
  const toc = document.querySelector("#article-toc");
  if (!toc) return;
  if (!headings.length) {
    toc.hidden = true;
    return;
  }
  toc.innerHTML = `<strong>本篇目录</strong>${headings.map((heading) => `<a href="#${heading.id}">${renderInline(heading.title)}</a>`).join("")}`;
}

async function loadArticle() {
  const article = document.querySelector("#article-content");
  if (!article) return;
  const source = article.dataset.source;
  const assetRoot = article.dataset.assets || "../../assets/projects/";
  try {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const markdown = await response.text();
    const rendered = renderMarkdown(markdown, assetRoot, { renderImageMarkerAsText: article.dataset.imageMarkers === "text" });
    article.innerHTML = rendered.html;
    renderToc(rendered.headings);
    article.querySelectorAll(".article-image img").forEach((image) => {
      image.addEventListener("error", () => image.closest(".article-image")?.classList.add("is-missing"));
      if (image.complete && image.naturalWidth === 0) image.closest(".article-image")?.classList.add("is-missing");
    });
    article.querySelectorAll(".article-video video").forEach((video) => {
      video.addEventListener("error", () => video.closest(".article-video")?.classList.add("is-missing"));
    });
  } catch (error) {
    article.innerHTML = '<div class="article-error"><p>文章没有加载成功。请通过本地静态服务器预览本网站。</p></div>';
    console.error(error);
  }
}

loadArticle();
