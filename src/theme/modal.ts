export default {
  slots: {
    overlay: 'fixed inset-0',
    content: 'bg-default flex flex-col focus:outline-none',
    header: 'flex items-center gap-1.5 p-6 sm:px-6 min-h-(--ui-header-height)',
    wrapper: '',
    body: 'flex-1 p-4 sm:p-6',
    footer: 'flex items-center gap-1.5 p-6 sm:px-6',
    title: 'text-highlighted text-balance font-semibold',
    description: 'mt-1 text-muted text-sm text-pretty',
    close: 'absolute top-5 end-5'
  },
  variants: {
    transition: {
      true: {
        overlay: 'data-[state=open]:animate-[fade-in_200ms_var(--ease-out)] data-[state=closed]:animate-[fade-out_150ms_var(--ease-out)]',
        content: 'data-[state=open]:animate-[scale-in_200ms_var(--ease-out)] data-[state=closed]:animate-[scale-out_150ms_var(--ease-out)]'
      }
    },
    fullscreen: {
      true: {
        content: 'inset-0'
      },
      false: {
        content: 'w-[calc(100vw-2rem)] max-w-lg rounded-surface shadow-(--ui-shadow-overlay)'
      }
    },
    overlay: {
      true: {
        overlay: 'bg-elevated/75'
      }
    },
    scrollable: {
      true: {
        overlay: 'overflow-y-auto',
        content: 'relative'
      },
      false: {
        content: 'fixed',
        body: 'overflow-y-auto'
      }
    },
    divider: {
      true: {
        content: 'divide-y divide-default'
      },
      false: {
        // Adjacent sections share one gap. A neighbour whose own padding was removed (a full-bleed image, a hidden header) has none to share, so the section keeps its own.
        // The body scrolls and clips, so it keeps 4px, offset by the margin, for the edge and focus halo of a control at its limit.
        body: '[[data-slot=header]:not([class~=p-0],[class~=pb-0],[class~=sr-only],[class~=hidden])+&]:pt-1 [[data-slot=header]:not([class~=p-0],[class~=pb-0],[class~=sr-only],[class~=hidden])+&]:-mt-1 [&:has(+[data-slot=footer]:not([class~=p-0],[class~=pt-0],[class~=sr-only],[class~=hidden]))]:pb-1 [&:has(+[data-slot=footer]:not([class~=p-0],[class~=pt-0],[class~=sr-only],[class~=hidden]))]:-mb-1',
        footer: '[[data-slot=header]:not([class~=p-0],[class~=pb-0],[class~=sr-only],[class~=hidden])+&]:pt-0'
      }
    }
  },
  compoundVariants: [{
    scrollable: true,
    fullscreen: false,
    class: {
      overlay: 'grid place-items-center p-4 sm:py-8'
    }
  }, {
    scrollable: false,
    fullscreen: false,
    class: {
      content: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-4rem)] overflow-hidden'
    }
  }],
  defaultVariants: {
    divider: false
  }
}
