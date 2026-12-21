const SITE_INDEX = [
  { title: "Framework for Institutional Mental Health Safeguards (SC Article 142)", category: "2026 Legal News", url: "news-2026-sc-wellbeing.html" },
  { title: "Bharatiya Nyaya Sanhita (BNS), 2023 Reference & Amendments", category: "2026 Legal News", url: "news-2026-bns-guide.html" },
  { title: "Constitutional Law: Historical Evolution (1773 to 1935)", category: "2026 Legal News", url: "news-2026-constitutional-notes.html" },
  { title: "Legislative & High Court Case Commentary 2026", category: "2026 Legal News", url: "news-2026-legislative-commentary.html" },
  { title: "2026 Current Year Legal Updates", category: "News", url: "news.html" },
  { title: "Official Office Notices (PDF) & Updates", category: "Office Notices", url: "updates.html" },
  { title: "The Constitution of India — Bare Act", category: "Bare Acts", url: "bare-acts.html" },
  { title: "Advocates Act, 1961 — Bare Act", category: "Bare Acts", url: "bare-acts.html" },
  { title: "Bharatiya Nyaya Sanhita (BNS), 2023", category: "Bare Acts", url: "bare-acts.html" },
  { title: "Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023", category: "Bare Acts", url: "bare-acts.html" },
  { title: "Constitutional Law Study Notes", category: "Notes", url: "notes.html" },
  { title: "Criminal Law (BNS & BNSS) Notes", category: "Notes", url: "notes.html" },
  { title: "Research & Legal Analysis", category: "Research", url: "research.html" },
  { title: "Copyright, Trademark & Terms of Use", category: "Legal", url: "terms.html" },
  { title: "Contact Team Law Essence & Google Form", category: "Contact", url: "contact.html" }
];

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("siteSearchInput");
  const resultsBox = document.getElementById("searchResultsBox");
  if (!input || !resultsBox) return;

  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();
    if (!query) {
      resultsBox.style.display = "none";
      resultsBox.innerHTML = "";
      return;
    }
    const matches = SITE_INDEX.filter(
      item => item.title.toLowerCase().includes(query) || item.category.toLowerCase().includes(query)
    );
    if (matches.length === 0) {
      resultsBox.innerHTML = `<div style="padding:12px;color:#555;font-size:0.86rem;">No matching articles or acts found.</div>`;
    } else {
      resultsBox.innerHTML = matches
        .map(m => `<a href="${m.url}"><small>${m.category}</small>${m.title}</a>`)
        .join("");
    }
    resultsBox.style.display = "block";
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".nav-search")) {
      resultsBox.style.display = "none";
    }
  });
});
