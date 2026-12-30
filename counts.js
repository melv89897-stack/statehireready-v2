export function wordCount(value) {
  return (
    value.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’-][\p{L}\p{M}\p{N}]+)*/gu)
      ?.length || 0
  );
}
export function showCount(output, value, charLimit, wordLimit) {
  const words = wordCount(value);
  const parts = [
    words + (words === 1 ? " word" : " words"),
    value.length + (value.length === 1 ? " character" : " characters"),
  ];
  let over = false;
  for (const [cap, n, unit] of [
    [charLimit, value.length, "character"],
    [Number(wordLimit), words, "word"],
  ]) {
    if (!Number.isSafeInteger(cap) || cap <= 0) continue;
    const delta = cap - n;
    over ||= delta < 0;
    parts.push(
      delta === 0
        ? unit + " limit reached"
        : Math.abs(delta) +
            " " +
            unit +
            (Math.abs(delta) === 1 ? "" : "s") +
            (delta < 0 ? " over limit" : " left"),
    );
  }
  if (wordLimit && (!Number.isSafeInteger(+wordLimit) || +wordLimit < 1))
    parts.push("Enter a positive whole number");
  output.textContent = parts.join(" · ");
  output.classList.toggle("over", over);
}
