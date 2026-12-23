-- Aigrette garzette (Egretta garzetta), adulte : petit heron tout blanc,
-- elance ; long cou en S ; long bec fin NOIR, lores gris-bleu ; deux longues
-- plumes a la nuque ; longues pattes NOIRES a doigts JAUNES. En vol, cou
-- replie et pattes tendues derriere.
return function(B)
  local floor = math.floor
  local flyGeo = {
    body = { 11.4, 13.8, 5.2, 2.8, -6 },
    head = { 15.4, 11.2, 2.0, 1.8 },
    neck = 2.6,
    neckPts = { { 14.2, 14.2, 2.0, 0 }, { 13.8, 11.8, 1.6, 1 } },
    tail = { -4.2, 0.2, 0, 2.2, 1.4, 1.2 },
    wing = { -1, 0, 4, 2, 0, -6, 0, 1 },
    open = { 0.4, -1.4, 10.5, 2.7 },
  }
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdx = 1, hdy = 1 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch" },
    { tag = "hop", ms = 100, oy = -2, wing = "lift", legs = "dangle" },
    { tag = "fly", ms = 90, oy = 0, wing = "up", legs = "trail", geo = flyGeo },
    { tag = "fly", ms = 90, oy = -1, wing = "down", legs = "trail", geo = flyGeo },
  }
  return {
    name = "Aigrette garzette",
    poses = poses,
    geo = {
      body = { 8.4, 13.2, 5.4, 2.9, -24 },
      head = { 14.2, 4.0, 2.0, 1.7 },
      neck = 1.4,
      neckPts = { { 11.6, 12.0, 1.8, 0 }, { 14.6, 10.0, 1.15, 0.1 }, { 13.8, 8.0, 0.95, 0.4 }, { 12.2, 6.2, 0.95, 0.8 }, { 13.4, 4.2, 1.2, 1 } },
      tail = { -4.2, 1.8, -28, 2.6, 1.4, 1.1 },
      wing = { -1.0, -0.2, 4.6, 2.1, -28, -5.6, 3.0, 0.9 },
      open = { 0.4, -1.4, 10, 2.5 },
    },
    ramps = {
      back = { "#4c566c", "#c0c8d8", "#e0e5ee", "#f6f8fb", "#ffffff" },
      wing = { "#4c566c", "#b2bccf", "#d6dce8", "#f2f4f9" },
      flight = { "#4c566c", "#b2bccf", "#ccd4e2", "#e6eaf2" },
      tail = { "#4c566c", "#b2bccf", "#d0d7e4", "#eaeef5" },
    },
    post = function(P, G, pose)
      local hx, hy = floor(G.hx), floor(G.hy)
      if not pose.geo then
        -- deux plumes de la nuque
        for q = 0, 3 do P.set(hx - 3 - q, hy + (q + 1) // 2, "#8e9ab0") end
      end
    end,
    beak = { rows = { "gaaaaa", "bbb..." }, dy = 0, map = { g = "#8a9ab8", a = "#1a181e", b = "#2c2a32" } },
    legs = { xs = { 0, 2 }, c = { "#1a181e", "#f0c81e" }, trail = 4 },
    eye = { dx = 0.6, dy = -0.8, rows = { "E" }, map = { E = "#141018" } },
  }
end
