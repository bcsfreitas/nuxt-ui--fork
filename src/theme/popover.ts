export default {
  slots: {
    content: 'bg-default shadow-(--ui-shadow-overlay) rounded-(--ui-frame-radius) [--ui-frame-radius:var(--radius-xl)] data-[state=open]:animate-[scale-in_100ms_var(--ease-out)] data-[state=closed]:animate-[scale-out_100ms_var(--ease-out)] origin-(--reka-popover-content-transform-origin) focus:outline-none pointer-events-auto',
    arrow: 'fill-bg stroke-(--ui-overlay-edge)'
  }
}
