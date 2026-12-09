# opencode-clipboard-no-osc52

If you copy text in the opencode TUI and Ctrl+Shift+V in another Ghostty window prints `8;6u` (or pastes nothing), this plugin fixes it.

It is an opencode v2 TUI plugin. On a local session it stops opencode from sending the OSC 52 copy, so the clipboard only gets opencode's native write. Over SSH it leaves OSC 52 alone, because there the native write can't reach your machine.

## Who needs this

I hit this on KDE Plasma (Wayland) with Ghostty 1.4.0 and opencode 2.5.0. The linked issues report the same paste failure on Fedora KDE and CachyOS, and related clipboard trouble from the same double write on Sway, with Konsole, and with Alacritty. On macOS the clipboard works differently and the paste bug doesn't show up, so you don't need the plugin there.

## What goes wrong

Every copy in opencode v2 writes the clipboard twice, at almost the same moment: once through its own Wayland or X11 client, and once through an OSC 52 escape sequence that the terminal turns into a second write (`destination: "all-available"`). On KWin the two writes race. Ghostty loses the race, and its cached list of clipboard formats ends up empty or stale.

Since 1.3.0, Ghostty checks that cache before pasting. When the cache says "no text", it doesn't paste and sends Ctrl+Shift+V to the program as a normal key instead. opencode turns on the Kitty keyboard protocol, so in a terminal running opencode the key is encoded as `ESC[118;6u` (118 is `v`, 6 is Ctrl+Shift), and you see the tail of it: `8;6u`. In a plain shell the paste usually just does nothing.

`wl-paste` shows the right text the whole time, because it asks the compositor directly. Ghostty's tabs share one process and one stale cache, so opening a new tab doesn't help. Switching to another app and back does help, because KWin resends the clipboard on focus. That's also why picking the entry from a clipboard manager works.

## Install

Add the package to `plugins` in `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["opencode-clipboard-no-osc52"]
}
```

It's a TUI-only plugin, so it goes in `cli.json`, not `opencode.json`. Run `/reload` in an open TUI or start a new one.

If you'd rather not pull it from npm, clone it into the global plugins folder instead, and opencode picks it up on its own:

```sh
git clone https://github.com/Enes5519/opencode-clipboard-no-osc52 ~/.config/opencode/plugins/clipboard-no-osc52
```

Use one or the other, not both.

## How it works

opencode sends OSC 52 through the renderer's `copyToClipboardOSC52()`. The plugin wraps that method on `context.renderer`:

- When `SSH_CONNECTION` or `SSH_TTY` is set, or opencode detects a remote session, the original method runs.
- Otherwise it returns `false` and sends nothing. The native write has already set the clipboard.

When the plugin unloads, it puts the original method back.

## Caveats

`copyToClipboardOSC52` is an internal opencode method, not part of the plugin API. If a future release renames it, the plugin silently does nothing and the old bug comes back. It won't break opencode.

If the native write fails on a local machine (no Wayland or X11 clipboard, for example), copying stops working, since there is no OSC 52 fallback anymore.

## Other workarounds

`clipboard-write = deny` in your Ghostty config also fixes the paste, but then programs on remote hosts can't copy to your clipboard over OSC 52 anymore. You can also run opencode in its own Ghostty process with that setting (`ghostty --gtk-single-instance=false --clipboard-write=deny -e opencode`), at the cost of a separate window.

## When to remove it

Once [anomalyco/opencode#59052](https://github.com/anomalyco/opencode/issues/59052) is fixed, delete the folder. The proposed fix there uses `best-available` for local copies: native write first, OSC 52 only over SSH or when the native write fails. That's what this plugin does from the outside.

## Related issues

- [anomalyco/opencode#59052](https://github.com/anomalyco/opencode/issues/59052): the double clipboard write
- [anomalyco/opencode#60225](https://github.com/anomalyco/opencode/issues/60225): the KWin ownership details
- [ghostty-org/ghostty#13903](https://github.com/ghostty-org/ghostty/discussions/13903): `8;6u` on Ctrl+Shift+V
- [ghostty-org/ghostty#14932](https://github.com/ghostty-org/ghostty/discussions/14932): the stale format cache in Ghostty

## License

MIT
