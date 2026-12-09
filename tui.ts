import { Plugin } from "@opencode/plugin/tui"

export default Plugin.define({
  id: "local.clipboard-no-osc52",
  setup(context) {
    const renderer = context.renderer as any
    if (typeof renderer?.copyToClipboardOSC52 !== "function") return

    const hadOwn = Object.prototype.hasOwnProperty.call(renderer, "copyToClipboardOSC52")
    const original = renderer.copyToClipboardOSC52

    const isRemote = () =>
      Boolean(process.env.SSH_CONNECTION || process.env.SSH_TTY) || renderer.capabilities?.remote === true

    renderer.copyToClipboardOSC52 = function (...args: unknown[]) {
      if (isRemote()) return original.apply(this, args)
      return false
    }

    return () => {
      if (hadOwn) renderer.copyToClipboardOSC52 = original
      else delete renderer.copyToClipboardOSC52
    }
  },
})
