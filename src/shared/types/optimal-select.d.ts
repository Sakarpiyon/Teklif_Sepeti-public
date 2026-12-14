declare module 'optimal-select' {
  export default function select(element: Element, options?: Record<string, unknown>): string
  export function getSingleSelector(element: Element, options?: Record<string, unknown>): string
  export function getMultiSelector(elements: Element[], options?: Record<string, unknown>): string
}
