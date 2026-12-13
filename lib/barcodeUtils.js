/**
 * Detects and analyzes barcodes/serial numbers that were accidentally doubled
 * (e.g. "H26WU192321H26WU192321") or concatenated from multiple serials in a batch
 * (e.g. "H26WU192301H26WU192310" -> ["H26WU192301", "H26WU192310"]).
 *
 * Uses prefix, length, and character heuristics so legitimate single barcodes
 * and short repetitive codes (e.g. "1010", "1212") are never flagged.
 */
export const detectConcatenatedBarcode = (rawValue) => {
  const original = String(rawValue ?? '').trim();
  if (!original) {
    return {
      isCorrupted: false,
      isDoubled: false,
      kind: null,
      original: '',
      normalized: '',
      segments: [],
      repeatCount: 1,
    };
  }

  // 1. Whitespace-separated serials (e.g. "H26WU192321 H26WU192321" or "H26WU192301 H26WU192302")
  const wsParts = original.split(/\s+/).filter(Boolean);
  if (wsParts.length >= 2) {
    const first = wsParts[0];
    const isPlausible =
      first.length >= 6 || (first.length >= 5 && /[a-zA-Z]/.test(first) && /\d/.test(first));
    if (isPlausible && wsParts.every((p) => p === first)) {
      return {
        isCorrupted: true,
        isDoubled: true,
        kind: 'exact_repeat',
        original,
        normalized: first,
        segments: wsParts,
        repeatCount: wsParts.length,
      };
    }
    const pFirst = first.match(/^([A-Za-z]+\d*[A-Za-z]+|[A-Za-z]{2,}\d*[-_]?)(\d{3,}[A-Za-z]*)$/);
    if (pFirst) {
      const prefix = pFirst[1];
      if (
        wsParts.every(
          (p) => p.startsWith(prefix) && p.slice(prefix.length).length >= 3 && /^\d+/.test(p.slice(prefix.length))
        )
      ) {
        return {
          isCorrupted: true,
          isDoubled: false,
          kind: 'concatenated_batch',
          original,
          normalized: wsParts[wsParts.length - 1],
          segments: wsParts,
          repeatCount: wsParts.length,
        };
      }
    }
  }

  // 2. Exact concatenated 2x or 3x repetition (e.g. "H26WU192321H26WU192321")
  for (const count of [2, 3]) {
    if (original.length >= count * 5 && original.length % count === 0) {
      const partLen = original.length / count;
      const unit = original.slice(0, partLen);
      const hasDigit = /\d/.test(unit);
      const hasLetter = /[a-zA-Z]/.test(unit);
      const isPlausible = partLen >= 6 || (partLen >= 5 && hasDigit && hasLetter);
      if (isPlausible && unit.repeat(count) === original) {
        return {
          isCorrupted: true,
          isDoubled: true,
          kind: 'exact_repeat',
          original,
          normalized: unit,
          segments: Array(count).fill(unit),
          repeatCount: count,
        };
      }
    }
  }

  // 3. Two equal-length halves sharing an alphanumeric prefix (e.g. "H26WU192301H26WU192310")
  if (original.length >= 12 && original.length % 2 === 0) {
    const half = original.length / 2;
    const p1 = original.slice(0, half);
    const p2 = original.slice(half);
    const m1 = p1.match(/^([A-Za-z][A-Za-z0-9_-]*?[A-Za-z_-]|[A-Za-z]{2,})(\d{3,})$/);
    const m2 = p2.match(/^([A-Za-z][A-Za-z0-9_-]*?[A-Za-z_-]|[A-Za-z]{2,})(\d{3,})$/);
    if (m1 && m2 && m1[1] === m2[1] && m1[1].length >= 2) {
      return {
        isCorrupted: true,
        isDoubled: false,
        kind: 'concatenated_batch',
        original,
        normalized: p2,
        segments: [p1, p2],
        repeatCount: 2,
      };
    }
  }

  // 4. General repeated serial prefix anywhere in string (handles uneven lengths or 3+ joined serials)
  const prefixMatch = original.match(/^([A-Za-z]+\d+[A-Za-z]+|[A-Za-z]{2,}[-_])(?=\d{3,})/);
  if (prefixMatch) {
    const prefix = prefixMatch[1];
    if (prefix.length >= 3) {
      const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const splitRegex = new RegExp(`(?=${escaped}\\d{3,})`, 'g');
      const parts = original.split(splitRegex).filter(Boolean);
      if (
        parts.length >= 2 &&
        parts.every((p) => p.startsWith(prefix) && /^\d{3,}$/.test(p.slice(prefix.length)))
      ) {
        const allSame = parts.every((p) => p === parts[0]);
        return {
          isCorrupted: true,
          isDoubled: allSame,
          kind: allSame ? 'exact_repeat' : 'concatenated_batch',
          original,
          normalized: parts[parts.length - 1],
          segments: parts,
          repeatCount: parts.length,
        };
      }
    }
  }

  return {
    isCorrupted: false,
    isDoubled: false,
    kind: null,
    original,
    normalized: original,
    segments: [original],
    repeatCount: 1,
  };
};

export const detectDoubledBarcode = (rawValue) => {
  const res = detectConcatenatedBarcode(rawValue);
  return {
    ...res,
    // Keep isDoubled strictly for exact repeats on live input so typing/pasting
    // two different serials isn't silently truncated without warning.
    isDoubled: res.kind === 'exact_repeat',
  };
};

export const normalizeBarcodeInput = (rawValue) => detectDoubledBarcode(rawValue).normalized;
