/* Standalone Zero-Dependency QR Code Generator (Version 2-L / Byte Mode) */
var LE_QR = (function() {
  var EXP = new Array(256), LOG = new Array(256);
  for (var i = 0, v = 1; i < 256; i++) {
    EXP[i] = v; LOG[v] = i;
    v = (v << 1) ^ (v & 128 ? 0x11d : 0);
  }
  function gfMul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[(LOG[a] + LOG[b]) % 255]; }
  function rsGenPoly(deg) {
    var poly = [1];
    for (var i = 0; i < deg; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }
  function rsEncode(data, ecLen) {
    var gen = rsGenPoly(ecLen), res = data.concat(new Array(ecLen).fill(0));
    for (var i = 0; i < data.length; i++) {
      var coef = res[i];
      if (coef !== 0) for (var j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
    }
    return res.slice(data.length);
  }

  function makeMatrix(text) {
    // Version 3-L (29x29, 55 data codewords, 15 EC codewords)
    var size = 29, dataCap = 55, ecLen = 15;
    var bytes = [];
    for (var i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i) & 0xff);
    var bits = [];
    function pushBits(val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >> b) & 1); }
    pushBits(4, 4); // Byte mode
    pushBits(bytes.length, 8);
    bytes.forEach(function(b) { pushBits(b, 8); });
    pushBits(0, 4);
    while (bits.length % 8 !== 0) bits.push(0);
    var codewords = [];
    for (var i = 0; i < bits.length; i += 8) {
      var byte = 0;
      for (var b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
      codewords.push(byte);
    }
    var pads = [0xec, 0x11], pIdx = 0;
    while (codewords.length < dataCap) { codewords.push(pads[pIdx % 2]); pIdx++; }
    var full = codewords.concat(rsEncode(codewords, ecLen));

    var m = Array.from({ length: size }, function() { return new Array(size).fill(null); });
    var isFunc = Array.from({ length: size }, function() { return new Array(size).fill(false); });

    function setMod(r, c, val) {
      if (r >= 0 && r < size && c >= 0 && c < size) { m[r][c] = val ? 1 : 0; isFunc[r][c] = true; }
    }
    function placeFinder(r0, c0) {
      for (var r = -1; r <= 7; r++) for (var c = -1; c <= 7; c++) {
        var inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        var dark = inBox && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setMod(r0 + r, c0 + c, dark);
      }
    }
    placeFinder(0, 0); placeFinder(0, size - 7); placeFinder(size - 7, 0);
    // Alignment pattern at (22, 22) for Version 3
    for (var r = -2; r <= 2; r++) for (var c = -2; c <= 2; c++) {
      setMod(22 + r, 22 + c, Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0));
    }
    for (var i = 8; i < size - 8; i++) { setMod(6, i, i % 2 === 0); setMod(i, 6, i % 2 === 0); }
    setMod(size - 8, 8, 1);

    // Reserve format areas
    for (var i = 0; i < 9; i++) { if (!isFunc[8][i]) isFunc[8][i] = true; if (!isFunc[i][8]) isFunc[i][8] = true; }
    for (var i = 0; i < 8; i++) { isFunc[8][size - 1 - i] = true; isFunc[size - 1 - i][8] = true; }

    var bitStream = [];
    full.forEach(function(cw) { for (var b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1); });

    var bIdx = 0, dirUp = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var step = 0; step < size; step++) {
        var row = dirUp ? (size - 1 - step) : step;
        for (var dx = 0; dx < 2; dx++) {
          var c = col - dx;
          if (!isFunc[row][c]) {
            var bit = bIdx < bitStream.length ? bitStream[bIdx++] : 0;
            // Mask pattern 0: (row + c) % 2 === 0
            m[row][c] = ((row + c) % 2 === 0) ? (bit ^ 1) : bit;
          }
        }
      }
      dirUp = !dirUp;
    }

    // Format info for Error Level L (01) + Mask 0 (000) -> 0x77c4
    var fmt = 0x77c4;
    var fCoords1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    var fCoords2 = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
    for (var i = 0; i < 15; i++) {
      var bit = (fmt >> (14 - i)) & 1;
      m[fCoords1[i][0]][fCoords1[i][1]] = bit;
      m[fCoords2[i][0]][fCoords2[i][1]] = bit;
    }
    return m;
  }

  return {
    draw: function(canvas, urlText) {
      if (!canvas) return;
      var mat = makeMatrix(urlText || "https://pages.dev");
      var n = mat.length, size = canvas.width, ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      var quiet = Math.round(size * 0.08);
      var cell = (size - quiet * 2) / n;
      ctx.fillStyle = "#000000";
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          if (mat[r][c]) {
            ctx.fillRect(Math.floor(quiet + c * cell), Math.floor(quiet + r * cell), Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
    }
  };
})();
