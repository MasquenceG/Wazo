-- ===========================================================================
-- Wazo : generateur des visiteurs « visitor.<id> » (24x24, 6 frames :
-- idle 2 pingpong 400 ms, hop 2 a 100 ms, fly 2 a 90 ms ; pieds sur (12, 22)).
--
--   $ase = "C:\Users\maxgo\source\claude-code\pixel-art\ase.ps1"
--   & $ase lua art\visitors\visitors.lua --out art\visitors            -> toutes les especes
--   & $ase lua art\visitors\visitors.lua --out art\visitors only=robin,jay
--   .\tools\build-art.ps1 -Only visitor.robin                          -> assets/sprites/
--
-- base.lua : volumes, lumiere, contour colore, poses, bec / pattes / oeil.
-- species/<id>.lua : une espece (volumes, couleurs, marques de terrain).
-- Chaque visitor.<id>.pxs inclut la palette partagee puis declare SA palette
-- locale (couleurs du plumage) sur des caracteres que la palette partagee
-- n'utilise pas : 28 especes reelles ne tiennent pas dans les ~90 caracteres
-- d'une palette commune. Une couleur identique a une couleur partagee reprend
-- son caractere ; une couleur cle ou un marqueur d'ancrage = erreur.
-- Les retouches se font dans species/<id>.lua : relancer ecrase les .pxs.
-- ===========================================================================
local px = dofile("/app/lib/pixel.lua")

local HERE = (debug.getinfo(1, "S").source:gsub("^@", ""):match("^(.*)/[^/]*$")) or "."

-- ordre du carnet (src/core/placeholders/visitors.js)
local ALL = {
  "robin", "bluetit", "sparrow", "blackbird", "nuthatch", "chaffinch", "wagtail", "moorhen",
  "goldfinch", "skylark", "swallow", "jay", "woodpecker", "kingfisher", "goldcrest",
  "greattit", "wren", "longtailedtit", "bullfinch", "starling", "brambling", "fieldfare", "siskin",
  "grebe", "greenwoodpecker", "blackcap", "redstart", "owl",
  -- v1.3 : bord de mer, montagne et nouveaux venus
  "herringgull", "oystercatcher", "cormorant", "turnstone", "egret", "puffin",
  "chough", "nutcracker", "snowfinch", "accentor", "ringouzel", "wallcreeper",
  "heron", "hoopoe", "treecreeper", "barnowl",
}

-- couleurs interdites : cles de recoloration et marqueurs d'ancrage (docs/TECH.md)
local FORBIDDEN = {
  ["#ff8080"] = 1, ["#e04040"] = 1, ["#a02020"] = 1, ["#80a0ff"] = 1, ["#4060e0"] = 1, ["#2030a0"] = 1,
  ["#ffff90"] = 1, ["#e0e040"] = 1, ["#a0a020"] = 1, ["#ff90ff"] = 1, ["#e040e0"] = 1, ["#a020a0"] = 1,
  ["#00ff00"] = 1, ["#00ffff"] = 1,
}

-- palette partagee : caractere -> hex et hex -> caractere
local function readShared(path)
  local f = io.open(path, "r") or error("palette partagee introuvable : " .. path, 0)
  local byChar, byHex, inPal = {}, {}, false
  for line in f:lines() do
    line = line:gsub("\r$", "")
    local t = line:match("^%s*(.-)%s*$")
    if t == "palette" then inPal = true
    elseif inPal and t ~= "" and t:sub(1, 1) ~= "#" then
      local ch, col = t:match("^(%S)%s+(%S+)")
      if ch then
        byChar[ch] = col
        local hex = col:lower()
        if #hex == 7 and not byHex[hex] then byHex[hex] = ch end
      end
    end
  end
  f:close()
  return byChar, byHex
end

-- Caracteres de la palette locale : d'abord ceux que la palette partagee
-- n'utilise pas ; s'il en manque, des caracteres partages que CE sprite
-- n'emploie pas sont redefinis localement (la definition locale, apres
-- l'include, l'emporte). Jamais '#', '.', espace, guillemets, ni les lettres
-- des couleurs cles (r R 1 b B 2 j J 3 m M 4) ou des marqueurs (^ *).
local ASCII = {}
for c = 33, 126 do ASCII[#ASCII + 1] = string.char(c) end
local NEVER = { ["#"] = 1, ["."] = 1, ['"'] = 1, ["'"] = 1, ["`"] = 1, ["\\"] = 1,
  r = 1, R = 1, ["1"] = 1, b = 1, B = 1, ["2"] = 1, j = 1, J = 1, ["3"] = 1, m = 1, M = 1, ["4"] = 1, ["^"] = 1, ["*"] = 1 }

local function buildSpecies(B, id, shared, sharedHex, outDir)
  local S = dofile(HERE .. "/species/" .. id .. ".lua")(B)
  S.id = S.id or id
  local poses = S.poses or B.POSES
  local W, H = B.W, B.H
  -- 1. rendu de toutes les frames (pixels en hex)
  local grids, used = {}, {}
  for k, pose in ipairs(poses) do
    local pix = B.render(S, pose)
    grids[k] = pix
    for _, hex in pairs(pix) do
      local h = hex:lower()
      if FORBIDDEN[h] then error(id .. " : couleur reservee " .. h .. " (cle de recoloration / marqueur)", 0) end
      used[h] = true
    end
  end
  -- 2. caracteres : couleur partagee -> son caractere ; sinon caractere libre
  local hexToChar, order, keep = {}, {}, {}
  for h in pairs(used) do if sharedHex[h] then hexToChar[h] = sharedHex[h]; keep[sharedHex[h]] = true end end
  local free, spare = {}, {}
  for _, ch in ipairs(ASCII) do
    if not NEVER[ch] then
      if not shared[ch] then free[#free + 1] = ch elseif not keep[ch] then spare[#spare + 1] = ch end
    end
  end
  for _, ch in ipairs(spare) do free[#free + 1] = ch end
  local locals = {}
  for h in pairs(used) do if not hexToChar[h] then locals[#locals + 1] = h end end
  table.sort(locals)
  local TN = { "contour", "sombre", "moyen", "clair", "reflet" }
  local comments = {}
  local names = {}
  for m in pairs(S.ramps) do names[#names + 1] = m end
  table.sort(names)
  for _, m in ipairs(names) do
    for t, hex in ipairs(S.ramps[m]) do
      local h = hex:lower()
      comments[h] = comments[h] or (m .. " " .. TN[t])
    end
  end
  for _, h in ipairs(locals) do
    local ch = table.remove(free, 1) or error(id .. " : plus de caractere pour " .. h, 0)
    hexToChar[h] = ch
    order[#order + 1] = h
  end
  -- 3. frames
  local frames, counts = {}, {}
  for k, pose in ipairs(poses) do
    local cv = px.canvas(W, H)
    for i, hex in pairs(grids[k]) do cv.p[i] = hexToChar[hex:lower()] end
    counts[pose.tag] = (counts[pose.tag] or 0) + 1
    frames[#frames + 1] = { name = pose.tag .. counts[pose.tag], ms = pose.ms, layers = { { name = "oiseau", cv = cv } } }
  end
  local pal = { "include ../_palette_wazo.pxs", "",
    "# palette locale de l'espece (apres l'include : une definition locale l'emporte)", "palette" }
  for _, h in ipairs(order) do
    local ch = hexToChar[h]
    local note = shared[ch] and ("   (redefinit '" .. ch .. "' de la palette partagee)") or ""
    pal[#pal + 1] = ch .. " " .. h .. "    # " .. (comments[h] or "") .. note
  end
  px.writePxs(outDir .. "/visitor." .. id .. ".pxs", {
    w = W, h = H, scale = 8,
    comment = {
      "Wazo : visiteur " .. (S.name or id) .. " (visitor." .. id .. "), 24x24, 6 frames, pieds sur (12, 22).",
      "GENERE par art/visitors/visitors.lua + species/" .. id .. ".lua : ne pas retoucher ici.",
    },
    palette = table.concat(pal, "\n"),
    frames = frames, tags = S.tags or B.TAGS,
  })
  return #order
end

px.run(function()
  local P = app.params
  local B = dofile(HERE .. "/base.lua")
  local shared, sharedHex = readShared(HERE .. "/../_palette_wazo.pxs")
  local list = ALL
  if P.only and P.only ~= "" then
    list = {}
    for id in string.gmatch(P.only, "[^,]+") do list[#list + 1] = id end
  end
  for _, id in ipairs(list) do
    local n = buildSpecies(B, id, shared, sharedHex, P.out)
    print(string.format("[ok] visitor.%s.pxs (%d couleurs locales)", id, n))
  end
end)
