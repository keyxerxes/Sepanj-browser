import type {
  BrowserLanguage,
  CapturedSlideItem,
  CleanArticleBlock,
  CleanArticleData,
  PdfFooterOptions,
} from '../types/browser';
import { getBaseFallbackLanguage, translateExtraLanguagePhrase } from '../i18n/extraLanguages';

export const BROWSER_PDF_CREDIT_TEXT = 'تهیه شده توسط مرورگر سپنج';
export const BROWSER_PDF_CREDIT_TEXT_EN = 'Prepared with Sepanj Browser';

export function resolvePdfFooterParts(
  options?: Partial<PdfFooterOptions> | null,
  lang: BrowserLanguage = 'fa'
): {
  credit: string;
  watermark: string;
  combined: string;
  hasFooter: boolean;
} {
  const includeCredit = options?.includeBrowserCredit !== false;
  const credit = includeCredit
    ? translateExtraLanguagePhrase(lang, BROWSER_PDF_CREDIT_TEXT, BROWSER_PDF_CREDIT_TEXT_EN)
    : '';
  const watermark = String(options?.customWatermark || '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 120);
  const combined = [credit, watermark].filter(Boolean).join(' • ');
  return {
    credit,
    watermark,
    combined,
    hasFooter: Boolean(combined),
  };
}

function escapeCssContentString(value: string): string {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, ' ');
}

const JUNK_SELECTOR =
  'script, style, noscript, iframe, nav, header, footer, aside, form, button, svg, [role="navigation"], [role="banner"], [role="complementary"], [aria-hidden="true"], .ads, .ad, .advertisement, .promo, .banner, .cookie, .comments, #comments, .sidebar, .related, .share, .social';

const CANDIDATE_SELECTOR =
  'article, main, [role="main"], .post-content, .article-content, .entry-content, .post-body, .story-body, #content, .content';

export function escapeHtmlText(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeArticleImageUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  return false;
}

export function detectReadingDirection(text: string): 'rtl' | 'ltr' {
  const rtlCount = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) || []).length;
  const ltrCount = (text.match(/[A-Za-z]/g) || []).length;
  return rtlCount >= Math.max(8, Math.floor(ltrCount * 0.25)) ? 'rtl' : 'ltr';
}

export function formatArticleAsPlainText(article: CleanArticleData): string {
  const lines: string[] = [article.title];
  if (article.byline || article.siteName) {
    lines.push([article.byline, article.siteName].filter(Boolean).join(' — '));
  }
  lines.push('');

  for (const block of article.blocks) {
    if (block.type === 'heading' && block.text) {
      lines.push(`## ${block.text}`);
      lines.push('');
    } else if (block.type === 'paragraph' && block.text) {
      lines.push(block.text);
      lines.push('');
    } else if (block.type === 'quote' && block.text) {
      lines.push(`«${block.text}»`);
      lines.push('');
    } else if (block.type === 'code' && block.text) {
      lines.push(block.text);
      lines.push('');
    } else if (block.type === 'list' && block.items?.length) {
      for (const item of block.items) {
        lines.push(`• ${item}`);
      }
      lines.push('');
    }
  }

  return lines.join('\n').trim();
}

export function extractCleanArticleFromDocument(
  doc: Document,
  baseHref: string,
  pageUrl: string
): CleanArticleData | null {
  try {
    const body = doc.body;
    if (!body) return null;

    const absUrl = (raw: string | null): string => {
      if (!raw) return '';
      try {
        return new URL(raw, baseHref || 'https://example.com').href;
      } catch {
        return raw;
      }
    };

    let bestEl: Element | null = null;
    let bestScore = -1;
    const candidates = Array.from(doc.querySelectorAll(CANDIDATE_SELECTOR));

    for (const el of candidates) {
      const len = (el.textContent || '').replace(/\s+/g, ' ').trim().length;
      if (len < 120) continue;
      const linkLen = Array.from(el.querySelectorAll('a')).reduce(
        (acc, a) => acc + ((a.textContent || '').trim().length || 0),
        0
      );
      const linkRatio = len > 0 ? linkLen / len : 1;
      const pCount = el.querySelectorAll('p, li, h2, h3, blockquote').length;
      const score = len * (1 - Math.min(0.85, linkRatio)) + pCount * 45;
      if (score > bestScore) {
        bestScore = score;
        bestEl = el;
      }
    }

    if (!bestEl) {
      bestEl = body;
    }

    const clone = bestEl.cloneNode(true) as Element;
    clone.querySelectorAll(JUNK_SELECTOR).forEach((el) => el.remove());

    const blocks: CleanArticleBlock[] = [];
    const seenTexts = new Set<string>();
    const pushTextBlock = (
      type: CleanArticleBlock['type'],
      text: string,
      extra?: Partial<CleanArticleBlock>
    ) => {
      const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
      if (!cleaned || cleaned.length < 3) return;
      if (type === 'paragraph' && cleaned.length < 20) return;
      const dedupeKey = `${type}:${cleaned.slice(0, 120)}`;
      if (seenTexts.has(dedupeKey)) return;
      seenTexts.add(dedupeKey);
      blocks.push({ type, text: cleaned, ...extra });
    };

    const walker = clone.querySelectorAll('h1, h2, h3, h4, p, blockquote, pre, ul, ol, img');
    walker.forEach((node) => {
      const tag = node.tagName;
      if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4') {
        const level = Number(tag.slice(1)) || 2;
        pushTextBlock('heading', node.textContent || '', { level });
        return;
      }
      if (tag === 'P') {
        if (node.closest('blockquote, li, pre')) return;
        pushTextBlock('paragraph', node.textContent || '');
        return;
      }
      if (tag === 'BLOCKQUOTE') {
        pushTextBlock('quote', node.textContent || '');
        return;
      }
      if (tag === 'PRE') {
        const code = String(node.textContent || '')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        if (code.length >= 6) {
          blocks.push({ type: 'code', text: code });
        }
        return;
      }
      if (tag === 'UL' || tag === 'OL') {
        if (node.closest('ul, ol') !== node) return;
        const items: string[] = [];
        node.querySelectorAll(':scope > li').forEach((li) => {
          const itemTxt = String(li.textContent || '').replace(/\s+/g, ' ').trim();
          if (itemTxt.length >= 4) items.push(itemTxt);
        });
        if (items.length > 0) {
          blocks.push({ type: 'list', items: items.slice(0, 40) });
        }
        return;
      }
      if (tag === 'IMG') {
        const src = absUrl(
          node.getAttribute('data-src') || node.getAttribute('src')
        );
        if (!src || !isSafeArticleImageUrl(src)) return;
        const w = Number(node.getAttribute('width') || 0);
        const h = Number(node.getAttribute('height') || 0);
        if ((w > 0 && w < 80) || (h > 0 && h < 80)) return;
        if (/icon|logo|avatar|emoji|badge|sprite/i.test(src)) return;
        const alt = String(node.getAttribute('alt') || '').trim();
        blocks.push({ type: 'image', src, alt });
      }
    });

    if (blocks.length === 0) {
      const rawParas = String(clone.textContent || '')
        .split(/\n{2,}/)
        .map((s) => s.replace(/\s+/g, ' ').trim())
        .filter((s) => s.length >= 25);
      for (const p of rawParas.slice(0, 120)) {
        blocks.push({ type: 'paragraph', text: p });
      }
    }

    const h1 = doc.querySelector('h1');
    const title = String(
      (h1?.textContent || '').trim() || doc.title || pageUrl || 'مقاله'
    ).slice(0, 220);

    const bylineMeta = doc.querySelector(
      'meta[name="author"], meta[property="article:author"], [rel="author"], .author, .byline'
    );
    const byline = String(
      bylineMeta?.getAttribute('content') || bylineMeta?.textContent || ''
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);

    const siteMeta = doc.querySelector('meta[property="og:site_name"]');
    let fallbackHost = '';
    try {
      fallbackHost = new URL(pageUrl).hostname.replace(/^www\./, '');
    } catch {}
    const siteName = String(siteMeta?.getAttribute('content') || fallbackHost || '').trim();

    const totalText = [
      title,
      ...blocks.map((b) => (b.items ? b.items.join(' ') : b.text || '')),
    ].join(' ');
    const wordCount = totalText.trim() ? totalText.trim().split(/\s+/).length : 0;
    const readingMinutes = Math.max(1, Math.round(wordCount / 190));

    return {
      title,
      byline,
      siteName,
      url: pageUrl,
      dir: detectReadingDirection(totalText),
      wordCount,
      readingMinutes,
      blocks: blocks.slice(0, 350),
    };
  } catch {
    return null;
  }
}

function triggerHiddenIframePrint(html: string): boolean {
  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    const cleanup = () => {
      let cleaned = false;
      const removeFrame = () => {
        if (cleaned) return;
        cleaned = true;
        try {
          iframe.remove();
        } catch {}
      };
      try {
        iframe.contentWindow?.addEventListener('afterprint', removeFrame, { once: true });
      } catch {}
      window.setTimeout(removeFrame, 60000);
    };

    iframe.onload = () => {
      const doc = iframe.contentDocument;
      const imgs = doc ? Array.from(doc.images || []) : [];
      const waitImages = Promise.all(
        imgs.map((img) => {
          if (img.complete) {
            return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
          }
          return new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          });
        })
      );
      const timeout = new Promise<void>((resolve) => {
        window.setTimeout(resolve, 3500);
      });
      Promise.race([waitImages, timeout])
        .catch(() => {})
        .finally(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {}
          cleanup();
        });
    };
    iframe.srcdoc = html;
    return true;
  } catch {
    return false;
  }
}

export function buildArticlePrintableHtml(
  article: CleanArticleData,
  footerOptions?: Partial<PdfFooterOptions> | null,
  lang: BrowserLanguage = 'fa'
): string {
  const isEn = getBaseFallbackLanguage(lang) === 'en';
  const dir = article.dir === 'ltr' ? 'ltr' : 'rtl';
  const footer = resolvePdfFooterParts(footerOptions, lang);
  const bodyHtml = article.blocks
    .map((b) => {
      if (b.type === 'heading' && b.text) {
        const tag = b.level === 2 ? 'h2' : b.level === 4 ? 'h4' : 'h3';
        return `<${tag}>${escapeHtmlText(b.text)}</${tag}>`;
      }
      if (b.type === 'paragraph' && b.text) {
        return `<p>${escapeHtmlText(b.text)}</p>`;
      }
      if (b.type === 'quote' && b.text) {
        return `<blockquote>${escapeHtmlText(b.text)}</blockquote>`;
      }
      if (b.type === 'code' && b.text) {
        return `<pre dir="ltr"><code>${escapeHtmlText(b.text)}</code></pre>`;
      }
      if (b.type === 'list' && b.items?.length) {
        return `<ul>${b.items.map((item) => `<li>${escapeHtmlText(item)}</li>`).join('')}</ul>`;
      }
      if (b.type === 'image' && b.src && isSafeArticleImageUrl(b.src)) {
        return `<figure><img src="${escapeHtmlText(b.src)}" alt="${escapeHtmlText(b.alt || '')}" /></figure>`;
      }
      return '';
    })
    .join('\n');

  const meta = [
    article.siteName,
    article.byline,
    translateExtraLanguagePhrase(lang, `${article.readingMinutes} دقیقه مطالعه`, `${article.readingMinutes} min read`),
  ]
    .filter(Boolean)
    .map(escapeHtmlText)
    .join(' • ');

  const pageCss = footer.hasFooter
    ? `@page { size: A4; margin: 16mm 16mm 22mm 16mm; @bottom-center { content: "${escapeCssContentString(footer.combined)}"; font-family: Vazirmatn, Tahoma, Arial, sans-serif; font-size: 9pt; color: #64748b; } }`
    : `@page { size: A4; margin: 16mm; }`;

  return `<!DOCTYPE html>
<html lang="${dir === 'rtl' ? 'fa' : 'en'}" dir="${dir}">
<head>
<meta charset="utf-8" />
<title>${escapeHtmlText(article.title)}</title>
<style>
  ${pageCss}
  body { font-family: Vazirmatn, Tahoma, system-ui, sans-serif; color: #0f172a; line-height: 1.9; font-size: 13.5px; margin: 0; }
  h1 { font-size: 22px; margin: 0 0 8px; }
  .meta { color: #475569; font-size: 11.5px; margin-bottom: 18px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0; }
  h2, h3, h4 { margin: 18px 0 8px; page-break-after: avoid; }
  p { margin: 0 0 12px; text-align: justify; }
  blockquote { margin: 12px 0; padding: 8px 14px; border-inline-start: 3px solid #6366f1; background: #f8fafc; }
  pre { background: #0f172a; color: #e2e8f0; padding: 10px; border-radius: 8px; font-size: 11.5px; white-space: pre-wrap; }
  figure { margin: 14px 0; text-align: center; page-break-inside: avoid; }
  figure img { max-width: 100%; max-height: 360px; border-radius: 8px; }
</style>
</head>
<body>
  <article>
    <h1>${escapeHtmlText(article.title)}</h1>
    ${meta ? `<div class="meta">${meta}</div>` : ''}
    ${bodyHtml}
  </article>
</body>
</html>`;
}

export function printCleanArticleInBrowser(
  article: CleanArticleData,
  footerOptions?: Partial<PdfFooterOptions> | null,
  lang: BrowserLanguage = 'fa'
): boolean {
  return triggerHiddenIframePrint(buildArticlePrintableHtml(article, footerOptions, lang));
}

export function buildSlidesPrintableHtml(
  title: string,
  slides: CapturedSlideItem[],
  footerOptions?: Partial<PdfFooterOptions> | null,
  lang: BrowserLanguage = 'fa'
): string | null {
  const validSlides = slides.filter((s) => isSafeArticleImageUrl(s.dataUrl));
  if (validSlides.length === 0) return null;

  const isEn = getBaseFallbackLanguage(lang) === 'en';
  const footer = resolvePdfFooterParts(footerOptions, lang);
  const footerHtml = footer.hasFooter
    ? `<div class="pdf-footer">${
        footer.credit ? `<span>${escapeHtmlText(footer.credit)}</span>` : ''
      }${
        footer.watermark ? `<span>${escapeHtmlText(footer.watermark)}</span>` : ''
      }</div>`
    : '';

  const slidesHtml = validSlides
    .map(
      (slide, i) => `
      <section class="slide">
        <div class="head">
          <span>${escapeHtmlText(title || translateExtraLanguagePhrase(lang, 'اسلایدهای کلاس', 'Class Slides'))}</span>
          <span>${translateExtraLanguagePhrase(lang, `اسلاید ${i + 1} از ${validSlides.length}`, `Slide ${i + 1} of ${validSlides.length}`)}</span>
        </div>
        <div class="img-wrap">
          <img src="${escapeHtmlText(slide.dataUrl)}" alt="Slide ${i + 1}" />
        </div>
        ${footerHtml}
      </section>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${isEn ? 'ltr' : 'rtl'}">
<head>
<meta charset="utf-8" />
<title>${escapeHtmlText(title || translateExtraLanguagePhrase(lang, 'اسلایدها', 'Slides'))}</title>
<style>
  @page { size: A4 landscape; margin: 8mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; font-family: Vazirmatn, Tahoma, system-ui, sans-serif; background: #fff; color: #0f172a; }
  .slide { break-inside: avoid; page-break-inside: avoid; break-after: page; page-break-after: always; display: flex; flex-direction: column; width: 277mm; height: 188mm; max-height: 188mm; overflow: hidden; }
  .slide:last-child { break-after: auto; page-break-after: auto; }
  .head { flex-shrink: 0; display: flex; justify-content: space-between; font-size: 11px; color: #475569; margin-bottom: 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  .img-wrap { flex: 1; min-height: 0; position: relative; overflow: hidden; }
  img { position: absolute; inset: 0; margin: auto; max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; border: 1px solid #e5e7eb; }
  .pdf-footer { flex-shrink: 0; margin-top: 6px; padding-top: 5px; border-top: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: ${
    footer.credit && footer.watermark ? 'space-between' : 'center'
  }; gap: 12px; font-size: 10.5px; color: #475569; }
</style>
</head>
<body>${slidesHtml}</body>
</html>`;
}

export function printSlidesInBrowser(
  title: string,
  slides: CapturedSlideItem[],
  footerOptions?: Partial<PdfFooterOptions> | null,
  lang: BrowserLanguage = 'fa'
): boolean {
  const html = buildSlidesPrintableHtml(title, slides, footerOptions, lang);
  if (!html) return false;
  return triggerHiddenIframePrint(html);
}
