/* Centralized Dynamic SEO & JSON-LD Schema Manager for All Law Essence Pages */
(function initLawEssenceSeo() {
  var SITE_ORIGIN = "https://" + "lawessence.pages.dev";
  var LOGO_URL = SITE_ORIGIN + "/logo.png";
  var path = window.location.pathname.split("/").pop() || "index.html";

  var PAGE_META = {
    "index.html": {
      title: "Law Essence | Building a Smarter Legal Generation",
      desc: "Law Essence is an Indian legal education portal offering daily Supreme Court and High Court news, structured LL.B. study notes, verified Bare Acts, and legal research.",
      type: "WebSite",
      crumb: "Home"
    },
    "news.html": {
      title: "Latest Legal News & Supreme Court Judgments | Law Essence",
      desc: "Read daily Supreme Court of India and High Court judgments, statutory updates, and legal news simplified for law students and practitioners.",
      type: "CollectionPage",
      crumb: "Legal News"
    },
    "notes.html": {
      title: "Law Study Notes & Exam Revision Material | Law Essence",
      desc: "Download structured Indian law notes covering Constitutional Law, BNS, BNSS, BSA, Contract Act, and core LL.B. subjects.",
      type: "CollectionPage",
      crumb: "Study Notes"
    },
    "bare-acts.html": {
      title: "Verified Indian Bare Acts & Central Legislation PDFs | Law Essence",
      desc: "Browse and download verified Indian Bare Acts including Bharatiya Nyaya Sanhita (BNS), Constitution of India, and central statutes.",
      type: "CollectionPage",
      crumb: "Bare Acts"
    },
    "research.html": {
      title: "Legal Research Papers & Policy Analysis | Law Essence",
      desc: "Explore peer-reviewed legal research papers, case commentaries, and Indian constitutional and policy analysis on Law Essence.",
      type: "CollectionPage",
      crumb: "Research Papers"
    },
    "updates.html": {
      title: "Official Notices & Announcements | Office of Law Essence",
      desc: "View official notifications, editorial announcements, and circulars issued by the Office of Law Essence.",
      type: "CollectionPage",
      crumb: "Official Notices"
    },
    "contact.html": {
      title: "Contact Us & Legal Inquiry Desk | Law Essence",
      desc: "Get in touch with Team Law Essence via email, WhatsApp, or our official concern submission portal for academic and editorial inquiries.",
      type: "ContactPage",
      crumb: "Contact Us"
    },
    "terms.html": {
      title: "Terms of Use, Copyright & DMCA Policy | Law Essence",
      desc: "Read Law Essence Terms of Use, Intellectual Property protections, public domain Bare Act usage guidelines, and copyright policies.",
      type: "WebPage",
      crumb: "Terms & Conditions"
    },
    "portal.html": {
      title: "Access Portal — Member & Admin Login | Law Essence",
      desc: "Law Essence official login portal for Gold Subscribers, Employees, and Moderation Team.",
      noindex: true
    },
    "premium.html": {
      title: "Gold Member Hub | Law Essence",
      desc: "Exclusive Law Essence Gold Member workspace for premium study notes, research papers, and on-demand legal drafting.",
      noindex: true
    }
  };

  function setMeta(attrName, attrVal, content) {
    var el = document.querySelector('meta[' + attrName + '="' + attrVal + '"]');
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function setCanonical(url) {
    var link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      document.head.appendChild(link);
    }
    link.setAttribute("href", url);
  }

  function injectJsonLd(obj) {
    var script = document.createElement("script");
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(obj);
    document.head.appendChild(script);
  }

  if (path === "article.html") {
    var params = new URLSearchParams(window.location.search);
    var id = params.get("id");
    var post = (id && typeof ALL_LEGAL_NEWS !== "undefined")
      ? ALL_LEGAL_NEWS.find(function(item) { return item.id === id; })
      : null;

    if (post) {
      var artUrl = SITE_ORIGIN + "/article.html?id=" + encodeURIComponent(post.id);
      var artImg = post.image ? (SITE_ORIGIN + "/" + post.image.replace(/^\/+/, "")) : LOGO_URL;
      document.title = post.title + " | Law Essence";
      setMeta("name", "description", post.summary || post.title);
      setMeta("name", "robots", "index, follow");
      setMeta("property", "og:site_name", "Law Essence");
      setMeta("property", "og:title", post.title);
      setMeta("property", "og:description", post.summary || post.title);
      setMeta("property", "og:url", artUrl);
      setMeta("property", "og:image", artImg);
      setMeta("property", "og:type", "article");
      setMeta("name", "twitter:card", "summary_large_image");
      setMeta("name", "twitter:title", post.title);
      setMeta("name", "twitter:description", post.summary || post.title);
      setMeta("name", "twitter:image", artImg);
      setCanonical(artUrl);

      injectJsonLd({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "NewsArticle",
            "headline": post.title,
            "description": post.summary || post.title,
            "image": [artImg],
            "datePublished": post.postedDate || "2026-07-01",
            "dateModified": post.postedDate || "2026-07-01",
            "author": { "@type": "Person", "name": post.author || "Law Essence Editorial Team" },
            "publisher": {
              "@type": "Organization",
              "name": "Law Essence",
              "logo": { "@type": "ImageObject", "url": LOGO_URL }
            },
            "mainEntityOfPage": { "@type": "WebPage", "@id": artUrl }
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": SITE_ORIGIN + "/" },
              { "@type": "ListItem", "position": 2, "name": "Legal News", "item": SITE_ORIGIN + "/news.html" },
              { "@type": "ListItem", "position": 3, "name": post.title, "item": artUrl }
            ]
          }
        ]
      });
    }
    return;
  }

  var cfg = PAGE_META[path] || PAGE_META["index.html"];
  var canonicalUrl = path === "index.html" ? (SITE_ORIGIN + "/") : (SITE_ORIGIN + "/" + path);

  document.title = cfg.title;
  setMeta("name", "description", cfg.desc);
  setMeta("name", "application-name", "Law Essence");
  setMeta("name", "robots", cfg.noindex ? "noindex, nofollow" : "index, follow");
  setMeta("property", "og:site_name", "Law Essence");
  setMeta("property", "og:title", cfg.title);
  setMeta("property", "og:description", cfg.desc);
  setMeta("property", "og:url", canonicalUrl);
  setMeta("property", "og:image", LOGO_URL);
  setMeta("property", "og:type", "website");
  setMeta("name", "twitter:card", "summary");
  setMeta("name", "twitter:title", cfg.title);
  setMeta("name", "twitter:description", cfg.desc);
  setMeta("name", "twitter:image", LOGO_URL);
  setCanonical(canonicalUrl);

  if (!cfg.noindex) {
    if (path === "index.html") {
      injectJsonLd({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": SITE_ORIGIN + "/#website",
            "name": "Law Essence",
            "alternateName": ["Law Essence India", "LawEssence"],
            "url": SITE_ORIGIN + "/",
            "publisher": { "@id": SITE_ORIGIN + "/#organization" }
          },
          {
            "@type": "Organization",
            "@id": SITE_ORIGIN + "/#organization",
            "name": "Law Essence",
            "url": SITE_ORIGIN + "/",
            "logo": { "@type": "ImageObject", "url": LOGO_URL },
            "description": cfg.desc,
            "sameAs": [
              "https://instagram.com",
              "https://x.com_",
              "https://t.me"
            ]
          }
        ]
      });
    } else {
      injectJsonLd({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": cfg.type || "WebPage",
            "name": cfg.title,
            "description": cfg.desc,
            "url": canonicalUrl,
            "isPartOf": { "@type": "WebSite", "name": "Law Essence", "url": SITE_ORIGIN + "/" }
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": SITE_ORIGIN + "/" },
              { "@type": "ListItem", "position": 2, "name": cfg.crumb, "item": canonicalUrl }
            ]
          }
        ]
      });
    }
  }
})();
