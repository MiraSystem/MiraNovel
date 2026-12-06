import { DiffWord } from "../types/snapshot";

/**
 * Berechnet ein präzises Wort-Diff zwischen zwei Texten.
 *
 * Verwendet Prefix- und Suffix-Optimierung (Common Prefix / Suffix Elimination),
 * um auch bei sehr langen Buchszenen (> 10.000 Wörter) eine vollständige
 * und verlustfreie Diff-Berechnung ohne willkürliche Wortabschneidung zu garantieren.
 */
export function computeWordDiff(oldText: string, newText: string): DiffWord[] {
  if (!oldText && !newText) {
    return [];
  }
  // Identischer Text: Sofortiges O(1) Ergebnis
  if (oldText === newText) {
    return [{ value: newText, type: "unchanged" }];
  }

  const oldWords = oldText.match(/\S+|\s+/g) || [];
  const newWords = newText.match(/\S+|\s+/g) || [];

  if (oldWords.length === 0 && newWords.length === 0) {
    return [];
  }
  if (oldWords.length === 0) {
    return [{ value: newText, type: "added" }];
  }
  if (newWords.length === 0) {
    return [{ value: oldText, type: "removed" }];
  }

  // 1. Gemeinsamen Präfix (unveränderter Anfang) in O(N) ermitteln
  let prefixCount = 0;
  while (
    prefixCount < oldWords.length &&
    prefixCount < newWords.length &&
    oldWords[prefixCount] === newWords[prefixCount]
  ) {
    prefixCount++;
  }

  // 2. Gemeinsamen Suffix (unverändertes Ende) in O(N) ermitteln
  let oldSuffixIdx = oldWords.length - 1;
  let newSuffixIdx = newWords.length - 1;
  while (
    oldSuffixIdx >= prefixCount &&
    newSuffixIdx >= prefixCount &&
    oldWords[oldSuffixIdx] === newWords[newSuffixIdx]
  ) {
    oldSuffixIdx--;
    newSuffixIdx--;
  }

  const prefixWords = oldWords.slice(0, prefixCount);
  const suffixWords = oldWords.slice(oldSuffixIdx + 1);

  // Der verbleibende, tatsächlich veränderte Mittelteil
  const midOld = oldWords.slice(prefixCount, oldSuffixIdx + 1);
  const midNew = newWords.slice(prefixCount, newSuffixIdx + 1);

  const midDiff: DiffWord[] = [];

  // 3. Wenn nur hinzugefügt oder nur entfernt wurde
  if (midOld.length === 0 && midNew.length > 0) {
    midDiff.push({ value: midNew.join(""), type: "added" });
  } else if (midNew.length === 0 && midOld.length > 0) {
    midDiff.push({ value: midOld.join(""), type: "removed" });
  } else if (midOld.length > 0 && midNew.length > 0) {
    // DP-Matrix für den Mittelteil (begrenzt auf 2.500 Tokens für Rechnungszeit-Schutz)
    const maxMatrixTokens = 2500;
    const oW = midOld.slice(0, maxMatrixTokens);
    const nW = midNew.slice(0, maxMatrixTokens);

    const dp: number[][] = Array.from({ length: oW.length + 1 }, () =>
      new Array(nW.length + 1).fill(0)
    );

    for (let i = 0; i < oW.length; i++) {
      for (let j = 0; j < nW.length; j++) {
        if (oW[i] === nW[j]) {
          dp[i + 1][j + 1] = dp[i][j] + 1;
        } else {
          dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
    }

    const tempMid: DiffWord[] = [];
    let i = oW.length;
    let j = nW.length;

    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && oW[i - 1] === nW[j - 1]) {
        tempMid.unshift({ value: oW[i - 1], type: "unchanged" });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        tempMid.unshift({ value: nW[j - 1], type: "added" });
        j--;
      } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
        tempMid.unshift({ value: oW[i - 1], type: "removed" });
        i--;
      }
    }

    midDiff.push(...tempMid);

    // Falls der veränderte Block das Sicherheitslimit überstieg, den Rest anhängen
    if (midOld.length > maxMatrixTokens) {
      midDiff.push({
        value: midOld.slice(maxMatrixTokens).join(""),
        type: "removed",
      });
    }
    if (midNew.length > maxMatrixTokens) {
      midDiff.push({
        value: midNew.slice(maxMatrixTokens).join(""),
        type: "added",
      });
    }
  }

  // 4. Gesamtergebnis zusammensetzen: Präfix + Mittelteil + Suffix
  const result: DiffWord[] = [];
  if (prefixWords.length > 0) {
    result.push({ value: prefixWords.join(""), type: "unchanged" });
  }
  result.push(...midDiff);
  if (suffixWords.length > 0) {
    result.push({ value: suffixWords.join(""), type: "unchanged" });
  }

  // 5. Aufeinanderfolgende Segmente desselben Typs zusammenfassen
  const merged: DiffWord[] = [];
  for (const item of result) {
    if (merged.length > 0 && merged[merged.length - 1].type === item.type) {
      merged[merged.length - 1].value += item.value;
    } else {
      merged.push({ ...item });
    }
  }

  return merged;
}
