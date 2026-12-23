-- Huppe fasciee (Upupa epops) : tete, cou et poitrine orange rose ; longue
-- huppe a bouts NOIRS, couchee vers l'arriere au repos, dressee en eventail
-- quand elle bondit ou se pose ; ailes et dos largement rayes noir et blanc ;
-- queue noire a bande blanche ; long bec fin et arque ; pattes courtes grises.
return function(B)
  local floor = math.floor
  local poses = {
    { tag = "idle", ms = 400 },
    { tag = "idle", ms = 400, hdy = 1 },
    { tag = "hop", ms = 100, oy = 1, hdy = 1, legs = "crouch", crest = "up" },
    { tag = "hop", ms = 100, oy = -2, tail = -6, wing = "lift", legs = "dangle", crest = "up" },
    { tag = "fly", ms = 90, oy = -2, wing = "up", legs = "tuck" },
    { tag = "fly", ms = 90, oy = -3, wing = "down", legs = "tuck" },
  }
  return {
    name = "Huppe fasciee",
    poses = poses,
    geo = {
      body = { 9.4, 15.8, 6.0, 3.7, -12 },
      head = { 14.0, 11.0, 2.9, 2.7 },
      neck = 3.4,
      tail = { -4.6, 0.6, -6, 5.6, 1.4, 1.7 },
      wing = { -1.4, -0.5, 5.0, 2.5, -10, -6.4, 1.4, 1.3 },
      open = { 0.8, -2.2, 10, 3.2 },
      openUp = 116,
    },
    ramps = {
      back = { "#5a2c16", "#c87a48", "#dc9460", "#ecac7a", "#f8c296" },
      pale = { "#5a3a2a", "#dcb898", "#eccdb2", "#f8e0ca" },
      black = { "#0e0a0c", "#18141a", "#242026", "#322c34" },
      white = { "#4a4448", "#e6e0d8", "#f6f2ec", "#ffffff" },
      wing = { "#0e0a0c", "#18141a", "#242026", "#322c34" },
      tail = { "#0e0a0c", "#18141a", "#242026", "#322c34" },
    },
    mat = function(part, x, y, G)
      if part == "wing" then
        local wu, wv = G.wl(x, y)
        return (floor((wu * 0.9 + wv * 0.5) + 20) % 3 == 0) and "white" or "black"
      end
      if part == "open" or part == "far" then
        local a = G.ol(x, y)
        return (floor(a * 10) % 3 == 1) and "white" or "black"
      end
      if part == "tail" then
        local u = G.tl(x, y)
        if u > 2.4 and u < 3.8 then return "white" end
        return nil
      end
      if part ~= "body" then return nil end
      local s, t = G.bl(x, y)
      if t > 1.4 and s < 0.6 then return "pale" end
      return nil
    end,
    post = function(P, G, pose)
      local hx, hy = floor(G.hx), floor(G.hy)
      local m = { o = "#dc9460", l = "#f8c296", k = "#18141a", d = "#5a2c16", w = "#f6f2ec" }
      if pose.crest == "up" then
        -- eventail dresse, pointes noires
        P.stamp(hx - 5, hy - 8, {
          "...k.k.k.",
          "k..kokok.",
          "kk.olololk",
          ".oololoool",
          "kkoololoo.",
          "..oooolo..",
        }, m)
      else
        -- huppe couchee : longue pointe vers l'arriere
        P.stamp(hx - 9, hy - 5, {
          "..kkddd....",
          "kkkoooldd..",
          ".kkkolooold.",
          "...ddkoolll.",
          ".....ddoo..",
        }, m)
      end
    end,
    beak = { rows = { "aaaa..", "b...aa" }, dy = 0, map = { a = "#4a4046", b = "#d8a080" } },
    legs = { xs = { -1, 1 }, c = { "#7a7078", "#5c545c" } },
    eye = { dx = 0.6, dy = -0.8, map = { H = "#ffffff", E = "#120a0c" } },
  }
end
