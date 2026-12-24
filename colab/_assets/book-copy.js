(() => {
  document.addEventListener("copy", (event) => {
    // Fields stay copyable even if the browser still has a selection in the page.
    if (event.target instanceof Element && event.target.closest("input, textarea, [contenteditable]")) {
      return;
    }

    const selection = window.getSelection();
    const article = document.querySelector("main article.article");
    if (!article || !selection || selection.isCollapsed) {
      return;
    }

    // Select All can include the article even though its text cannot be drag-selected.
    for (let index = 0; index < selection.rangeCount; index += 1) {
      const range = selection.getRangeAt(index);
      if (!range.intersectsNode(article)) {
        continue;
      }

      const start = range.startContainer;
      const element = start instanceof Element ? start : start.parentElement;
      const code = element?.closest("pre") ?? element?.closest("code");
      if (!code?.contains(range.endContainer)) {
        event.preventDefault();
        return;
      }
    }
  });
})();
