-- mosskernel: deepslate, moss and one glowing core.
-- Dark or light follows 'background'; Neovim reloads this file when it changes.
local palettes = {
	dark = {
		base = "#18191d",
		surface = "#202126",
		overlay = "#2b2b31",
		highlight = "#41414a",
		muted = "#898b96",
		subtle = "#adb0b5",
		text = "#e0e6da",
		core = "#5dff9b",
		moss = "#8bb347",
		redstone = "#ff6b61",
		glowberry = "#f2b84b",
		lapis = "#7aa5f5",
		prismarine = "#5fcfc4",
		amethyst = "#c49bf0",
	},
	light = {
		base = "#f3f4ea",
		surface = "#fbfcf5",
		overlay = "#e6e9d9",
		highlight = "#d3d8c2",
		muted = "#676e5b",
		subtle = "#555b4c",
		text = "#2b2b31",
		core = "#08783f",
		moss = "#626d12",
		redstone = "#b3352c",
		glowberry = "#8a5a00",
		lapis = "#2f5fb3",
		prismarine = "#0f6a80",
		amethyst = "#7a45ad",
	},
}

local dark = vim.o.background ~= "light"
local p = dark and palettes.dark or palettes.light

vim.cmd("highlight clear")
if vim.fn.exists("syntax_on") == 1 then
	vim.cmd("syntax reset")
end
vim.g.colors_name = "mosskernel"

-- Mix colour a into colour b; t = 0 gives b, t = 1 gives a
local function mix(a, b, t)
	local function ch(h, i) return tonumber(h:sub(i, i + 1), 16) end
	local out = "#"
	for _, i in ipairs({ 2, 4, 6 }) do
		out = out .. string.format("%02x", math.floor(ch(a, i) * t + ch(b, i) * (1 - t) + 0.5))
	end
	return out
end

local tint = dark and 0.16 or 0.12

local groups = {
	-- Editor
	Normal = { fg = p.text, bg = p.base },
	NormalNC = { link = "Normal" },
	NormalFloat = { fg = p.text, bg = p.surface },
	FloatBorder = { fg = p.muted, bg = p.surface },
	FloatTitle = { fg = p.core, bg = p.surface, bold = true },
	Cursor = { fg = p.base, bg = p.core },
	CursorLine = { bg = p.surface },
	CursorColumn = { bg = p.surface },
	ColorColumn = { bg = p.surface },
	LineNr = { fg = p.muted },
	CursorLineNr = { fg = p.core, bold = true },
	SignColumn = { fg = p.muted },
	FoldColumn = { fg = p.muted },
	Folded = { fg = p.subtle, bg = p.overlay },
	Visual = { bg = p.highlight },
	Search = { fg = p.text, bg = mix(p.glowberry, p.base, 0.3) },
	IncSearch = { fg = p.base, bg = p.glowberry },
	CurSearch = { link = "IncSearch" },
	Substitute = { fg = p.base, bg = p.redstone },
	MatchParen = { fg = p.core, bg = p.highlight, bold = true },
	NonText = { fg = p.highlight },
	Whitespace = { link = "NonText" },
	EndOfBuffer = { fg = p.highlight },
	SpecialKey = { fg = p.muted },
	Conceal = { fg = p.subtle },
	Directory = { fg = p.moss, bold = true },
	Title = { fg = p.core, bold = true },
	WinSeparator = { fg = p.highlight },
	StatusLine = { fg = p.subtle, bg = p.overlay },
	StatusLineNC = { fg = p.muted, bg = p.surface },
	WinBar = { fg = p.subtle },
	WinBarNC = { fg = p.muted },
	TabLine = { fg = p.muted, bg = p.surface },
	TabLineSel = { fg = p.core, bg = p.overlay, bold = true },
	TabLineFill = { bg = p.surface },
	Pmenu = { fg = p.text, bg = p.surface },
	PmenuSel = { fg = p.text, bg = p.highlight, bold = true },
	PmenuSbar = { bg = p.overlay },
	PmenuThumb = { bg = p.muted },
	PmenuMatch = { fg = p.core, bold = true },
	WildMenu = { link = "PmenuSel" },
	QuickFixLine = { bg = p.overlay },
	ErrorMsg = { fg = p.redstone, bold = true },
	WarningMsg = { fg = p.glowberry },
	ModeMsg = { fg = p.subtle },
	MoreMsg = { fg = p.moss },
	Question = { fg = p.lapis },

	-- Syntax
	Comment = { fg = p.muted, italic = true },
	Constant = { fg = p.glowberry },
	String = { fg = p.moss },
	Character = { fg = p.moss },
	Number = { fg = p.glowberry },
	Boolean = { fg = p.glowberry },
	Float = { fg = p.glowberry },
	Identifier = { fg = p.text },
	Function = { fg = p.lapis },
	Statement = { fg = p.core },
	Keyword = { fg = p.core },
	Operator = { fg = p.subtle },
	Exception = { fg = p.redstone },
	PreProc = { fg = p.amethyst },
	Type = { fg = p.prismarine },
	Special = { fg = p.amethyst },
	Delimiter = { fg = p.subtle },
	Tag = { fg = p.core },
	Underlined = { fg = p.lapis, underline = true },
	Error = { fg = p.redstone },
	Todo = { fg = p.base, bg = p.glowberry, bold = true },

	-- Treesitter
	["@variable"] = { fg = p.text },
	["@variable.builtin"] = { fg = p.redstone },
	["@variable.parameter"] = { fg = p.text, italic = true },
	["@variable.member"] = { fg = p.subtle },
	["@property"] = { fg = p.subtle },
	["@module"] = { fg = p.prismarine },
	["@constant.builtin"] = { fg = p.glowberry },
	["@constant.macro"] = { fg = p.amethyst },
	["@function.builtin"] = { fg = p.lapis, italic = true },
	["@function.macro"] = { fg = p.amethyst },
	["@constructor"] = { fg = p.prismarine },
	["@keyword.return"] = { fg = p.core, bold = true },
	["@keyword.import"] = { fg = p.amethyst },
	["@keyword.directive"] = { fg = p.amethyst },
	["@attribute"] = { fg = p.amethyst },
	["@type.builtin"] = { fg = p.prismarine, italic = true },
	["@string.escape"] = { fg = p.amethyst },
	["@punctuation"] = { fg = p.subtle },
	["@tag"] = { fg = p.core },
	["@tag.attribute"] = { fg = p.prismarine },
	["@tag.delimiter"] = { fg = p.subtle },
	["@markup.heading"] = { fg = p.core, bold = true },
	["@markup.strong"] = { bold = true },
	["@markup.italic"] = { italic = true },
	["@markup.strikethrough"] = { strikethrough = true },
	["@markup.link"] = { fg = p.lapis },
	["@markup.link.url"] = { fg = p.lapis, underline = true },
	["@markup.raw"] = { fg = p.moss },
	["@markup.quote"] = { fg = p.subtle, italic = true },
	["@markup.list"] = { fg = p.core },

	-- LSP and diagnostics
	LspReferenceText = { bg = p.overlay },
	LspReferenceRead = { bg = p.overlay },
	LspReferenceWrite = { bg = p.overlay },
	LspInlayHint = { fg = p.muted, bg = p.surface },
	LspSignatureActiveParameter = { fg = p.glowberry, bold = true },
	DiagnosticError = { fg = p.redstone },
	DiagnosticWarn = { fg = p.glowberry },
	DiagnosticInfo = { fg = p.lapis },
	DiagnosticHint = { fg = p.amethyst },
	DiagnosticOk = { fg = p.core },
	DiagnosticUnnecessary = { fg = p.muted },
	SpellBad = { undercurl = true, sp = p.redstone },
	SpellCap = { undercurl = true, sp = p.glowberry },
	SpellLocal = { undercurl = true, sp = p.lapis },
	SpellRare = { undercurl = true, sp = p.amethyst },

	-- Diffs and git
	DiffAdd = { bg = mix(p.core, p.base, tint) },
	DiffChange = { bg = mix(p.lapis, p.base, tint) },
	DiffDelete = { fg = p.redstone, bg = mix(p.redstone, p.base, tint) },
	DiffText = { bg = mix(p.lapis, p.base, tint * 2) },
	Added = { fg = p.core },
	Changed = { fg = p.lapis },
	Removed = { fg = p.redstone },

	-- Telescope
	TelescopeNormal = { link = "NormalFloat" },
	TelescopeBorder = { link = "FloatBorder" },
	TelescopeTitle = { link = "FloatTitle" },
	TelescopePromptPrefix = { fg = p.core },
	TelescopeSelection = { fg = p.text, bg = p.highlight },
	TelescopeSelectionCaret = { fg = p.core, bg = p.highlight },
	TelescopeMatching = { fg = p.core, bold = true },

	-- nvim-cmp
	CmpItemAbbrMatch = { fg = p.core, bold = true },
	CmpItemAbbrMatchFuzzy = { fg = p.core },
	CmpItemAbbrDeprecated = { fg = p.muted, strikethrough = true },
	CmpItemMenu = { fg = p.muted },
	CmpItemKind = { fg = p.subtle },
	CmpItemKindFunction = { fg = p.lapis },
	CmpItemKindMethod = { fg = p.lapis },
	CmpItemKindKeyword = { fg = p.core },
	CmpItemKindClass = { fg = p.prismarine },
	CmpItemKindStruct = { fg = p.prismarine },
	CmpItemKindInterface = { fg = p.prismarine },
	CmpItemKindSnippet = { fg = p.amethyst },
	CmpItemKindCopilot = { fg = p.core },

	-- render-markdown
	RenderMarkdownCode = { bg = p.surface },
	RenderMarkdownCodeInline = { fg = p.moss, bg = p.surface },
}

for level, color in pairs({ Error = p.redstone, Warn = p.glowberry, Info = p.lapis, Hint = p.amethyst, Ok = p.core }) do
	groups["DiagnosticUnderline" .. level] = { undercurl = true, sp = color }
	groups["DiagnosticVirtualText" .. level] = { fg = color, bg = mix(color, p.base, 0.08) }
end

for i, color in ipairs({ p.core, p.moss, p.prismarine, p.lapis, p.amethyst, p.glowberry }) do
	groups["@markup.heading." .. i .. ".markdown"] = { fg = color, bold = true }
	groups["RenderMarkdownH" .. i .. "Bg"] = { bg = mix(color, p.base, 0.12) }
end

for name, spec in pairs(groups) do
	vim.api.nvim_set_hl(0, name, spec)
end

-- :terminal colours, same order as kitty
for i, color in ipairs({
	p.overlay, p.redstone, p.moss, p.glowberry, p.lapis, p.amethyst, p.prismarine, p.text,
	p.muted, p.redstone, p.core, p.glowberry, p.lapis, p.amethyst, p.prismarine, p.text,
}) do
	vim.g["terminal_color_" .. (i - 1)] = color
end
