-- Merle noir (Turdus merula), male : tout noir mat, un peu plus grand ;
-- bec jaune-orange vif ; cercle oculaire jaune ; longue queue ; pattes brun
-- sombre, plus longues (grive).
return function(B)
  return {
    name = "Merle noir",
    geo = {
      body = { 10.6, 14.8, 6.6, 4.8, -18 },
      head = { 15.6, 8.8, 4.0 },
      neck = 3.2,
      tail = { -4.8, 1.2, -14, 7.4, 1.5, 1.9 },
      wing = { -1.0, -0.9, 5.0, 2.6, -14, -7.0, 2.2, 1.1 },
      open = { 1, -2.6, 9.5, 2.5 },
    },
    tones = { 0.0, 0.40, 0.78 },
    ramps = {
      back = { "#0c0a0e", "#1a1720", "#24212b", "#302c38", "#423e4e" },
      wing = { "#0c0a0e", "#1c1820", "#28232c", "#363040" },
      flight = { "#0c0a0e", "#16131a", "#211d26", "#2c2732" },
      tail = { "#0c0a0e", "#16131a", "#211d26", "#2c2732" },
    },
    beak = { rows = { "aab", "cd." }, dy = 0, map = { a = "#ffc83a", b = "#f0a828", c = "#e89a22", d = "#c47816" } },
    legs = { xs = { -1, 2 }, c = { "#3e3028", "#2e241e" } },
    eye = {
      dx = 0.6, dy = -1.3,
      rows = { "HE", "EE" },
      ring = { ".rr.", "r..r", "r..r", ".rr." },
      map = { H = "#ffffff", E = "#0c0a10", r = "#f2b43a" },
    },
  }
end
