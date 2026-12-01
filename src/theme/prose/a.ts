import type { ModuleOptions } from '../../module'

export default (options: Required<ModuleOptions>) => ({
  base: ['text-primary border-b border-transparent hover:border-primary focus-visible:border-transparent font-medium focus-visible:rounded-xs outline-focus-primary focus-visible:outline-2 focus-visible:has-[>code]:outline-0 has-[>code]:border-b-0 [&>code]:border-dashed [&>code]:outline-focus-primary focus-visible:[&>code]:outline-2 hover:[&>code]:border-primary hover:[&>code]:text-primary focus-visible:[&>code]:border-primary focus-visible:[&>code]:text-primary', options.theme.transitions && 'transition-colors [&>code]:transition-colors']
})
