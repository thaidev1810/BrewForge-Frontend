import { useEffect, type RefObject } from 'react'

/** Keep pointer, keyboard and assistive navigation inside the active modal subtree. */
export function useModalIsolation(ref: RefObject<HTMLElement | null>, active = true) {
  useEffect(() => {
    if (!active || !ref.current) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const changed: { node: HTMLElement; inert: boolean }[] = []
    let branch: HTMLElement = ref.current
    while (branch.parentElement && branch !== document.body) {
      for (const sibling of branch.parentElement.children) {
        if (sibling === branch || !(sibling instanceof HTMLElement) || sibling.matches('.sidebar-backdrop') || /^(SCRIPT|STYLE|LINK)$/.test(sibling.tagName)) continue
        changed.push({ node: sibling, inert: sibling.inert })
        sibling.setAttribute('inert', '')
      }
      branch = branch.parentElement
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      for (const { node, inert } of changed) node.toggleAttribute('inert', inert)
      document.body.style.overflow = overflow
      if (opener?.isConnected) opener.focus()
    }
  }, [ref, active])
}
