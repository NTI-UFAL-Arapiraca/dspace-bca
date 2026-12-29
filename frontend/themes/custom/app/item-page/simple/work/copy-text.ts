/** Stretch of text, optionally shown in bold or italics. */
export interface TextPart {
  text: string;
  mark?: 'strong' | 'em';
}

/**
 * Copies text to the clipboard. Uses the Clipboard API when the page runs in
 * a secure context and falls back to a hidden textarea otherwise (an http
 * address other than localhost, or a browser that refuses the API). Focus
 * returns to the element that had it. Resolves to whether the copy worked.
 * With marked `parts`, rich editors also receive the bold and italics; the
 * textarea fallback copies plain text.
 */
export async function copyText(text: string, doc: Document, parts: TextPart[] = []): Promise<boolean> {
  const view = doc.defaultView;
  if (view?.isSecureContext && view.navigator.clipboard) {
    try {
      if (parts.some(({ mark }) => mark) && typeof ClipboardItem !== 'undefined') {
        await view.navigator.clipboard.write([new ClipboardItem({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([formattedHtml(parts, doc)], { type: 'text/html' }),
        })]);
      } else {
        await view.navigator.clipboard.writeText(text);
      }
      return true;
    } catch {
      // Permission denied or document not focused: try the fallback.
    }
  }
  return copyWithTextarea(text, doc);
}

function formattedHtml(parts: TextPart[], doc: Document): string {
  const paragraph = doc.createElement('p');
  for (const { text, mark } of parts) {
    if (mark) {
      const element = doc.createElement(mark);
      element.textContent = text;
      paragraph.append(element);
    } else {
      paragraph.append(text);
    }
  }
  return paragraph.outerHTML;
}

function copyWithTextarea(text: string, doc: Document): boolean {
  const previous = doc.activeElement as HTMLElement | null;
  const area = doc.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.setAttribute('aria-hidden', 'true');
  area.style.position = 'fixed';
  area.style.top = '0';
  area.style.opacity = '0';
  doc.body.appendChild(area);
  area.select();
  try {
    // Deprecated but still the only clipboard access outside secure contexts.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    return doc.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
    previous?.focus?.({ preventScroll: true });
  }
}
