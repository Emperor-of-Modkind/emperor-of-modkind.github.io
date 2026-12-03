// Wiki page interactivity: active TOC highlighting on scroll and quick section filter.

let wikiObserver = null;

export function initWiki() {
  const layout = document.querySelector(".wiki-layout");
  if (!layout || layout.dataset.initialized === "1") return;
  layout.dataset.initialized = "1";

  if (wikiObserver) {
    wikiObserver.disconnect();
    wikiObserver = null;
  }

  const tocLinks = Array.from(document.querySelectorAll(".wiki-toc a"));
  const sections = Array.from(document.querySelectorAll(".wiki-section[id]"));
  const searchInput = document.querySelector("[data-wiki-search]");
  const emptyNotice = document.querySelector("[data-wiki-empty]");

  if (sections.length > 0 && tocLinks.length > 0 && "IntersectionObserver" in window) {
    const linkById = new Map(tocLinks.map((a) => [a.getAttribute("href")?.slice(1), a]));

    wikiObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const activeLink = linkById.get(entry.target.id);
            if (!activeLink) continue;
            tocLinks.forEach((a) => a.classList.toggle("is-active", a === activeLink));
          }
        }
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
    );

    sections.forEach((section) => wikiObserver.observe(section));
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const query = searchInput.value.trim().toLowerCase();
      let visibleCount = 0;

      for (const section of sections) {
        const matches = !query || section.textContent.toLowerCase().includes(query);
        section.hidden = !matches;
        if (matches) visibleCount += 1;

        const link = tocLinks.find((a) => a.getAttribute("href") === `#${section.id}`);
        if (link) {
          link.parentElement.hidden = !matches;
        }
      }

      if (emptyNotice) {
        emptyNotice.hidden = visibleCount > 0;
      }
    });
  }
}

initWiki();
