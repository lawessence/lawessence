document.addEventListener("DOMContentLoaded", function() {
  var homeBox = document.getElementById("homeNoticesContainer");
  if (homeBox && typeof OFFICIAL_NOTICES !== "undefined") {
    homeBox.innerHTML = OFFICIAL_NOTICES.slice(0, 2).map(function(n) {
      var href = n.pdfUrl || n.link || "updates.html";
      var target = n.pdfUrl ? ' target="_blank" rel="noopener"' : "";
      var cta = n.pdfUrl ? "View Notice PDF &rarr;" : "View Notice &rarr;";
      return '<a href="' + href + '"' + target + ' class="action-card">' +
        '<div>' +
          '<span class="action-card-badge">' + n.badge + '</span>' +
          '<h3>' + n.title + '</h3>' +
          '<p>Dated: ' + n.date + '</p>' +
        '</div>' +
        '<span class="action-card-link">' + cta + '</span>' +
      '</a>';
    }).join("");
  }

  var allBox = document.getElementById("allNoticesContainer");
  if (allBox && typeof OFFICIAL_NOTICES !== "undefined") {
    allBox.innerHTML = OFFICIAL_NOTICES.map(function(n) {
      var href = n.pdfUrl || n.link || "#";
      var target = n.pdfUrl ? ' target="_blank" rel="noopener"' : "";
      var cta = n.pdfUrl ? "View Notice PDF &rarr;" : "View Notice &rarr;";
      return '<a href="' + href + '"' + target + ' class="action-card">' +
        '<div>' +
          '<span class="action-card-badge">' + n.badge + '</span>' +
          '<h3>' + n.title + '</h3>' +
          '<p>Dated: ' + n.date + '</p>' +
        '</div>' +
        '<span class="action-card-link">' + cta + '</span>' +
      '</a>';
    }).join("");
  }
});
