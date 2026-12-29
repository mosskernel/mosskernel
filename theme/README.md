# mosskernel, the theme

<img src="brand/mosskernel-avatar.png" alt="The mosskernel mark: a mossy stone block with a terminal prompt on its screen" width="128">

A terminal in a mossy forest, in dark and light.

| Dark | Light |
| :--- | :--- |
| [![Dark wallpaper: a moonlit lake between pine trees](wallpapers/mosskernel-wallpaper.webp)](dotfiles/.config/hypr/assets/mosskernel-wallpaper.png) | [![Light wallpaper: the same lake in a pale morning](wallpapers/mosskernel-light-wallpaper.webp)](dotfiles/.config/hypr/assets/mosskernel-light-wallpaper.png) |

Click a wallpaper for the 3840 × 2160 original.

## Palette

Also as data, in [`palette.json`](palette.json).

| Name | Dark | Light | Used for |
| :--- | :--- | :--- | :--- |
| **base** | `#18191d` | `#f3f4ea` | background |
| **surface** | `#202126` | `#fbfcf5` | title bars, buttons |
| **overlay** | `#2b2b31` | `#e6e9d9` | raised or selected |
| **highlight** | `#41414a` | `#d3d8c2` | borders, selections |
| **muted** | `#898b96` | `#676e5b` | comments, metadata |
| **subtle** | `#adb0b5` | `#555b4c` | secondary text |
| **text** | `#e0e6da` | `#2b2b31` | text |
| **core** | `#5dff9b` | `#08783f` | accent: cursor, prompt, headings |
| **moss** | `#8bb347` | `#626d12` | second accent |
| **redstone** | `#ff6b61` | `#b3352c` | errors |
| **glowberry** | `#f2b84b` | `#8a5a00` | warnings, highlights |
| **lapis** | `#7aa5f5` | `#2f5fb3` | links |
| **prismarine** | `#5fcfc4` | `#0f6a80` | info |
| **amethyst** | `#c49bf0` | `#7a45ad` | extra |

## Brand

| File | What it is |
| :--- | :--- |
| [`mosskernel-mark.svg`](brand/mosskernel-mark.svg) | The mark, 8 × 8 pixels |
| [`mosskernel-avatar.png`](brand/mosskernel-avatar.png) | The mark at 512 × 512, for avatars |
| [`mosskernel-prompt-dark.svg`](brand/mosskernel-prompt-dark.svg), [`-light.svg`](brand/mosskernel-prompt-light.svg) | Only the prompt, for dark and light backgrounds |
| [`mosskernel-favicon.ico`](brand/mosskernel-favicon.ico), [`mosskernel-touch-icon.png`](brand/mosskernel-touch-icon.png) | Website icons |
| [`mosskernel-skin.png`](brand/mosskernel-skin.png) | Minecraft skin |

The font is JetBrains Mono, in [`fonts/`](fonts) under the [OFL](fonts/OFL.txt). hyprlock uses CaskaydiaCove Nerd Font.

## Configs

[`dotfiles/`](dotfiles) holds the themed files, laid out as in a home directory. My complete, current setup is in [mosskernel/dotfiles](https://github.com/mosskernel/dotfiles).

| Program | Files |
| :--- | :--- |
| Hyprland, hyprlock, hyprpaper | [`.config/hypr`](dotfiles/.config/hypr) |
| kitty | [`mosskernel.conf`](dotfiles/.config/kitty/mosskernel.conf), [`mosskernel-light.conf`](dotfiles/.config/kitty/mosskernel-light.conf) |
| Neovim | [`colors/mosskernel.lua`](dotfiles/.config/nvim/colors/mosskernel.lua), follows `background` |
| rofi | [`.config/rofi`](dotfiles/.config/rofi) |
| waybar, swaync | [`.config/waybar`](dotfiles/.config/waybar), [`.config/swaync`](dotfiles/.config/swaync) |
| starship | [`starship.toml`](dotfiles/.config/starship.toml), takes its colours from kitty |

[`apply-theme`](dotfiles/.local/bin/apply-theme) applies dark or light to all of them, as named in `~/.cache/current_theme`. It and the hyprpaper and rofi configs contain my home directory and monitor names: change those first.

## Where it is used

[My website](../site) and [profile README](../README.md) take their colours, fonts, logo and wallpapers from this folder. After a change here, run `npm run profile` to redraw the profile; the website follows when it is deployed.
