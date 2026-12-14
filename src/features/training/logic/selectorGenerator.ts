import select from 'optimal-select'

export function generateSelector(element: Element): string {
  return select(element)
}
